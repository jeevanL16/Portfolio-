import { ENABLE_INTRO } from '../data/features';

const SESSION_KEY = 'jl-intro-seen';
const VIDEO_SRC = '/videos/intro.mp4';
const POSTER_SRC = '/images/intro-poster.webp';
const STARTUP_TIMEOUT_MS = 1800;
const STALL_TIMEOUT_MS = 1800;

export type IntroEndReason = 'ended' | 'skip' | 'escape' | 'timeout' | 'stall' | 'error' | 'autoplay' | 'ineligible';

interface IntroState {
  active: boolean;
  isReplay: boolean;
  savedScrollY: number;
  replayOpener: HTMLElement | null;
  done: boolean;
  startedPlaying: boolean;
  rvfcId: number | null;
  rafId: number;
  startupTimer: number | null;
  stallTimer: number | null;
  safetyTimer: number | null;
  cleanups: Array<() => void>;
}

let state: IntroState | null = null;
let removeTimer: number | null = null;
let mainResetTimer: number | null = null;

function clearExitTimers(): void {
  if (removeTimer !== null) {
    window.clearTimeout(removeTimer);
    removeTimer = null;
  }
  if (mainResetTimer !== null) {
    window.clearTimeout(mainResetTimer);
    mainResetTimer = null;
  }
}

function markSessionSeen(): void {
  try {
    sessionStorage.setItem(SESSION_KEY, '1');
  } catch {}
}

