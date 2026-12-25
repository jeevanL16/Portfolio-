import { useEffect, useState } from 'react';

const getIsDark = () =>
  typeof document !== 'undefined'
    ? document.documentElement.getAttribute('data-theme') !== 'light'
    : true;

const getIsMotionPaused = () =>
  typeof document !== 'undefined'
    ? document.documentElement.getAttribute('data-motion') === 'paused'
    : false;

export default function GlowCursorController() {
  const [EffectComp, setEffectComp] = useState(null);
  const [eligible, setEligible] = useState(false);
  const [failed, setFailed] = useState(false);
  const [dark, setDark] = useState(true);

  useEffect(() => {
    const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    const syncEligibility = () => {
      const ok = fineHover.matches && !reduced.matches && !getIsMotionPaused() && !failed;
      setEligible(ok);
      setDark(getIsDark());
    };

    syncEligibility();

    fineHover.addEventListener('change', syncEligibility);
    reduced.addEventListener('change', syncEligibility);
    window.addEventListener('jl-motion-change', syncEligibility);

    const observer = new MutationObserver(() => {
      setDark(getIsDark());
      syncEligibility();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-motion'],
    });

    return () => {
      fineHover.removeEventListener('change', syncEligibility);
      reduced.removeEventListener('change', syncEligibility);
      window.removeEventListener('jl-motion-change', syncEligibility);
      observer.disconnect();
    };
  }, [failed]);

  useEffect(() => {
    if (!eligible || EffectComp || failed) return undefined;
    let active = true;

    const loadEffect = () => {
      import('./GlowCursor.jsx')
        .then((mod) => {
          if (active) setEffectComp(() => mod.default);
        })
        .catch(() => {
          if (active) setFailed(true);
        });
    };

    // Load cursor WebGL2 shaders only after any active intro finishes AND on first mouse/pen pointer move
    const onFirstPointer = (e) => {
      if (e.pointerType === 'touch') return;
      if (document.documentElement.getAttribute('data-intro') === 'active') return;
      window.removeEventListener('pointermove', onFirstPointer);
      loadEffect();
    };
    const armPointer = () => {
      window.addEventListener('pointermove', onFirstPointer, { passive: true });
    };
    if (document.documentElement.getAttribute('data-intro') === 'active') {
      window.addEventListener('jl-intro-complete', armPointer, { once: true });
    } else {
      armPointer();
    }
    return () => {
      active = false;
      window.removeEventListener('jl-intro-complete', armPointer);
      window.removeEventListener('pointermove', onFirstPointer);
    };
  }, [eligible, EffectComp, failed]);

  if (!eligible || !EffectComp || failed) {
    return null;
  }

  return (
    <div className="glow-cursor-overlay" aria-hidden="true">
      <EffectComp
        color={dark ? '#5f8bff' : '#345bd2'}
        secondaryColor={dark ? '#9275ff' : '#6956ba'}
        intensity={dark ? 1.3 : 0.75}
        trailWidth={3}
        linger={1.4}
        glow={dark ? 1.2 : 0.7}
        hotspot={0.8}
        followSpeed={0.6}
        grain={0}
        clickBurst={true}
        quality="medium"
        maxDevicePixelRatio={1.5}
        theme={dark ? 'dark' : 'light'}
        onUnavailable={() => setFailed(true)}
      />
    </div>
  );
}
