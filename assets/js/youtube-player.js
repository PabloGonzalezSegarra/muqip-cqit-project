/**
 * Thin, resilient wrapper around the YouTube IFrame Player API.
 *
 * It exposes what the page needs (play, pause, seek, volume, current time)
 * and turns YouTube's callbacks into these handlers:
 *   onTimeUpdate()            while playing (polled) and after every seek
 *   onPlayingChange(playing)  playback started or stopped
 *   onModeChange(passthrough) YouTube is showing something of its own (an ad,
 *                             or loading): clicks should reach its player
 *   onUnavailable(reason)     the video cannot be played here, even after
 *                             retrying (see below)
 *
 * Resilience: loading YouTube sometimes fails or stalls for a moment, so the
 * wrapper does not give up at the first problem.
 *  - The API script is retried a few times, with a generous timeout.
 *  - If the player does not become ready in time, it is rebuilt.
 *  - Player errors that can be temporary (network, HTML5 playback, bad
 *    parameter) rebuild the player and resume at the same second, a few
 *    times with growing pauses. Only errors that cannot change (video
 *    removed, embedding not allowed, page opened from disk) stop at once.
 *  - retry() starts over on demand, without reloading the page.
 *
 * Note: YouTube refuses embedded playback on pages opened from disk (file://),
 * because they send no origin (player error 153).
 *
 * API reference: https://developers.google.com/youtube/iframe_api_reference
 */
