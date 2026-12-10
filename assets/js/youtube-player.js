/**
 * Thin wrapper around the YouTube IFrame Player API.
 *
 * It exposes what the page needs (play, pause, seek, mute, current time)
 * and turns YouTube's callbacks into three handlers:
 *   onTimeUpdate()            while playing (polled) and after every seek
 *   onPlayingChange(playing)  playback started or stopped
 *   onModeChange(passthrough) YouTube is showing something of its own (an ad,
 *                             or loading): clicks should reach its player
 *   onUnavailable(reason)     the video cannot be played here (API blocked,
 *                             no connection, or YouTube refusing the embed)
 *
 * Note: YouTube refuses embedded playback on pages opened from disk (file://),
 * because they send no origin (player error 153). The page detects that case
 * and offers to watch the video on YouTube instead.
 *
 * API reference: https://developers.google.com/youtube/iframe_api_reference
 */
(function (App) {
  "use strict";

  const API_URL = "https://www.youtube.com/iframe_api";
  const API_TIMEOUT_MS = 10000;
  const POLL_INTERVAL_MS = 250;

  // YT.PlayerState values, copied so they can be used before the API loads.
  const STATE = Object.freeze({ UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 });

  let apiPromise = null;

  /** Loads the IFrame API once and resolves with the global `YT` object. */
  function loadApi() {
    if (apiPromise) return apiPromise;
    apiPromise = new Promise((resolve, reject) => {
      if (window.YT && window.YT.Player) { resolve(window.YT); return; }
      const timer = setTimeout(() => reject(new Error("timeout")), API_TIMEOUT_MS);
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timer);
        if (typeof previous === "function") previous();
        resolve(window.YT);
      };
      const script = document.createElement("script");
      script.src = API_URL;
      script.async = true;
      script.onerror = () => { clearTimeout(timer); reject(new Error("network")); };
      document.head.appendChild(script);
    });
    return apiPromise;
  }

  class YouTubePlayer {
    /**
     * @param {string} elementId  element that YouTube replaces with its iframe
     * @param {{onTimeUpdate?: Function, onPlayingChange?: Function, onModeChange?: Function, onUnavailable?: Function}} handlers
     */
    constructor(elementId, handlers) {
      this.elementId = elementId;
      this.handlers = handlers || {};
      this.player = null;
      this.creating = false;
      this.ready = false;
      this.available = true;
      this.state = STATE.UNSTARTED;
      this.videoId = null;
      this.durationHint = 0;   // known length, used until YouTube reports its own
      this.cursor = 0;         // position while nothing is loaded in the player
      this.pollTimer = null;
      this.isMuted = false;    // tracked here: YouTube's isMuted() lags behind mute()
      this.volume = 100;       // 0-100, applied once the player is ready
      this.lastVolume = 100;   // volume restored when unmuting from 0
      this.requested = false;  // play was asked for the current video (it may be showing an ad)
      this.playWhenReady = false;
    }

    /**
     * Creates the YouTube player for the first video. It is created lazily, once
     * the page shows the viewer, and with a video id: an embed created hidden or
     * without a video is less reliable.
     */
    create() {
      if (this.creating) return;
      this.creating = true;
      loadApi()
        .then((YT) => {
          this.player = new YT.Player(this.elementId, {
            width: "100%",
            height: "100%",
            videoId: this.videoId,
            playerVars: {
              controls: 0,          // the page draws its own controls
              disablekb: 1,         // and handles the keyboard itself
              fs: 0,
              rel: 0,
              iv_load_policy: 3,    // no annotations
              playsinline: 1,
              ...(location.protocol.startsWith("http") ? { origin: location.origin } : {}),
            },
            events: {
              onReady: () => this.handleReady(),
              onStateChange: (event) => this.handleState(event.data),
              onError: (event) => this.markUnavailable(`error-${event.data}`),
            },
          });
        })
        .catch((error) => this.markUnavailable(error.message));
    }

    // ---------- public API ----------

    /** Shows a video (without playing it). `duration` is its length in seconds. */
    load(videoId, duration) {
      const wasPlaying = this.playing;
      this.videoId = videoId;
      this.durationHint = duration || 0;
      this.cursor = 0;
      this.requested = false;
      this.playWhenReady = false;
      this.state = STATE.UNSTARTED;
      this.stopPolling();
      if (!this.player) this.create();
      else if (this.ready && this.available) this.player.cueVideoById(videoId);
      if (wasPlaying) this.emit("onPlayingChange", false);
      this.emit("onTimeUpdate");
    }

    get duration() {
      // Only trust YouTube's length once it refers to the current video
      // (right after switching it may still report the previous one).
      const data = this.ready && this.available && this.player.getVideoData ? this.player.getVideoData() : null;
      const reported = data && data.video_id === this.videoId ? this.player.getDuration() : 0;
      return reported || this.durationHint;
    }

    get currentTime() {
      return this.isStarted() ? this.player.getCurrentTime() : this.cursor;
    }

    /**
     * True while YouTube reports no playable content state: during ads (they
     * report UNSTARTED) and while loading. The page then lets clicks through
     * to YouTube's own player, e.g. so "Skip ad" can be pressed.
     */
    get passthrough() {
      return this.ready && this.available && (this.state === STATE.UNSTARTED || this.state === STATE.BUFFERING);
    }

    get playing() {
      return this.state === STATE.PLAYING || this.state === STATE.BUFFERING;
    }

    /** Fraction (0–1) of the video already downloaded. */
    get loadedFraction() {
      return this.isStarted() ? this.player.getVideoLoadedFraction() : 0;
    }

    play() {
      if (!this.available) return;
      if (!this.ready) { this.playWhenReady = true; return; }   // clicked before YouTube finished loading
      // Once requested, never reload: YouTube may be showing an ad before the video.
      if (this.requested || this.isStarted()) this.player.playVideo();
      else this.player.loadVideoById({ videoId: this.videoId, startSeconds: this.cursor });
      this.requested = true;
    }

    pause() {
      this.playWhenReady = false;
      if (this.requested || this.isStarted()) this.player.pauseVideo();
    }

    toggle() {
      if (this.playing) this.pause(); else this.play();
    }

    /** Moves to a position in seconds, keeping the current play/pause state. */
    seek(seconds) {
      const max = this.duration || Infinity;
      const target = Math.min(max, Math.max(0, seconds));
      this.cursor = target;
      if (this.isStarted() || this.requested) this.player.seekTo(target, true);
      this.emit("onTimeUpdate");
    }

    get muted() {
      return this.isMuted;
    }

    /** Current volume, 0-1 (0 while muted). */
    get level() {
      return this.isMuted ? 0 : this.volume / 100;
    }

    /** Toggles the sound and returns the new muted state. */
    toggleMute() {
      if (!this.ready || !this.available) return this.isMuted;
      this.isMuted = !this.isMuted;
      if (!this.isMuted && this.volume === 0) this.volume = this.lastVolume;
      this.applyVolume();
      return this.isMuted;
    }

    /**
     * Sets the volume (0-1). Moving it above zero also unmutes, like a usual
     * player. Returns the new muted state.
     */
    setVolume(level) {
      this.volume = Math.round(Math.min(1, Math.max(0, level)) * 100);
      if (this.volume > 0) this.lastVolume = this.volume;
      this.isMuted = this.volume === 0;
      if (this.ready && this.available) this.applyVolume();
      return this.isMuted;
    }

    applyVolume() {
      this.player.setVolume(this.volume);
      if (this.isMuted) this.player.mute(); else this.player.unMute();
    }

    // ---------- internals ----------

    /** True once the current video has been started (its time is meaningful). */
    isStarted() {
      return this.ready && this.available &&
        this.state !== STATE.UNSTARTED && this.state !== STATE.CUED;
    }

    handleReady() {
      this.ready = true;
      if (this.volume !== 100 || this.isMuted) this.applyVolume();
      // The video may have changed while the player was being created.
      const data = this.player.getVideoData ? this.player.getVideoData() : null;
      if (this.videoId && this.available && (!data || data.video_id !== this.videoId)) this.player.cueVideoById(this.videoId);
      if (this.playWhenReady) { this.playWhenReady = false; this.play(); }
    }

    handleState(state) {
      const wasPlaying = this.playing;
      this.state = state;
      if (this.playing) this.startPolling(); else this.stopPolling();
      if (this.isStarted()) this.cursor = this.player.getCurrentTime();
      if (wasPlaying !== this.playing) this.emit("onPlayingChange", this.playing);
      this.emit("onModeChange", this.passthrough);
      this.emit("onTimeUpdate");
    }

    markUnavailable(reason) {
      if (!this.available) return;
      this.available = false;
      const wasPlaying = this.playing;
      this.stopPolling();
      this.state = STATE.UNSTARTED;
      if (wasPlaying) this.emit("onPlayingChange", false);
      this.emit("onUnavailable", reason);
    }

    startPolling() {
      if (this.pollTimer) return;
      this.pollTimer = setInterval(() => this.emit("onTimeUpdate"), POLL_INTERVAL_MS);
    }

    stopPolling() {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }

    emit(name, ...args) {
      if (typeof this.handlers[name] === "function") this.handlers[name](...args);
    }
  }

  App.YouTubePlayer = YouTubePlayer;
})(window.App = window.App || {});
