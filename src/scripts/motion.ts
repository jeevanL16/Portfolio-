import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let activeCleanup: Array<() => void> = [];
let roleTimer: number | null = null;
let floatTween: gsap.core.Tween | null = null;
let ctx: gsap.Context | null = null;
let pageTriggers: ScrollTrigger[] = [];

const isMotionDisabled = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  document.documentElement.getAttribute('data-motion') === 'paused';

export function cleanupPortfolioMotion(): void {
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

export function initPortfolioMotion(): void {
  cleanupPortfolioMotion();

  const motionDisabled = isMotionDisabled();
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // 1. Rotating roles (hold 3000ms, vertical mask slide 450ms total — no overlap, pauses when motion paused)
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

        // 220ms exit + 230ms enter = 450ms crisp vertical swap through mask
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

      if (!motionDisabled) startRoles();
    }
  }

  // React cleanly when user toggles "Pause motion" / "Resume motion" or system reduced-motion changes
  const onMotionToggle = () => {
    if (isMotionDisabled()) {
      stopRoles();
      floatTween?.pause();
    } else {
      startRoles();
      floatTween?.resume();
    }
  };
  window.addEventListener('jl-motion-change', onMotionToggle);
  activeCleanup.push(() => window.removeEventListener('jl-motion-change', onMotionToggle));

  // If reduced motion or user paused from first paint, keep everything static & readable immediately
  if (motionDisabled) return;

  const returnedScrolled = window.scrollY > 40;

  ctx = gsap.context(() => {
    // 2. Coordinated Hero Entrance (skips if returning to an existing scroll position)
    const hero = document.querySelector<HTMLElement>('[data-hero]');
    if (hero && !returnedScrolled) {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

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

      // 0ms: ambient backdrop + header slides down 12px
      if (ambient) tl.from(ambient, { opacity: 0, duration: 0.55 }, 0);
      if (header) tl.from(header, { y: -12, opacity: 0, duration: 0.45 }, 0);

      // 150ms: availability line and greeting
      if (avail) tl.from(avail, { y: 12, opacity: 0, duration: 0.4 }, 0.15);
      if (eyebrow) tl.from(eyebrow, { y: 12, opacity: 0, duration: 0.4 }, 0.15);

      // 300ms: letters of "Jeevan L" lift through mask, 35ms apart
      if (chars.length) {
        tl.from(
          chars,
          {
            yPercent: 108,
            opacity: 0,
            duration: 0.52,
            stagger: 0.035,
            ease: 'power4.out',
          },
          0.3
        );
      }

      // 300ms: portrait eases in from 22px below, scale 0.97 -> 1, rotate -2deg -> 0
      if (portraitEntrance) {
        tl.from(
          portraitEntrance,
          {
            y: 22,
            scale: 0.97,
            rotation: -2,
            opacity: 0,
            duration: 0.65,
            ease: 'power3.out',
          },
          0.3
        );
      }

      // 600ms: reveal role then introduction
      if (roleBox) tl.from(roleBox, { y: 14, opacity: 0, duration: 0.45 }, 0.6);
      if (intro) tl.from(intro, { y: 14, opacity: 0, duration: 0.5 }, 0.68);

      // 900ms: stagger action links by 65ms (finishes ~1.3s)
      if (actions.length) {
        tl.from(actions, { y: 12, opacity: 0, duration: 0.35, stagger: 0.065 }, 0.9);
      }
      if (scrollCue) {
        tl.from(scrollCue, { y: 8, opacity: 0, duration: 0.35 }, 1.0);
      }
    }

    // Gentle idle breathing float on separate wrapper (pauses cleanly when motion paused)
    const floater = document.querySelector<HTMLElement>('[data-portrait-float]');
    if (floater) {
      floatTween = gsap.to(floater, {
        y: -7,
        duration: 3.6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 1.05,
      });
    }

    // 3. Scroll-triggered section headings
    gsap.utils.toArray<HTMLElement>('[data-reveal-heading]').forEach((el) => {
      const tween = gsap.from(el, {
        y: 24,
        opacity: 0,
        duration: 0.6,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      });
      if (tween.scrollTrigger) pageTriggers.push(tween.scrollTrigger);
    });

    // 4. Project previews rise 32px & scale 0.97 -> 1 at first 15% entering viewport, followed by details (~800ms total)
    gsap.utils.toArray<HTMLElement>('[data-reveal-project]').forEach((card) => {
      const frame = card.querySelector('.frame-col');
      const details = card.querySelectorAll('.details-col > *');
      const tl = gsap.timeline({
        scrollTrigger: { trigger: card, start: 'top 85%', once: true },
      });
      if (frame) {
        tl.from(frame, { y: 32, scale: 0.97, opacity: 0, duration: 0.55, ease: 'power3.out' }, 0);
      } else {
        tl.from(card, { y: 32, scale: 0.97, opacity: 0, duration: 0.55, ease: 'power3.out' }, 0);
      }
      if (details.length) {
        tl.from(
          details,
          { y: 16, opacity: 0, duration: 0.42, stagger: 0.045, ease: 'power3.out' },
          0.18
        );
      }
      if (tl.scrollTrigger) pageTriggers.push(tl.scrollTrigger);
    });

    // 5. Staggered skill item reveals per group
    gsap.utils.toArray<HTMLElement>('[data-skill-group]').forEach((group) => {
      const items = group.querySelectorAll('[data-reveal-skill]');
      const tween = gsap.from(items, {
        y: 16,
        opacity: 0,
        duration: 0.45,
        stagger: 0.045,
        ease: 'power2.out',
        scrollTrigger: { trigger: group, start: 'top 88%', once: true },
      });
      if (tween.scrollTrigger) pageTriggers.push(tween.scrollTrigger);
    });

    // 6. Experience & Education timeline vertical line draw + entry reveal
    gsap.utils.toArray<HTMLElement>('[data-timeline-line]').forEach((line) => {
      const tween = gsap.fromTo(
        line,
        { scaleY: 0, transformOrigin: 'top center' },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: line.parentElement,
            start: 'top 80%',
            end: 'bottom 68%',
            scrub: 0.35,
          },
        }
      );
      if (tween.scrollTrigger) pageTriggers.push(tween.scrollTrigger);
    });

    gsap.utils.toArray<HTMLElement>('[data-timeline-item]').forEach((item) => {
      const tween = gsap.from(item, {
        x: -16,
        opacity: 0,
        duration: 0.52,
        ease: 'power3.out',
        scrollTrigger: { trigger: item, start: 'top 88%', once: true },
      });
      if (tween.scrollTrigger) pageTriggers.push(tween.scrollTrigger);
    });

    // 7. Certifications & Honors stagger
    gsap.utils.toArray<HTMLElement>('[data-reveal-cert]').forEach((card, i) => {
      const tween = gsap.from(card, {
        y: 20,
        opacity: 0,
        duration: 0.45,
        delay: Math.min(i * 0.04, 0.2),
        ease: 'power3.out',
        scrollTrigger: { trigger: card, start: 'top 92%', once: true },
      });
      if (tween.scrollTrigger) pageTriggers.push(tween.scrollTrigger);
    });
  });

  // Recalculate only our scoped triggers after fonts/images settle
  const localCtx = ctx;
  const refreshTriggers = () => {
    if (ctx === localCtx) pageTriggers.forEach((st) => st.refresh());
  };
  document.fonts?.ready.then(refreshTriggers);
  window.addEventListener('load', refreshTriggers, { once: true });
  activeCleanup.push(() => window.removeEventListener('load', refreshTriggers));

  // 8. Desktop-only Portrait Pointer Tilt (within ±5°), rim shift (≤8px), independent bg parallax
  const portraitStage = document.querySelector<HTMLElement>('[data-portrait-stage]');
  if (portraitStage && finePointer) {
    const tiltCard = portraitStage.querySelector<HTMLElement>('[data-portrait-tilt]');
    const sheen = portraitStage.querySelector<HTMLElement>('[data-portrait-sheen]');
    const backPlane = portraitStage.querySelector<HTMLElement>('[data-portrait-back]');
    const bgLayer = portraitStage.querySelector<HTMLElement>('[data-portrait-bg]');

    if (tiltCard) {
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
        // Strictly within ±5 degrees
        rx((0.5 - py) * 10);
        ry((px - 0.5) * 10);
        // Rim shifts by up to ±8px
        bx?.((0.5 - px) * 16);
        by?.((0.5 - py) * 16);
        // Independent background drift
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
    }
  }

  // 9. Restrained 3D tilt on project browser frames & subtle magnetic buttons (desktop fine pointers only)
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
}
