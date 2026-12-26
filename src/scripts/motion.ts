import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const REVEAL_SELECTOR =
  '[data-reveal-heading], [data-reveal-project], [data-skill-group], [data-reveal-skill], [data-timeline-item], [data-reveal-cert], .details-col > *, .frame-col';

let activeCleanup: Array<() => void> = [];
let roleTimer: number | null = null;
let floatTween: gsap.core.Tween | null = null;
let revealObserver: IntersectionObserver | null = null;
let deferredId: number | null = null;
let deferredKind: 'idle' | 'timeout' | null = null;
let ctx: gsap.Context | null = null;
let pageTriggers: ScrollTrigger[] = [];
let heroPlayed = false;
let startRolesRef: () => void = () => {};
let refreshTimer: number | null = null;

const isMotionDisabled = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  document.documentElement.getAttribute('data-motion') === 'paused';

/**
 * Fail-safe: clears inline GSAP opacity/transform/visibility styles so content
 * is never left stuck hidden during pauses, navigation, print, or errors.
 */
export function revealAllContent(): void {
  const els = document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR);
  if (els.length) {
    gsap.killTweensOf(els);
    gsap.set(els, { clearProps: 'opacity,transform,visibility' });
  }
  const heroEls = document.querySelectorAll<HTMLElement>(
    '[data-hero-ambient], [data-nav-shell], [data-hero-avail], [data-hero-eyebrow], [data-char], [data-portrait-entrance], [data-hero-roles], [data-hero-intro], [data-hero-action], [data-scroll-cue]'
  );
  if (heroEls.length) {
    gsap.killTweensOf(heroEls);
    gsap.set(heroEls, { clearProps: 'opacity,transform,visibility' });
  }
}

export function cleanupPortfolioMotion(): void {
  if (refreshTimer !== null) {
    window.clearTimeout(refreshTimer);
    refreshTimer = null;
  }
  if (deferredId !== null) {
    if (deferredKind === 'idle' && typeof window.cancelIdleCallback === 'function') {
      window.cancelIdleCallback(deferredId);
    } else {
      window.clearTimeout(deferredId);
    }
    deferredId = null;
    deferredKind = null;
  }
  if (revealObserver) {
    revealObserver.disconnect();
    revealObserver = null;
  }
  if (roleTimer !== null) {
    window.clearInterval(roleTimer);
    roleTimer = null;
  }
  if (floatTween) {
    floatTween.kill();
    floatTween = null;
  }
  activeCleanup.forEach((fn) => fn());
  activeCleanup = [];
  pageTriggers.forEach((st) => st.kill());
  pageTriggers = [];
  if (ctx) {
    ctx.revert();
    ctx = null;
  }
}