(function (App) {
  "use strict";

  const API_URL = "https://www.youtube.com/iframe_api";
  const API_ATTEMPTS = 3;
  const API_TIMEOUT_MS = 20000;          // per attempt
  const READY_TIMEOUT_MS = 20000;        // from creating the player to onReady
  const MAX_RECOVERIES = 4;              // rebuilds per video before giving up
  const RECOVERY_DELAYS_MS = [1000, 2500, 5000, 8000];
  const POLL_INTERVAL_MS = 250;
  const DEFAULT_VOLUME = 40;             // 0-100; the page starts a bit below half volume

  // YT.PlayerState values, copied so they can be used before the API loads.
  const STATE = Object.freeze({ UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 });

  // Player errors that retrying cannot fix: 100 video not found or private,
  // 101/150 owner does not allow embedding.
  const FATAL_ERRORS = new Set([100, 101, 150]);

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  let apiPromise = null;

  /** One attempt at loading the API script. */
  function loadApiOnce() {
    return new Promise((resolve, reject) => {
      if (window.YT && window.YT.Player) { resolve(window.YT); return; }
      const script = document.createElement("script");
      const timer = setTimeout(() => {
        script.remove();
        // The script may have arrived without firing the callback yet.
        if (window.YT && window.YT.Player) resolve(window.YT); else reject(new Error("timeout"));
      }, API_TIMEOUT_MS);
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timer);
        if (typeof previous === "function") previous();
        resolve(window.YT);
      };
      script.src = API_URL;
      script.async = true;
      script.onerror = () => { clearTimeout(timer); script.remove(); reject(new Error("network")); };
      document.head.appendChild(script);
    });
  }

  /** Loads the IFrame API (retrying) and resolves with the global `YT` object. */
  function loadApi() {
    if (apiPromise) return apiPromise;
    apiPromise = (async () => {
      let lastError = null;
      for (let attempt = 0; attempt < API_ATTEMPTS; attempt += 1) {
        try {
          return await loadApiOnce();
        } catch (error) {
          lastError = error;
          await wait(RECOVERY_DELAYS_MS[attempt] || 5000);
        }
      }
      throw lastError;
    })();
    // A failed load can be tried again later (retry()).
    apiPromise.catch(() => { apiPromise = null; });
    return apiPromise;
  }

  class YouTubePlayer {
    /**
     * @param {string} elementId  element that YouTube replaces with its iframe
     * @param {{onTimeUpdate?: Function, onPlayingChange?: Function, onModeChange?: Function, onUnavailable?: Function}} handlers
     */
    constructor(elementId, handlers) {
      const placeholder = document.getElementById(elementId);
      this.elementId = elementId;
      this.host = placeholder.parentNode;           // where the iframe lives, to rebuild it
      this.placeholderClass = placeholder.className;
      this.handlers = handlers || {};
      this.player = null;
      this.generation = 0;     // increases on every rebuild; stale callbacks are ignored
      this.creating = false;
      this.ready = false;
      this.available = true;
      this.recoveries = 0;
      this.recovering = false; // rebuilding after a temporary problem
      this.readyTimer = null;
      this.state = STATE.UNSTARTED;
      this.videoId = null;
      this.durationHint = 0;   // known length, used until YouTube reports its own
      this.cursor = 0;         // position while nothing is loaded in the player
      this.pollTimer = null;
      this.isMuted = false;    // tracked here: YouTube's isMuted() lags behind mute()
      this.volume = DEFAULT_VOLUME;      // 0-100, applied once the player is ready
      this.lastVolume = DEFAULT_VOLUME;  // volume restored when unmuting from 0
      this.requested = false;  // play was asked for the current video (it may be showing an ad)
      this.playWhenReady = false;
    }

    /**
     * Creates the YouTube player for the current video. It is created lazily,
     * once the page shows the viewer, and with a video id: an embed created
     * hidden or without a video is less reliable.
     */
    create() {
      if (this.creating) return;
      this.creating = true;
      const generation = ++this.generation;
      loadApi()
        .then((YT) => {
          if (generation !== this.generation) return;
          this.ensurePlaceholder();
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
              onReady: () => { if (generation === this.generation) this.handleReady(); },
              onStateChange: (event) => { if (generation === this.generation) this.handleState(event.data); },
              onError: (event) => { if (generation === this.generation) this.handleError(event.data); },
            },
          });
          clearTimeout(this.readyTimer);
          this.readyTimer = setTimeout(() => {
            if (generation === this.generation && !this.ready) this.recover(`no onReady after ${READY_TIMEOUT_MS / 1000} s`);
          }, READY_TIMEOUT_MS);
        })
        .catch((error) => {
          // loadApi() already retried; report which part failed.
          if (generation === this.generation) this.markUnavailable(`iframe_api script ${error.message} after ${API_ATTEMPTS} attempts`);
        });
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
      this.recoveries = 0;
      this.state = STATE.UNSTARTED;
      this.stopPolling();
      if (!this.player && !this.creating) this.create();
      else if (this.ready && this.available) this.player.cueVideoById(videoId);
      if (wasPlaying) this.emit("onPlayingChange", false);
      this.emit("onTimeUpdate");
    }

    /** Starts over after the player was given up as unavailable. */
    retry() {
      this.available = true;
      this.recoveries = 0;
      this.rebuild();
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
      return this.recovering || (this.ready && this.available && (this.state === STATE.UNSTARTED || this.state === STATE.BUFFERING));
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
      if (this.ready && this.available && (this.requested || this.isStarted())) this.player.pauseVideo();
    }

    toggle() {
      if (this.playing) this.pause(); else this.play();
    }

    /** Moves to a position in seconds, keeping the current play/pause state. */
    seek(seconds) {
      const max = this.duration || Infinity;
      const target = Math.min(max, Math.max(0, seconds));
      this.cursor = target;
      if (this.ready && this.available && (this.isStarted() || this.requested)) this.player.seekTo(target, true);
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
      this.isMuted = !this.isMuted;
      if (!this.isMuted && this.volume === 0) this.volume = this.lastVolume;
      if (this.ready && this.available) this.applyVolume();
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
      clearTimeout(this.readyTimer);
      this.ready = true;
      this.creating = false;
      if (this.recovering) console.info("[YouTube player] recovered");
      this.recovering = false;
      this.emit("onModeChange", this.passthrough);
      this.applyVolume();
      // The video may have changed while the player was being created.
      const data = this.player.getVideoData ? this.player.getVideoData() : null;
      if (this.videoId && (!data || data.video_id !== this.videoId)) this.player.cueVideoById(this.videoId);
      if (this.playWhenReady) { this.playWhenReady = false; this.play(); }
    }

    handleState(state) {
      const wasPlaying = this.playing;
      this.state = state;
      if (state === STATE.PLAYING) this.recoveries = 0;   // healthy again
      if (this.playing) this.startPolling(); else this.stopPolling();
      if (this.isStarted()) this.cursor = this.player.getCurrentTime();
      if (wasPlaying !== this.playing) this.emit("onPlayingChange", this.playing);
      this.emit("onModeChange", this.passthrough);
      this.emit("onTimeUpdate");
    }

    handleError(code) {
      const fromDisk = location.protocol === "file:";
      if (FATAL_ERRORS.has(code) || (code === 153 && fromDisk)) this.markUnavailable(`player error ${code}`);
      else this.recover(`player error ${code}`);
    }

    /** Rebuilds the player after a temporary problem, resuming where it was. */
    recover(reason) {
      if (!this.available) return;
      if (this.recoveries >= MAX_RECOVERIES) { this.markUnavailable(reason); return; }
      const delay = RECOVERY_DELAYS_MS[this.recoveries] || 8000;
      this.recoveries += 1;
      console.warn(`[YouTube player] ${reason}: rebuilding in ${delay / 1000} s (attempt ${this.recoveries} of ${MAX_RECOVERIES})`);
      const resume = this.requested || this.playing || this.playWhenReady;
      if (this.isStarted()) this.cursor = this.player.getCurrentTime();
      this.teardown();
      this.recovering = true;
      this.emit("onModeChange", true);   // the page shows its "loading" notice meanwhile
      const generation = this.generation;
      setTimeout(() => {
        if (generation !== this.generation || !this.available) return;
        this.requested = false;
        this.playWhenReady = resume;
        this.create();
      }, delay);
    }

    rebuild() {
      const resume = this.requested || this.playWhenReady;
      this.teardown();
      this.requested = false;
      this.playWhenReady = resume;
      this.create();
    }

    /** Removes the current player (if any) so a new one can be created. */
    teardown() {
      clearTimeout(this.readyTimer);
      const wasPlaying = this.playing;
      this.stopPolling();
      this.generation += 1;
      this.creating = false;
      this.ready = false;
      this.state = STATE.UNSTARTED;
      if (this.player && typeof this.player.destroy === "function") {
        try { this.player.destroy(); } catch (error) { /* already gone */ }
      }
      this.player = null;
      this.ensurePlaceholder();
      if (wasPlaying) this.emit("onPlayingChange", false);
      this.emit("onModeChange", false);
    }

    /** Puts back the element YouTube replaces with its iframe, if it is gone. */
    ensurePlaceholder() {
      if (document.getElementById(this.elementId)) return;
      const div = document.createElement("div");
      div.id = this.elementId;
      div.className = this.placeholderClass;
      this.host.insertBefore(div, this.host.firstChild);
    }

    markUnavailable(reason) {
      if (!this.available) return;
      clearTimeout(this.readyTimer);
      console.warn(`[YouTube player] giving up: ${reason}`);
      this.available = false;
      this.recovering = false;
      const wasPlaying = this.playing;
      this.stopPolling();
      this.state = STATE.UNSTARTED;
      this.creating = false;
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