function hasSeenSession(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function isAutoEligible(): boolean {
  if (window.location.pathname !== '/') return false;
  if (window.location.hash) return false;
  if (hasSeenSession()) return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    if (localStorage.getItem('jl-motion') === 'paused') return false;
  } catch {}
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (conn?.saveData) return false;
  if (conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g') return false;
  if (!navigator.onLine) return false;
  return true;
}

function cancelCallbacks(s: IntroState, video: HTMLVideoElement | null): void {
  if (s.startupTimer !== null) {
    window.clearTimeout(s.startupTimer);
    s.startupTimer = null;
  }
  if (s.stallTimer !== null) {
    window.clearTimeout(s.stallTimer);
    s.stallTimer = null;
  }
  if (s.safetyTimer !== null) {
    window.clearTimeout(s.safetyTimer);
    s.safetyTimer = null;
  }
  if (s.rafId) {
    cancelAnimationFrame(s.rafId);
    s.rafId = 0;
  }
  if (s.rvfcId !== null && video && typeof (video as HTMLVideoElement & { cancelVideoFrameCallback?: (id: number) => void }).cancelVideoFrameCallback === 'function') {
    try {
      (video as HTMLVideoElement & { cancelVideoFrameCallback: (id: number) => void }).cancelVideoFrameCallback(s.rvfcId);
    } catch {}
    s.rvfcId = null;
  }
}

function releaseVideo(video: HTMLVideoElement | null): void {
  if (!video) return;
  try {
    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.load();
  } catch {}
}

export function getIsIntroActive(): boolean {
  if (!ENABLE_INTRO) return false;
  return document.documentElement.getAttribute('data-intro') === 'active';
}

function runIntro(isReplay: boolean, replayOpener: HTMLElement | null = null): void {
  const overlay = document.querySelector<HTMLElement>('[data-intro-overlay]');
  const video = overlay?.querySelector<HTMLVideoElement>('[data-intro-video]') ?? null;
  const skipBtn = overlay?.querySelector<HTMLButtonElement>('[data-intro-skip]') ?? null;
  const bar = overlay?.querySelector<HTMLElement>('[data-intro-progress]') ?? null;
  const tint = overlay?.querySelector<HTMLElement>('[data-intro-tint]') ?? null;
  const stage = overlay?.querySelector<HTMLElement>('[data-intro-stage]') ?? null;
  const main = document.getElementById('main-content');

  if (!overlay || !video || !stage) {
    document.documentElement.removeAttribute('data-intro');
    window.dispatchEvent(new CustomEvent('jl-intro-complete', { detail: { reason: 'ineligible', isReplay } }));
    return;
  }

  // Cancel any pending fade-out / release timer from a prior run before starting
  clearExitTimers();
  if (state && !state.done) {
    finishIntro('skip');
    clearExitTimers();
  }

  const savedScrollY = window.scrollY;
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';

  const s: IntroState = {
    active: true,
    isReplay,
    savedScrollY,
    replayOpener,
    done: false,
    startedPlaying: false,
    rvfcId: null,
    rafId: 0,
    startupTimer: null,
    stallTimer: null,
    safetyTimer: null,
    cleanups: [],
  };
  state = s;

  if (!isReplay) markSessionSeen();

  // Set DOM state
  document.documentElement.setAttribute('data-intro', 'active');
  document.body.style.overflow = 'hidden';
  overlay.hidden = false;
  overlay.classList.remove('is-leaving', 'is-fast-exit', 'is-light-exit', 'is-playing');
  if (isLight) overlay.dataset.exitTheme = 'light';
  else overlay.dataset.exitTheme = 'dark';
  if (bar) bar.style.transform = 'scaleX(0)';
  if (tint) tint.style.opacity = '0';
  if (stage) {
    stage.style.transform = 'scale(1)';
    stage.style.opacity = '1';
  }
  if (video) {
    video.style.opacity = '1';
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('poster', POSTER_SRC);
    video.setAttribute('preload', 'auto');
    video.setAttribute('src', VIDEO_SRC);
    if (video.readyState >= 1) video.currentTime = 0;
  }

  // Apply subtle monitor perspective starting state only during normal auto-intro on homepage
  if (!isReplay && main) {
    main.style.transformOrigin = '50% 42vh';
    main.style.transform = 'scale(0.968)';
  }

  const finish = (reason: IntroEndReason) => {
    if (s.done) return;
    s.done = true;
    s.active = false;
    cancelCallbacks(s, video);
    s.cleanups.forEach((fn) => fn());
    s.cleanups = [];

    const fastExit = reason === 'skip' || reason === 'escape' || reason === 'timeout' || reason === 'error' || reason === 'autoplay';

    // Immediately unlock scroll & mark intro leaving so homepage emerges seamlessly
    document.body.style.overflow = '';
    if (reason === 'ended' && !isReplay) {
      // Short final blend into homepage (no black pause, no white flash)
      overlay.classList.add('is-leaving');
      if (isLight) overlay.classList.add('is-light-exit');
    } else {
      overlay.classList.add(fastExit ? 'is-fast-exit' : 'is-leaving');
    }

    if (main && !isReplay) {
      main.style.transition = fastExit
        ? 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)'
        : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)';
      main.style.transform = 'scale(1)';
      mainResetTimer = window.setTimeout(() => {
        mainResetTimer = null;
        if (state !== s) return;
        main.style.transition = '';
        main.style.transform = '';
        main.style.transformOrigin = '';
      }, 500);
    }

    document.documentElement.removeAttribute('data-intro');

    // Emit completion synchronously enough that hero reveal syncs with the monitor opening
    window.dispatchEvent(
      new CustomEvent('jl-intro-complete', {
        detail: { reason, isReplay },
      })
    );

    const removeDelay = fastExit ? 260 : 440;
    removeTimer = window.setTimeout(() => {
      removeTimer = null;
      if (state !== s) return;
      releaseVideo(video);
      overlay.hidden = true;
      overlay.classList.remove('is-leaving', 'is-fast-exit', 'is-light-exit', 'is-playing');
      if (bar) bar.style.transform = 'scaleX(0)';
      if (tint) tint.style.opacity = '0';
      if (stage) {
        stage.style.transform = '';
        stage.style.opacity = '';
      }
      if (isReplay) {
        window.scrollTo({ top: s.savedScrollY, behavior: 'instant' });
        s.replayOpener?.focus({ preventScroll: true });
      }
    }, removeDelay);
  };

  // Expose helper for cleanup during ClientRouter swaps
  (s as IntroState & { finish?: (r: IntroEndReason) => void }).finish = finish;

  const updateProgress = () => {
    if (s.done || !video) return;
    if (!s.startedPlaying && video.currentTime > 0) {
      s.startedPlaying = true;
      clearStartup();
      clearStall();
      overlay.classList.add('is-playing');
    }
    const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 5.28;
    const t = Math.min(dur, Math.max(0, video.currentTime));
    const ratio = t / dur;

    if (bar) {
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    // Visual timeline tuned to inspected frames:
    // 0.00–4.40s: unobstructed playback (camera glides toward central monitor)
    // 4.40–4.92s: central monitor turns deep navy (#131B34); subtle push-in & navy tint
    // 4.92–5.28s: crossfade into homepage emerging smoothly from the monitor
    if (t >= 4.35 && stage && tint) {
      const p = Math.min(1, (t - 4.35) / 0.58);
      const ease = p * p * (3 - 2 * p);
      const scale = 1 + ease * 0.16;
      stage.style.transformOrigin = '45% 50%';
      stage.style.transform = `scale(${scale.toFixed(4)})`;
      tint.style.opacity = (ease * (isLight ? 0.55 : 0.42)).toFixed(3);
    }

    if (t >= dur - 0.36 && !s.done) {
      // Begin synchronized monitor-to-homepage crossfade right before final frame ends
      finish('ended');
    }
  };

  const hasRvfc = typeof (video as HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => number }).requestVideoFrameCallback === 'function';

  const tick = () => {
    if (s.done) return;
    updateProgress();
    if (s.done) return;
    if (hasRvfc) {
      s.rvfcId = (video as HTMLVideoElement & { requestVideoFrameCallback: (cb: () => void) => number }).requestVideoFrameCallback(tick);
    } else {
      s.rafId = requestAnimationFrame(tick);
    }
  };

  const clearStartup = () => {
    if (s.startupTimer !== null) {
      window.clearTimeout(s.startupTimer);
      s.startupTimer = null;
    }
  };

  const clearStall = () => {
    if (s.stallTimer !== null) {
      window.clearTimeout(s.stallTimer);
      s.stallTimer = null;
    }
  };

  const onPlaying = () => {
    if (s.done) return;
    s.startedPlaying = true;
    clearStartup();
    clearStall();
    overlay.classList.add('is-playing');
    video.style.opacity = '1';
    if (!s.rafId && s.rvfcId === null) tick();
  };

  const onWaiting = () => {
    if (s.done || !s.startedPlaying || document.hidden) return;
    clearStall();
    s.stallTimer = window.setTimeout(() => finish('stall'), STALL_TIMEOUT_MS);
  };

  const onEnded = () => finish('ended');
  const onError = () => finish('error');

  const onVisibility = () => {
    if (s.done) return;
    if (document.hidden) {
      clearStall();
      video.pause();
    } else if (s.startedPlaying) {
      video.play().catch(() => finish('autoplay'));
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && !s.done) {
      e.preventDefault();
      finish('escape');
    }
  };

  const onSkip = () => finish('skip');

  skipBtn?.addEventListener('click', onSkip);
  window.addEventListener('keydown', onKeyDown);
  document.addEventListener('visibilitychange', onVisibility);
  video.addEventListener('playing', onPlaying);
  video.addEventListener('timeupdate', updateProgress);
  video.addEventListener('waiting', onWaiting);
  video.addEventListener('stalled', onWaiting);
  video.addEventListener('ended', onEnded);
  video.addEventListener('error', onError);

  s.cleanups.push(() => {
    skipBtn?.removeEventListener('click', onSkip);
    window.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('visibilitychange', onVisibility);
    video.removeEventListener('playing', onPlaying);
    video.removeEventListener('timeupdate', updateProgress);
    video.removeEventListener('waiting', onWaiting);
    video.removeEventListener('stalled', onWaiting);
    video.removeEventListener('ended', onEnded);
    video.removeEventListener('error', onError);
  });

  // Fail-safe: never stall longer than ~1.15s waiting for first playback frame
  s.startupTimer = window.setTimeout(() => {
    if (!s.startedPlaying && !s.done) finish('timeout');
  }, STARTUP_TIMEOUT_MS);

  // Absolute ceiling safety net (e.g. broken decoder never emitting ended)
  s.safetyTimer = window.setTimeout(() => {
    if (!s.done) finish('timeout');
  }, 8500);

  // Focus skip button subtly for immediate keyboard accessibility
  if (isReplay) skipBtn?.focus();

  const playPromise = video.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch(() => {
      if (state !== s || s.startedPlaying || s.done) return;
      finish('autoplay');
    });
  }
}