export function playHeroEntrance(mode: 'cinematic' | 'fast' | 'instant' = 'cinematic'): void {
  if (heroPlayed) return;
  heroPlayed = true;
  if (mode === 'instant' || isMotionDisabled()) {
    revealAllContent();
    startRolesRef();
    return;
  }

  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (!hero) {
    startRolesRef();
    return;
  }

  const fast = mode === 'fast';
  const compact = window.innerWidth < 768;
  const s = fast ? 0.42 : compact ? 0.78 : 1;

  const tl = gsap.timeline({
    defaults: { ease: 'power3.out' },
    onComplete: () => {
      const doneEls = hero.querySelectorAll<HTMLElement>(
        '[data-hero-ambient], [data-hero-avail], [data-hero-eyebrow], [data-char], [data-portrait-entrance], [data-hero-roles], [data-hero-intro], [data-hero-action], [data-scroll-cue]'
      );
      gsap.set(doneEls, { clearProps: 'opacity,transform' });
      const nav = document.querySelector<HTMLElement>('[data-nav-shell]');
      if (nav) gsap.set(nav, { clearProps: 'opacity,transform' });
      startRolesRef();
    },
  });

  const ambient = hero.querySelector('[data-hero-ambient]');
  const header = document.querySelector('[data-nav-shell]');
  const avail = hero.querySelector('[data-hero-avail]');
  const eyebrow = hero.querySelector('[data-hero-eyebrow]');
  const chars = hero.querySelectorAll('[data-char]');
  const portraitEntrance = hero.querySelector('[data-portrait-entrance]');
  const roleBox = hero.querySelector('[data-hero-roles]');
  const intro = hero.querySelector('[data-hero-intro]');
  const actions = hero.querySelectorAll('[data-hero-action]');
  const scrollCue = hero.querySelector('[data-scroll-cue]');

  if (ambient) tl.from(ambient, { opacity: 0, duration: 0.45 * s }, 0);
  if (header) tl.from(header, { y: -12, opacity: 0, duration: 0.36 * s }, 0);
  if (avail) tl.from(avail, { y: 10, opacity: 0, duration: 0.34 * s }, 0.08 * s);
  if (eyebrow) tl.from(eyebrow, { y: 10, opacity: 0, duration: 0.34 * s }, 0.15 * s);

  if (chars.length) {
    tl.from(
      chars,
      {
        yPercent: 108,
        opacity: 0,
        duration: 0.44 * s,
        stagger: 0.028 * s,
        ease: 'power4.out',
      },
      0.22 * s
    );
  }

  // Portrait stays visible (opacity: 1) from frame 0 to protect LCP
  if (portraitEntrance) {
    tl.from(
      portraitEntrance,
      {
        y: 18,
        scale: 0.97,
        rotation: -1.6,
        duration: 0.62 * s,
        ease: 'power3.out',
      },
      0.1 * s
    );
  }

  if (roleBox) tl.from(roleBox, { y: 12, opacity: 0, duration: 0.36 * s }, 0.35 * s);
  if (intro) tl.from(intro, { y: 12, opacity: 0, duration: 0.38 * s }, 0.45 * s);
  if (actions.length) {
    tl.from(actions, { y: 10, opacity: 0, duration: 0.3 * s, stagger: 0.045 * s }, 0.55 * s);
  }
  if (scrollCue) {
    tl.from(scrollCue, { y: 8, opacity: 0, duration: 0.28 * s }, 0.65 * s);
  }
}

