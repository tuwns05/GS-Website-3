/**
 * GS TRADING & ENGINEERING — REUSABLE FULL-PAGE CURTAIN DECK ENGINE
 * Desktop (>=1024px): Bluemarq-style 1-flick curtain stacking overlap (1000ms)
 * Mobile (<1024px) & reduced-motion: natural vertical scroll
 */

(() => {
  'use strict';

  const html = document.documentElement;
  const body = document.body;
  const header = document.getElementById('site-header');
  const scrollOrbBtn = document.getElementById('scroll-orb-btn');
  const sections = Array.from(document.querySelectorAll('.page-section'));

  if (sections.length < 2) return;

  const DESKTOP_BREAKPOINT = 1024;
  const TRANSITION_MS = 1000;
  const prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const isDeckMode = () =>
    window.innerWidth >= DESKTOP_BREAKPOINT && !prefersReducedMotion;

  if (!prefersReducedMotion) {
    html.classList.add('js-motion-ready');
  }

  let activeIndex = 0;
  let isTransitioning = false;
  let transitionTimer = null;
  let revealTimer = null;
  let lastTransitionEnd = 0;
  let pointerNearTop = false;

  const clearDeckClasses = (el) => {
    el.classList.remove(
      'is-active',
      'is-entering',
      'is-underneath',
      'is-prep-down',
      'is-prep-up'
    );
  };

  const resetSectionMotion = (section) => {
    if (!section || prefersReducedMotion) return;
    section.classList.remove('is-motion-in', 'dir-down', 'dir-up');
    section.querySelectorAll('.reveal').forEach((el) => {
      el.classList.remove('is-visible');
    });
  };

  const prepareSectionMotion = (section, direction = 'down') => {
    if (!section || prefersReducedMotion) return;
    section.classList.remove('is-motion-in', 'dir-down', 'dir-up');
    section.classList.add(direction === 'up' ? 'dir-up' : 'dir-down');
    section.querySelectorAll('.reveal').forEach((el) => {
      el.classList.remove('is-visible');
    });
  };

  const triggerSectionAnimations = (section, direction = 'down') => {
    if (!section) return;
    if (
      !section.classList.contains('dir-down') &&
      !section.classList.contains('dir-up')
    ) {
      section.classList.add(direction === 'up' ? 'dir-up' : 'dir-down');
    }
    void section.offsetHeight;
    section.classList.add('is-motion-in');
    section.querySelectorAll('.reveal').forEach((el) => {
      el.classList.add('is-visible');
    });
  };

  const syncActiveSection = (section, indexOverride) => {
    if (!section) return;
    const idx =
      typeof indexOverride === 'number'
        ? indexOverride
        : sections.indexOf(section);
    if (idx !== -1) {
      activeIndex = idx;
    }

    const theme = section.dataset.theme || 'dark';
    const isLight = theme === 'light';
    const isLast = activeIndex === sections.length - 1;

    body.classList.toggle('is-light-section', isLight);
    if (header) {
      header.classList.toggle('is-light-mode', isLight);
      header.classList.toggle(
        'is-scrolled-dark',
        !isLight && (activeIndex > 0 || section.scrollTop > 12)
      );
    }

    if (scrollOrbBtn) {
      scrollOrbBtn.classList.toggle('is-at-bottom', isLast);
      scrollOrbBtn.setAttribute(
        'aria-label',
        isLast ? 'Quay về đầu trang' : 'Cuộn sang phân khu tiếp theo'
      );
    }
  };

  const applyDeckModeState = () => {
    const deckActive = isDeckMode();
    html.classList.toggle('fp-deck-mode', deckActive);
    body.classList.toggle('fp-deck-mode', deckActive);

    if (transitionTimer) {
      window.clearTimeout(transitionTimer);
      transitionTimer = null;
    }
    if (revealTimer) {
      window.clearTimeout(revealTimer);
      revealTimer = null;
    }
    isTransitioning = false;

    if (deckActive) {
      window.scrollTo(0, 0);
      sections.forEach((sec, idx) => {
        clearDeckClasses(sec);
        if (idx === activeIndex) {
          sec.classList.add('is-active');
          sec.scrollTop = 0;
        }
      });
      const currentEl = sections[activeIndex];
      syncActiveSection(currentEl, activeIndex);
      prepareSectionMotion(currentEl, 'down');
      triggerSectionAnimations(currentEl, 'down');
      if (header) header.classList.remove('is-hidden');
    } else {
      sections.forEach((sec) => {
        clearDeckClasses(sec);
        triggerSectionAnimations(sec, 'down');
      });
      if (header) {
        header.classList.remove('is-hidden');
        header.classList.toggle(
          'is-scrolled-dark',
          (window.scrollY || window.pageYOffset || 0) > 24
        );
      }
    }
  };

  const goToSection = (targetIndex, forcedDirection) => {
    if (targetIndex < 0 || targetIndex >= sections.length) return;

    const targetEl = sections[targetIndex];
    if (!targetEl) return;

    if (!isDeckMode()) {
      targetEl.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
      return;
    }

    if (targetIndex === activeIndex || isTransitioning) return;

    const currentEl = sections[activeIndex];
    const direction =
      forcedDirection || (targetIndex > activeIndex ? 'down' : 'up');

    isTransitioning = true;

    sections.forEach((sec) => {
      if (sec !== currentEl && sec !== targetEl) {
        clearDeckClasses(sec);
      }
    });

    if (currentEl) {
      currentEl.classList.remove(
        'is-active',
        'is-entering',
        'is-prep-down',
        'is-prep-up'
      );
      currentEl.classList.add('is-underneath');
    }

    targetEl.scrollTop = 0;
    clearDeckClasses(targetEl);
    prepareSectionMotion(targetEl, direction);
    targetEl.classList.add(direction === 'down' ? 'is-prep-down' : 'is-prep-up');

    void targetEl.offsetHeight;

    targetEl.classList.remove('is-prep-down', 'is-prep-up');
    targetEl.classList.add('is-active', 'is-entering');

    syncActiveSection(targetEl, targetIndex);

    if (header) {
      if (targetIndex === 0 || direction === 'up' || pointerNearTop) {
        header.classList.remove('is-hidden');
      } else if (direction === 'down') {
        header.classList.add('is-hidden');
      }
    }

    if (revealTimer) window.clearTimeout(revealTimer);
    revealTimer = window.setTimeout(() => {
      triggerSectionAnimations(targetEl, direction);
    }, 100);

    if (transitionTimer) window.clearTimeout(transitionTimer);
    transitionTimer = window.setTimeout(() => {
      if (currentEl && currentEl !== targetEl) {
        clearDeckClasses(currentEl);
        resetSectionMotion(currentEl);
      }
      targetEl.classList.remove('is-entering');
      activeIndex = targetIndex;
      isTransitioning = false;
      lastTransitionEnd = performance.now();
    }, TRANSITION_MS + 50);
  };

  /* Wheel handler with trackpad inertia filter + form textarea protection */
  const wheelSamples = [];
  let lastWheelTimestamp = 0;

  const avgTail = (arr, count) => {
    const slice = arr.slice(Math.max(arr.length - count, 0));
    if (!slice.length) return 0;
    return slice.reduce((sum, val) => sum + val, 0) / slice.length;
  };

  window.addEventListener(
    'wheel',
    (event) => {
      if (!isDeckMode()) return;
      if (
        body.classList.contains('menu-open') ||
        body.classList.contains('modal-open')
      ) {
        return;
      }
      if (Math.abs(event.deltaY) < 4) return;

      const ta =
        event.target && typeof event.target.closest === 'function'
          ? event.target.closest('textarea')
          : null;
      if (ta && ta.scrollHeight > ta.clientHeight + 4) {
        const canTaScrollDown =
          ta.scrollTop + ta.clientHeight < ta.scrollHeight - 2;
        const canTaScrollUp = ta.scrollTop > 2;
        if (
          (event.deltaY > 0 && canTaScrollDown) ||
          (event.deltaY < 0 && canTaScrollUp)
        ) {
          return;
        }
      }

      const activeEl = sections[activeIndex];
      if (activeEl) {
        const hasRealOverflow =
          activeEl.scrollHeight - activeEl.clientHeight > 20;
        if (hasRealOverflow) {
          const canScrollDown =
            activeEl.scrollTop + activeEl.clientHeight <
            activeEl.scrollHeight - 6;
          const canScrollUp = activeEl.scrollTop > 6;
          if (
            (event.deltaY > 0 && canScrollDown) ||
            (event.deltaY < 0 && canScrollUp)
          ) {
            return;
          }
        }
      }

      event.preventDefault();

      if (isTransitioning) return;

      const now = performance.now();
      const timeDiff = now - lastWheelTimestamp;
      lastWheelTimestamp = now;

      if (timeDiff > 200) {
        wheelSamples.length = 0;
      }

      const deltaMag = Math.abs(event.deltaY);
      if (wheelSamples.length >= 150) {
        wheelSamples.shift();
      }
      wheelSamples.push(deltaMag);

      const recentAvg = avgTail(wheelSamples, 10);
      const longAvg = avgTail(wheelSamples, 70);
      const isFreshOrAccelerating = recentAvg >= longAvg;

      if (!isFreshOrAccelerating && now - lastTransitionEnd < 750) {
        return;
      }

      if (deltaMag >= 8) {
        const dir = event.deltaY > 0 ? 1 : -1;
        goToSection(activeIndex + dir);
      }
    },
    { passive: false }
  );

  /* Keyboard handler in deck mode */
  window.addEventListener('keydown', (event) => {
    if (!isDeckMode()) return;
    if (
      body.classList.contains('menu-open') ||
      body.classList.contains('modal-open')
    ) {
      return;
    }

    const activeElTag = document.activeElement;
    const tag = activeElTag?.tagName;
    if (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      activeElTag?.isContentEditable
    ) {
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'PageDown') {
      const activeEl = sections[activeIndex];
      if (
        activeEl &&
        activeEl.scrollHeight - activeEl.clientHeight > 20 &&
        activeEl.scrollTop + activeEl.clientHeight < activeEl.scrollHeight - 6
      ) {
        return;
      }
      event.preventDefault();
      goToSection(activeIndex + 1, 'down');
    } else if (event.key === 'ArrowUp' || event.key === 'PageUp') {
      const activeEl = sections[activeIndex];
      if (
        activeEl &&
        activeEl.scrollHeight - activeEl.clientHeight > 20 &&
        activeEl.scrollTop > 6
      ) {
        return;
      }
      event.preventDefault();
      goToSection(activeIndex - 1, 'up');
    } else if (event.key === 'Home') {
      event.preventDefault();
      goToSection(0, 'up');
    } else if (event.key === 'End') {
      event.preventDefault();
      goToSection(sections.length - 1, 'down');
    }
  });

  /* Reveal header when pointer moves near top in deck mode */
  window.addEventListener(
    'mousemove',
    (event) => {
      pointerNearTop = event.clientY < 86;
      if (pointerNearTop && header && isDeckMode()) {
        header.classList.remove('is-hidden');
      }
    },
    { passive: true }
  );

  /* Scroll orb click */
  if (scrollOrbBtn) {
    scrollOrbBtn.addEventListener('click', () => {
      if (isDeckMode()) {
        const isLast = activeIndex === sections.length - 1;
        goToSection(isLast ? 0 : activeIndex + 1, isLast ? 'up' : 'down');
      } else {
        window.scrollTo({
          top: 0,
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
        });
      }
    });
  }

  /* Sync header glass state if an overflowing deck section scrolls internally */
  sections.forEach((sec) => {
    sec.addEventListener(
      'scroll',
      () => {
        if (!isDeckMode() || sec !== sections[activeIndex] || !header) return;
        const isLight = (sec.dataset.theme || 'dark') === 'light';
        header.classList.toggle(
          'is-scrolled-dark',
          !isLight && (activeIndex > 0 || sec.scrollTop > 12)
        );
      },
      { passive: true }
    );
  });

  /* Non-deck scroll listener (mobile <1024px / reduced motion) */
  if (!prefersReducedMotion) {
    const revealEls = Array.from(document.querySelectorAll('.reveal'));
    if (revealEls.length) {
      const revealObserver = new IntersectionObserver(
        (entries, obs) => {
          if (isDeckMode()) return;
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.14, rootMargin: '0px 0px -6% 0px' }
      );
      revealEls.forEach((el) => revealObserver.observe(el));
    }

    const sectionMotionObserver = new IntersectionObserver(
      (entries) => {
        if (isDeckMode()) return;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            triggerSectionAnimations(entry.target, 'down');
          }
        });
      },
      { threshold: 0.02, rootMargin: '60px 0px 60px 0px' }
    );
    sections.forEach((sec) => sectionMotionObserver.observe(sec));
  }

  window.addEventListener(
    'scroll',
    () => {
      if (isDeckMode()) return;
      const y = window.scrollY || window.pageYOffset || 0;
      if (header) {
        header.classList.toggle('is-scrolled-dark', y > 24);
      }
    },
    { passive: true }
  );

  /* Resize breakpoint watcher */
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      const wasDeck = html.classList.contains('fp-deck-mode');
      if (wasDeck !== isDeckMode()) {
        applyDeckModeState();
      }
    }, 150);
  });

  applyDeckModeState();
  window.GSDeck = { goToSection, isDeckMode };
})();
