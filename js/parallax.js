/**
 * GS Trading & Engineering — Desktop Horizontal Mouse-Parallax Controller
 * Pure Vanilla JS (no external libraries):
 * - Active only on hover-capable pointers (>= 1200px) & when reduced-motion is off
 * - Updates `--afterX` (-25px to +25px) on `.parallax-parent` throttled via rAF
 */

(() => {
  'use strict';

  const parents = Array.from(document.querySelectorAll('.parallax-parent'));
  if (!parents.length) return;

  const DESKTOP_PARALLAX_MIN = 1200;
  const hoverMql =
    window.matchMedia && window.matchMedia('(hover: hover)');
  const reducedMotionMql =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  const isEnabled = () =>
    Boolean(hoverMql ? hoverMql.matches : true) &&
    !Boolean(reducedMotionMql && reducedMotionMql.matches) &&
    window.innerWidth >= DESKTOP_PARALLAX_MIN;

  const resetAll = () => {
    parents.forEach((parent) => {
      parent.style.setProperty('--afterX', '0px');
    });
  };

  parents.forEach((parent) => {
    let rafId = null;
    let pendingX = 0;

    const commit = () => {
      rafId = null;
      parent.style.setProperty('--afterX', `${pendingX.toFixed(2)}px`);
    };

    const scheduleUpdate = (nextX) => {
      pendingX = nextX;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(commit);
      }
    };

    parent.addEventListener(
      'mousemove',
      (e) => {
        if (!isEnabled()) return;
        const rect = parent.getBoundingClientRect();
        if (!rect.width) return;

        const xPercent = (e.clientX - rect.left) / rect.width - 0.5;
        const moveX = Math.max(-25, Math.min(25, xPercent * 50));
        scheduleUpdate(moveX);
      },
      { passive: true }
    );

    parent.addEventListener(
      'mouseleave',
      () => {
        scheduleUpdate(0);
      },
      { passive: true }
    );
  });

  window.addEventListener(
    'resize',
    () => {
      if (!isEnabled()) {
        resetAll();
      }
    },
    { passive: true }
  );

  if (reducedMotionMql && typeof reducedMotionMql.addEventListener === 'function') {
    reducedMotionMql.addEventListener('change', () => {
      if (reducedMotionMql.matches) {
        resetAll();
      }
    });
  }
})();