export function initPortfolioMotion(options?: { waitForIntro?: boolean }): void {
  cleanupPortfolioMotion();
  heroPlayed = false;

  const waitForIntro = Boolean(options?.waitForIntro);
  const motionDisabled = isMotionDisabled();
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Always start with clean visible content
  revealAllContent();

  // 1. Rotating roles (hold 3000ms, crisp vertical mask slide 450ms total)
  const roleTrack = document.querySelector<HTMLElement>('[data-role-rotator]');
  let startRoles = () => {};
  let stopRoles = () => {};

  if (roleTrack) {
    const items = Array.from(roleTrack.querySelectorAll<HTMLElement>('[data-role-item]'));
    if (items.length > 1) {
      let idx = 0;
      items.forEach((el, i) => {
        gsap.set(el, { yPercent: i === 0 ? 0 : 110, opacity: i === 0 ? 1 : 0 });
      });

      const cycle = () => {
        if (document.hidden || isMotionDisabled()) return;
        const current = items[idx];
        const nextIdx = (idx + 1) % items.length;
        const next = items[nextIdx];
        idx = nextIdx;

        gsap.to(current, {
          yPercent: -115,
          opacity: 0,
          duration: 0.22,
          ease: 'power2.in',
        });
        gsap.fromTo(
          next,
          { yPercent: 115, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.25, ease: 'power3.out', delay: 0.2 }
        );
      };

      startRoles = () => {
        if (roleTimer !== null || isMotionDisabled()) return;
        roleTimer = window.setInterval(cycle, 3000);
      };
      stopRoles = () => {
        if (roleTimer !== null) {
          window.clearInterval(roleTimer);
          roleTimer = null;
        }
      };

      startRolesRef = startRoles;
      if (!motionDisabled && !waitForIntro) startRoles();
    }
  }

  // Handle Pause motion / Resume motion / Reduced motion changes immediately & safely
  const onMotionToggle = () => {
    if (isMotionDisabled()) {
      stopRoles();
      floatTween?.pause();
      revealObserver?.disconnect();
      revealAllContent();
    } else {
      startRoles();
      floatTween?.resume();
    }
  };
  window.addEventListener('jl-motion-change', onMotionToggle);
  activeCleanup.push(() => window.removeEventListener('jl-motion-change', onMotionToggle));

  // Ensure print preview always renders every element at full visibility
  const onBeforePrint = () => revealAllContent();
  window.addEventListener('beforeprint', onBeforePrint);
  activeCleanup.push(() => window.removeEventListener('beforeprint', onBeforePrint));

  // Pause continuous loops in background tabs and resume cleanly when visible
  const onVisibility = () => {
    const hidden = document.hidden;
    document.documentElement.toggleAttribute('data-tab-hidden', hidden);
    if (hidden) {
      floatTween?.pause();
    } else if (!isMotionDisabled()) {
      floatTween?.resume();
      scheduleRefresh();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);
  activeCleanup.push(() => {
    document.removeEventListener('visibilitychange', onVisibility);
    document.documentElement.removeAttribute('data-tab-hidden');
  });

  // Debounced ScrollTrigger refresh after resize, orientation changes, fonts & images load
  const scheduleRefresh = () => {
    if (refreshTimer !== null) window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(() => {
      refreshTimer = null;
      if (isMotionDisabled()) return;
      pageTriggers.forEach((st) => st.refresh());
    }, 180);
  };
  window.addEventListener('resize', scheduleRefresh, { passive: true });
  window.addEventListener('orientationchange', scheduleRefresh, { passive: true });
  activeCleanup.push(() => {
    window.removeEventListener('resize', scheduleRefresh);
    window.removeEventListener('orientationchange', scheduleRefresh);
  });

  // Refresh ScrollTrigger & reveal visible elements when filters/search update the page
  const onContentChanged = () => {
    if (isMotionDisabled()) {
      revealAllContent();
    } else {
      document.querySelectorAll<HTMLElement>('[data-reveal-heading], [data-reveal-project], [data-reveal-cert]').forEach((el) => {
        if (!el.hidden) {
          gsap.killTweensOf(el);
          gsap.set(el, { clearProps: 'opacity,transform,visibility' });
        }
      });
    }
    pageTriggers.forEach((st) => st.refresh());
  };
  window.addEventListener('jl-content-changed', onContentChanged);
  activeCleanup.push(() => window.removeEventListener('jl-content-changed', onContentChanged));

  if (motionDisabled) return;

  // Lightweight blue-violet tap ripple strictly on touch pointers (zero continuous tracking)
  const RIPPLE_SELECTOR =
    '.btn-primary, .btn-secondary, .btn-ghost, .social-btn, .filter-chip, .copy-btn, .theme-btn, .motion-btn, .menu-btn, .drawer-link, .gh-link, .cert-summary, .footer-replay';
  const onTouchRipple = (e: PointerEvent) => {
    if (e.pointerType !== 'touch' || isMotionDisabled()) return;
    const rawTarget = e.target as HTMLElement | null;
    const host = rawTarget?.closest<HTMLElement>(RIPPLE_SELECTOR);
    if (!host) return;
    const rect = host.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const size = Math.max(rect.width, rect.height) * 1.45;
    const ripple = document.createElement('span');
    ripple.className = 'jl-ripple';
    ripple.setAttribute('aria-hidden', 'true');
    ripple.style.width = `${size.toFixed(0)}px`;
    ripple.style.height = `${size.toFixed(0)}px`;
    ripple.style.left = `${(e.clientX - rect.left - size / 2).toFixed(0)}px`;
    ripple.style.top = `${(e.clientY - rect.top - size / 2).toFixed(0)}px`;
    host.classList.add('jl-ripple-host');
    host.appendChild(ripple);
    const cleanup = () => {
      ripple.remove();
    };
    ripple.addEventListener('animationend', cleanup, { once: true });
    window.setTimeout(cleanup, 560);
  };
  document.addEventListener('pointerdown', onTouchRipple, { passive: true });
  activeCleanup.push(() => document.removeEventListener('pointerdown', onTouchRipple));

  const returnedScrolled = window.scrollY > 40;

  try {
    ctx = gsap.context(() => {
      // 2. Coordinated Hero Entrance (waits for intro video on eligible first visits)
      const hero = document.querySelector<HTMLElement>('[data-hero]');
      if (hero && !returnedScrolled && !waitForIntro) {
        playHeroEntrance('cinematic');
      } else if (hero && returnedScrolled) {
        heroPlayed = true;
      }

      // Gentle idle float on portrait wrapper (pauses cleanly when motion paused)
      const floater = document.querySelector<HTMLElement>('[data-portrait-float]');
      if (floater) {
        floatTween = gsap.to(floater, {
          y: -7,
          duration: 3.6,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: 0.95,
        });
      }
    });

    const localCtx = ctx;

    /**
     * Progressive-enhancement reveal animator:
     * Content stays 100% VISIBLE (opacity: 1) at rest in HTML/CSS and when offscreen,
     * so full-page captures, jump links, filters, search, or failed observers never leave
     * blank voids. Only when an element genuinely scrolls into view does it animate
     * cleanly into place and clear inline properties upon completion.
     */
    const attachScrollReveals = () => {
      if (ctx !== localCtx || isMotionDisabled()) return;

      if ('IntersectionObserver' in window) {
        const revealed = new WeakSet<Element>();
        const animateEntry = (el: HTMLElement, kind: 'heading' | 'project' | 'skill-group' | 'timeline' | 'cert') => {
          if (revealed.has(el) || isMotionDisabled() || el.hidden) return;
          revealed.add(el);
          revealObserver?.unobserve(el);

          if (kind === 'heading') {
            gsap.fromTo(
              el,
              { y: 18, opacity: 0.35 },
              { y: 0, opacity: 1, duration: 0.48, ease: 'power3.out', clearProps: 'transform,opacity' }
            );
          } else if (kind === 'project') {
            const frame = el.querySelector<HTMLElement>('.frame-col');
            const details = el.querySelectorAll<HTMLElement>('.details-col > *');
            if (frame && details.length) {
              gsap.fromTo(
                frame,
                { y: 24, scale: 0.98 },
                { y: 0, scale: 1, duration: 0.52, ease: 'power3.out', clearProps: 'transform' }
              );
              gsap.fromTo(
                details,
                { y: 14, opacity: 0.35 },
                { y: 0, opacity: 1, duration: 0.4, stagger: 0.04, ease: 'power3.out', clearProps: 'transform,opacity' }
              );
            } else {
              gsap.fromTo(
                el,
                { y: 22, scale: 0.985, opacity: 0.4 },
                { y: 0, scale: 1, opacity: 1, duration: 0.46, ease: 'power3.out', clearProps: 'transform,opacity' }
              );
            }
          } else if (kind === 'skill-group') {
            const items = el.querySelectorAll<HTMLElement>('[data-reveal-skill]');
            if (items.length) {
              gsap.fromTo(
                items,
                { y: 12, opacity: 0.35 },
                { y: 0, opacity: 1, duration: 0.38, stagger: 0.04, ease: 'power2.out', clearProps: 'transform,opacity' }
              );
            }
          } else if (kind === 'timeline') {
            gsap.fromTo(
              el,
              { x: -14, opacity: 0.35 },
              { x: 0, opacity: 1, duration: 0.45, ease: 'power3.out', clearProps: 'transform,opacity' }
            );
          } else {
            gsap.fromTo(
              el,
              { y: 14, opacity: 0.35 },
              { y: 0, opacity: 1, duration: 0.38, ease: 'power3.out', clearProps: 'transform,opacity' }
            );
          }
        };

        const getKind = (el: Element): 'heading' | 'project' | 'skill-group' | 'timeline' | 'cert' => {
          if (el.hasAttribute('data-reveal-heading')) return 'heading';
          if (el.hasAttribute('data-reveal-project')) return 'project';
          if (el.hasAttribute('data-skill-group')) return 'skill-group';
          if (el.hasAttribute('data-timeline-item')) return 'timeline';
          return 'cert';
        };

        revealObserver = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              const target = entry.target as HTMLElement;
              animateEntry(target, getKind(target));
            });
          },
          { rootMargin: '0px 0px -4% 0px', threshold: 0.01 }
        );

        // Only observe elements genuinely below the current fold — anything already visible stays untouched
        const foldLimit = window.innerHeight * 0.96;
        document
          .querySelectorAll<HTMLElement>(
            '[data-reveal-heading], [data-reveal-project], [data-skill-group], [data-timeline-item], [data-reveal-cert]'
          )
          .forEach((el) => {
            if (el.hidden) return;
            const rect = el.getBoundingClientRect();
            if (rect.top < foldLimit) {
              revealed.add(el);
            } else {
              revealObserver?.observe(el);
            }
          });
      }

      // Experience & Education timeline vertical line draw (scrubbed on desktop AND mobile)
      localCtx?.add(() => {
        gsap.utils.toArray<HTMLElement>('[data-timeline-line]').forEach((line) => {
          const tween = gsap.fromTo(
            line,
            { scaleY: 0, transformOrigin: 'top center' },
            {
              scaleY: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: line.parentElement,
                start: 'top 84%',
                end: 'bottom 68%',
                scrub: 0.35,
              },
            }
          );
          if (tween.scrollTrigger) pageTriggers.push(tween.scrollTrigger);
        });
      });

      // Portrait interaction: pointer tilt on desktop; scroll parallax + tap feedback on touch/mobile
      const portraitStage = document.querySelector<HTMLElement>('[data-portrait-stage]');
      if (portraitStage) {
        const tiltCard = portraitStage.querySelector<HTMLElement>('[data-portrait-tilt]');
        const sheen = portraitStage.querySelector<HTMLElement>('[data-portrait-sheen]');
        const backPlane = portraitStage.querySelector<HTMLElement>('[data-portrait-back]');
        const bgLayer = portraitStage.querySelector<HTMLElement>('[data-portrait-bg]');

        if (finePointer && tiltCard) {
          gsap.set(tiltCard, { transformPerspective: 1150, transformOrigin: '50% 50%' });
          const rx = gsap.quickTo(tiltCard, 'rotationX', { duration: 0.45, ease: 'power3.out' });
          const ry = gsap.quickTo(tiltCard, 'rotationY', { duration: 0.45, ease: 'power3.out' });
          const bx = backPlane ? gsap.quickTo(backPlane, 'x', { duration: 0.6, ease: 'power3.out' }) : null;
          const by = backPlane ? gsap.quickTo(backPlane, 'y', { duration: 0.6, ease: 'power3.out' }) : null;
          const gx = bgLayer ? gsap.quickTo(bgLayer, 'x', { duration: 0.75, ease: 'power3.out' }) : null;
          const gy = bgLayer ? gsap.quickTo(bgLayer, 'y', { duration: 0.75, ease: 'power3.out' }) : null;

          const onMove = (e: PointerEvent) => {
            if (e.pointerType === 'touch' || isMotionDisabled()) return;
            const rect = portraitStage.getBoundingClientRect();
            const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
            const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
            rx((0.5 - py) * 10);
            ry((px - 0.5) * 10);
            bx?.((0.5 - px) * 16);
            by?.((0.5 - py) * 16);
            gx?.((px - 0.5) * 12);
            gy?.((py - 0.5) * 10);
            if (sheen) {
              sheen.style.setProperty('--sx', `${(px * 100).toFixed(1)}%`);
              sheen.style.setProperty('--sy', `${(py * 100).toFixed(1)}%`);
              sheen.style.opacity = '1';
            }
          };

          const onLeave = () => {
            rx(0);
            ry(0);
            bx?.(0);
            by?.(0);
            gx?.(0);
            gy?.(0);
            if (sheen) sheen.style.opacity = '0';
          };

          portraitStage.addEventListener('pointermove', onMove);
          portraitStage.addEventListener('pointerleave', onLeave);
          activeCleanup.push(() => {
            portraitStage.removeEventListener('pointermove', onMove);
            portraitStage.removeEventListener('pointerleave', onLeave);
          });
        } else if (!finePointer && tiltCard) {
          // Mobile-friendly portrait: lightweight scroll-based depth + subtle tap glow (no orientation prompt)
          const heroSec = portraitStage.closest<HTMLElement>('[data-hero]') ?? portraitStage;
          localCtx?.add(() => {
            if (bgLayer) {
              const tBg = gsap.to(bgLayer, {
                y: 26,
                ease: 'none',
                scrollTrigger: {
                  trigger: heroSec,
                  start: 'top top',
                  end: 'bottom top',
                  scrub: 0.35,
                },
              });
              if (tBg.scrollTrigger) pageTriggers.push(tBg.scrollTrigger);
            }
            if (backPlane) {
              const tBack = gsap.to(backPlane, {
                y: 12,
                x: -4,
                ease: 'none',
                scrollTrigger: {
                  trigger: heroSec,
                  start: 'top top',
                  end: 'bottom top',
                  scrub: 0.35,
                },
              });
              if (tBack.scrollTrigger) pageTriggers.push(tBack.scrollTrigger);
            }
          });

          const onPortraitTap = (e: PointerEvent) => {
            if (e.pointerType !== 'touch' || isMotionDisabled()) return;
            const rect = portraitStage.getBoundingClientRect();
            const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
            const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
            gsap.fromTo(
              tiltCard,
              { scale: 0.98 },
              { scale: 1, duration: 0.38, ease: 'power3.out', clearProps: 'transform' }
            );
            if (sheen) {
              sheen.style.setProperty('--sx', `${(px * 100).toFixed(1)}%`);
              sheen.style.setProperty('--sy', `${(py * 100).toFixed(1)}%`);
              sheen.style.opacity = '0.95';
              window.setTimeout(() => {
                sheen.style.opacity = '0';
              }, 380);
            }
          };
          portraitStage.addEventListener('pointerdown', onPortraitTap, { passive: true });
          activeCleanup.push(() => portraitStage.removeEventListener('pointerdown', onPortraitTap));
        }
      }

      // Desktop-only subtle 3D tilt on project browser frames & magnetic buttons
      if (finePointer) {
        document.querySelectorAll<HTMLElement>('[data-tilt-card]').forEach((card) => {
          gsap.set(card, { transformPerspective: 1100, transformOrigin: '50% 50%' });
          const rx = gsap.quickTo(card, 'rotationX', { duration: 0.4, ease: 'power3.out' });
          const ry = gsap.quickTo(card, 'rotationY', { duration: 0.4, ease: 'power3.out' });

          const onMove = (e: PointerEvent) => {
            if (e.pointerType === 'touch' || isMotionDisabled()) return;
            const rect = card.getBoundingClientRect();
            const px = (e.clientX - rect.left) / rect.width - 0.5;
            const py = (e.clientY - rect.top) / rect.height - 0.5;
            rx(-py * 4);
            ry(px * 5);
          };
          const onLeave = () => {
            rx(0);
            ry(0);
          };
          card.addEventListener('pointermove', onMove);
          card.addEventListener('pointerleave', onLeave);
          activeCleanup.push(() => {
            card.removeEventListener('pointermove', onMove);
            card.removeEventListener('pointerleave', onLeave);
          });
        });

        document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
          const mx = gsap.quickTo(el, 'x', { duration: 0.32, ease: 'power3.out' });
          const my = gsap.quickTo(el, 'y', { duration: 0.32, ease: 'power3.out' });

          const onMove = (e: PointerEvent) => {
            if (e.pointerType === 'touch' || isMotionDisabled()) return;
            const rect = el.getBoundingClientRect();
            mx((e.clientX - (rect.left + rect.width / 2)) * 0.18);
            my((e.clientY - (rect.top + rect.height / 2)) * 0.18);
          };
          const onLeave = () => {
            mx(0);
            my(0);
          };
          el.addEventListener('pointermove', onMove);
          el.addEventListener('pointerleave', onLeave);
          activeCleanup.push(() => {
            el.removeEventListener('pointermove', onMove);
            el.removeEventListener('pointerleave', onLeave);
          });
        });
      }
    };

    // Attach scroll reveals & timeline immediately so touch/mobile scrolling never misses them
    // (content remains opacity: 1 at rest, so zero risk of blank sections or LCP delay)
    attachScrollReveals();

    // Refresh ScrollTrigger positions once web fonts and images finish settling
    document.fonts?.ready.then(() => {
      if (ctx === localCtx && !isMotionDisabled()) scheduleRefresh();
    });
    if (document.readyState !== 'complete') {
      const onWinLoad = () => {
        if (ctx === localCtx && !isMotionDisabled()) scheduleRefresh();
      };
      window.addEventListener('load', onWinLoad, { once: true });
      activeCleanup.push(() => window.removeEventListener('load', onWinLoad));
    }
    document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => {
      if (img.complete) return;
      img.addEventListener('load', scheduleRefresh, { once: true });
      activeCleanup.push(() => img.removeEventListener('load', scheduleRefresh));
    });
  } catch {
    // Fail-safe: if any animation setup throws, guarantee everything stays visible
    revealAllContent();
  }
}
