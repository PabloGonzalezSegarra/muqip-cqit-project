/**
 * Thin wrapper around the YouTube IFrame Player API.
 *
 * It exposes what the page needs (play, pause, seek, mute, current time)
 * and turns YouTube's callbacks into these handlers:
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
      this.handlers = handlers || {};
      this.player = null;
      this.ready = false;
      this.available = true;
      this.state = STATE.UNSTARTED;
      this.videoId = null;
      this.durationHint = 0;   // known length, used until YouTube reports its own
      this.cursor = 0;         // position while nothing is loaded in the player
      this.pollTimer = null;
      this.isMuted = false;    // tracked here: YouTube's isMuted() lags behind mute()

      loadApi()
        .then((YT) => {
          this.player = new YT.Player(elementId, {
            width: "100%",
            height: "100%",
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
      this.state = STATE.UNSTARTED;
      this.stopPolling();
      if (this.ready && this.available) this.player.cueVideoById(videoId);
      if (wasPlaying) this.emit("onPlayingChange", false);
      this.emit("onTimeUpdate");
    }

    get duration() {
      // Until the current video has started, YouTube may still report the previous one.
      const reported = this.isStarted() ? this.player.getDuration() : 0;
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
      if (!this.ready || !this.available) return;
      if (this.isStarted()) this.player.playVideo();
      else this.player.loadVideoById({ videoId: this.videoId, startSeconds: this.cursor });
    }

    pause() {
      if (this.isStarted()) this.player.pauseVideo();
    }

    toggle() {
      if (this.playing) this.pause(); else this.play();
    }

    /** Moves to a position in seconds, keeping the current play/pause state. */
    seek(seconds) {
      const max = this.duration || Infinity;
      const target = Math.min(max, Math.max(0, seconds));
      this.cursor = target;
      if (this.isStarted()) this.player.seekTo(target, true);
      this.emit("onTimeUpdate");
    }

    get muted() {
      return this.isMuted;
    }

    /** Toggles the sound and returns the new muted state. */
    toggleMute() {
      if (!this.ready || !this.available) return this.isMuted;
      this.isMuted = !this.isMuted;
      if (this.isMuted) this.player.mute(); else this.player.unMute();
      return this.isMuted;
    }

    // ---------- internals ----------

    /** True once the current video has been started (its time is meaningful). */
    isStarted() {
      return this.ready && this.available &&
        this.state !== STATE.UNSTARTED && this.state !== STATE.CUED;
    }

    handleReady() {
      this.ready = true;
      if (this.videoId && this.available) this.player.cueVideoById(this.videoId);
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