export function finishIntro(reason: IntroEndReason = 'skip'): void {
  const s = state as (IntroState & { finish?: (r: IntroEndReason) => void }) | null;
  if (s && !s.done && s.finish) {
    s.finish(reason);
  } else {
    clearExitTimers();
    document.documentElement.removeAttribute('data-intro');
    document.body.style.overflow = '';
  }
}

export function initCinematicIntro(): void {
  if (!ENABLE_INTRO) {
    document.documentElement.removeAttribute('data-intro');
    return;
  }
  // Bind Replay Intro buttons across all pages (including post-navigation)
  document.querySelectorAll<HTMLButtonElement>('[data-replay-intro]').forEach((btn) => {
    if (btn.dataset.bound === 'true') return;
    btn.dataset.bound = 'true';
    btn.addEventListener('click', () => {
      runIntro(true, btn);
    });
  });

  // Auto-play ONLY on first eligible homepage visit in session
  const flaggedActive = document.documentElement.getAttribute('data-intro') === 'active';
  if (flaggedActive) {
    if (isAutoEligible()) {
      runIntro(false, null);
    } else {
      document.documentElement.removeAttribute('data-intro');
      window.dispatchEvent(new CustomEvent('jl-intro-complete', { detail: { reason: 'ineligible', isReplay: false } }));
    }
  }
}
