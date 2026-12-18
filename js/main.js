/**
 * GS TRADING & ENGINEERING — LUXURY INTERACTION & FULL-PAGE CURTAIN ENGINE
 * Desktop (>=1024px): Bluemarq-style 1-flick curtain stacking overlap (950ms)
 * Mobile (<1024px) & Reduced Motion: Smooth natural vertical scrolling
 */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DESKTOP_BREAKPOINT = 1024;
  const TRANSITION_MS = 1000;

  const html = document.documentElement;
  const body = document.body;

  if (!prefersReducedMotion) {
    html.classList.add('js-motion-ready');
  }
  const header = document.getElementById('site-header');
  const menuToggle = document.getElementById('menu-toggle');
  const menuToggleLabel = document.getElementById('menu-toggle-label');
  const overlayMenu = document.getElementById('overlay-menu');
  const scrollOrbBtn = document.getElementById('scroll-orb-btn');
  const sections = Array.from(document.querySelectorAll('.page-section'));
  const overlayNavLinks = Array.from(document.querySelectorAll('.overlay-menu__link'));

  let activeIndex = 0;
  let activeSectionId = sections[0]?.id || 'trang-chu';
  let isIntroLocked = false;
  let isTransitioning = false;
  let transitionTimer = null;
  let revealTimer = null;
  let lastTransitionEnd = 0;
  let lastScrollY = window.scrollY;
  let pointerNearTop = false;

  const isDeckMode = () => window.innerWidth >= DESKTOP_BREAKPOINT && !prefersReducedMotion;

  /* ========================================================================
     0. PAGE-LOAD INTRO PRELOADER (Bluemarq-style Gold Logo Reveal + Zoom)
     ======================================================================== */
  const introMask = document.getElementById('intro-mask');
  if (introMask && !prefersReducedMotion) {
    isIntroLocked = true;
    // Hold briefly for SVG stroke + GS-LOGO.avif illumination, then zoom-blur reveal
    window.setTimeout(() => {
      introMask.classList.add('is-leaving');
      window.setTimeout(() => {
        isIntroLocked = false;
      }, 450);
      window.setTimeout(() => {
        introMask.classList.add('is-done');
      }, 1050);
    }, 1450);
  } else if (introMask) {
    introMask.classList.add('is-done');
  }

  /* ========================================================================
     1. HERO VIDEO GRACEFUL DETECTION & 60FPS CINEMATIC FALLBACK CANVAS
     ======================================================================== */
  const heroVideo = document.getElementById('hero-video');
  const heroFallback = document.getElementById('hero-fallback-stage');
  const heroCanvas = document.getElementById('hero-cinematic-canvas');
  let stopHeroCanvas = () => {};

  if (heroCanvas) {
    const ctx = heroCanvas.getContext('2d', { alpha: false });
    if (ctx) {
      let cw = 0;
      let ch = 0;
      let dpr = 1;
      let rafId = 0;
      let startTs = performance.now();

      const pillars = [
        { x: 0.14, w: 0.022, h: 0.24, speed: 0.7, phase: 0.4 },
        { x: 0.22, w: 0.014, h: 0.31, speed: 0.9, phase: 1.5 },
        { x: 0.31, w: 0.026, h: 0.27, speed: 0.65, phase: 2.4 },
        { x: 0.43, w: 0.018, h: 0.36, speed: 0.85, phase: 0.9 },
        { x: 0.56, w: 0.024, h: 0.33, speed: 0.75, phase: 3.1 },
        { x: 0.68, w: 0.015, h: 0.29, speed: 0.95, phase: 1.9 },
        { x: 0.77, w: 0.025, h: 0.26, speed: 0.68, phase: 2.8 },
        { x: 0.86, w: 0.016, h: 0.22, speed: 0.82, phase: 0.6 },
      ];

      const arcs = [
        { x1: 0.12, y1: 0.62, cx: 0.36, cy: 0.28, x2: 0.58, y2: 0.52, speed: 0.24, offset: 0.1 },
        { x1: 0.26, y1: 0.58, cx: 0.52, cy: 0.22, x2: 0.78, y2: 0.56, speed: 0.19, offset: 0.55 },
        { x1: 0.46, y1: 0.55, cx: 0.68, cy: 0.30, x2: 0.90, y2: 0.63, speed: 0.27, offset: 0.35 },
      ];

      const resizeCanvas = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        cw = heroCanvas.clientWidth || window.innerWidth;
        ch = heroCanvas.clientHeight || window.innerHeight;
        heroCanvas.width = Math.floor(cw * dpr);
        heroCanvas.height = Math.floor(ch * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      const quadPoint = (t, p0, p1, p2) => {
        const inv = 1 - t;
        return inv * inv * p0 + 2 * inv * t * p1 + t * t * p2;
      };

      const renderFrame = (now) => {
        const t = (now - startTs) * 0.001;

        // 1. Deep midnight navy sky backdrop
        const bgGrad = ctx.createLinearGradient(0, 0, 0, ch);
        bgGrad.addColorStop(0, '#060E1D');
        bgGrad.addColorStop(0.55, '#0B162A');
        bgGrad.addColorStop(1, '#081122');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, cw, ch);

        // 2. Subtle warm champagne-gold upper ambient bloom
        const topGlow = ctx.createRadialGradient(cw * 0.5, ch * 0.34, 10, cw * 0.5, ch * 0.34, cw * 0.52);
        topGlow.addColorStop(0, 'rgba(200, 164, 93, 0.14)');
        topGlow.addColorStop(0.45, 'rgba(30, 62, 114, 0.16)');
        topGlow.addColorStop(1, 'rgba(11, 22, 42, 0)');
        ctx.fillStyle = topGlow;
        ctx.fillRect(0, 0, cw, ch);

        // 3. Rising metallic-gold architectural light monoliths behind horizon
        const horizonY = ch * 0.68;
        pillars.forEach((p) => {
          const pulse = 0.72 + 0.28 * Math.sin(t * p.speed + p.phase);
          const px = cw * p.x;
          const pw = Math.max(8, cw * p.w);
          const ph = ch * p.h * (0.9 + 0.1 * Math.sin(t * 0.4 + p.phase));
          const py = horizonY - ph;

          const pGrad = ctx.createLinearGradient(0, py, 0, horizonY);
          pGrad.addColorStop(0, `rgba(234, 210, 159, ${0.34 * pulse})`);
          pGrad.addColorStop(0.4, `rgba(200, 164, 93, ${0.16 * pulse})`);
          pGrad.addColorStop(1, 'rgba(11, 22, 42, 0)');
          ctx.fillStyle = pGrad;
          ctx.fillRect(px, py, pw, ph);

          // Crisp vertical rim edge
          ctx.fillStyle = `rgba(234, 210, 159, ${0.42 * pulse})`;
          ctx.fillRect(px, py, 1.2, ph * 0.85);
        });

        // 4. Curved Earth / planetary network horizon + atmospheric electric-blue & gold rim
        const earthR = Math.max(cw, ch) * 1.18;
        const earthCx = cw * 0.5;
        const earthCy = horizonY + earthR - ch * 0.08;

        ctx.save();
        ctx.beginPath();
        ctx.arc(earthCx, earthCy, earthR, Math.PI * 1.16, Math.PI * 1.84);
        ctx.lineTo(cw, ch);
        ctx.lineTo(0, ch);
        ctx.closePath();

        const globeGrad = ctx.createRadialGradient(earthCx, horizonY - 20, 20, earthCx, earthCy, earthR);
        globeGrad.addColorStop(0, '#162C54');
        globeGrad.addColorStop(0.18, '#0B1830');
        globeGrad.addColorStop(1, '#050B16');
        ctx.fillStyle = globeGrad;
        ctx.fill();

        // Luminous horizon rim stroke
        ctx.beginPath();
        ctx.arc(earthCx, earthCy, earthR, Math.PI * 1.18, Math.PI * 1.82);
        const rimGrad = ctx.createLinearGradient(cw * 0.15, horizonY, cw * 0.85, horizonY);
        rimGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        rimGrad.addColorStop(0.28, 'rgba(56, 189, 248, 0.45)');
        rimGrad.addColorStop(0.5, 'rgba(234, 210, 159, 0.72)');
        rimGrad.addColorStop(0.72, 'rgba(56, 189, 248, 0.45)');
        rimGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.strokeStyle = rimGrad;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        // 5. Glowing telecom connectivity arcs & traveling data pulses
        arcs.forEach((arc) => {
          const x1 = cw * arc.x1;
          const y1 = ch * arc.y1;
          const cx = cw * arc.cx;
          const cy = ch * arc.cy;
          const x2 = cw * arc.x2;
          const y2 = ch * arc.y2;

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.quadraticCurveTo(cx, cy, x2, y2);
          ctx.strokeStyle = 'rgba(200, 164, 93, 0.24)';
          ctx.lineWidth = 1;
          ctx.stroke();

          const progress = (t * arc.speed + arc.offset) % 1;
          const dotX = quadPoint(progress, x1, cx, x2);
          const dotY = quadPoint(progress, y1, cy, y2);

          const pulseGlow = ctx.createRadialGradient(dotX, dotY, 0, dotX, dotY, 12);
          pulseGlow.addColorStop(0, 'rgba(255, 243, 214, 0.95)');
          pulseGlow.addColorStop(0.4, 'rgba(200, 164, 93, 0.45)');
          pulseGlow.addColorStop(1, 'rgba(200, 164, 93, 0)');
          ctx.fillStyle = pulseGlow;
          ctx.beginPath();
          ctx.arc(dotX, dotY, 12, 0, Math.PI * 2);
          ctx.fill();
        });
      };

      const loop = (now) => {
        if (!document.hidden && activeIndex === 0) {
          renderFrame(now);
        }
        rafId = window.requestAnimationFrame(loop);
      };

      resizeCanvas();
      window.addEventListener('resize', resizeCanvas, { passive: true });
      renderFrame(performance.now());

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(loop);
      }

      stopHeroCanvas = () => {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      };
    }
  }

  if (heroVideo && heroFallback) {
    const markVideoReady = () => {
      if (heroVideo.readyState >= 2 && heroVideo.videoWidth > 0) {
        heroVideo.classList.add('is-ready');
        heroFallback.classList.add('is-video-ready');
        stopHeroCanvas();
      }
    };

    heroVideo.addEventListener('loadeddata', markVideoReady);
    heroVideo.addEventListener('canplay', markVideoReady);
    heroVideo.addEventListener('playing', markVideoReady);
    heroVideo.addEventListener('error', () => {
      heroVideo.classList.remove('is-ready');
      heroFallback.classList.remove('is-video-ready');
    });

    if (prefersReducedMotion) {
      heroVideo.pause();
    } else {
      markVideoReady();
      heroVideo.play().catch(() => {});
    }
  }

  /* ========================================================================
     2. HERO ROTATING SLOGANS (Bluemarq 4-second upward slide rotation)
     ======================================================================== */
  const heroSlides = Array.from(document.querySelectorAll('.hero-slide'));
  const heroDots = Array.from(document.querySelectorAll('.hero-dot'));
  let currentSlide = 0;
  let slideTimer = null;

  const goToHeroSlide = (index) => {
    if (!heroSlides.length) return;
    const prevSlide = currentSlide;
    currentSlide = (index + heroSlides.length) % heroSlides.length;

    heroSlides.forEach((slide, idx) => {
      if (idx === prevSlide && idx !== currentSlide) {
        slide.classList.remove('is-active');
        slide.classList.add('is-exiting');
        window.setTimeout(() => slide.classList.remove('is-exiting'), 460);
      } else if (idx === currentSlide) {
        slide.classList.remove('is-exiting');
        slide.classList.add('is-active');
      } else {
        slide.classList.remove('is-active', 'is-exiting');
      }
    });

    heroDots.forEach((dot, idx) => {
      const isCurrent = idx === currentSlide;
      dot.classList.toggle('is-active', isCurrent);
      dot.setAttribute('aria-selected', String(isCurrent));
    });
  };

  const stopSlideRotation = () => {
    if (slideTimer) {
      window.clearInterval(slideTimer);
      slideTimer = null;
    }
  };

  const startSlideRotation = () => {
    if (prefersReducedMotion || heroSlides.length < 2) return;
    stopSlideRotation();
    slideTimer = window.setInterval(() => {
      goToHeroSlide(currentSlide + 1);
    }, 4000);
  };

  heroDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const idx = Number(dot.dataset.slideTarget);
      if (!Number.isNaN(idx)) {
        goToHeroSlide(idx);
        startSlideRotation();
      }
    });
  });

  startSlideRotation();

  /* ========================================================================
     3. GPU SECTION TEXT CHOREOGRAPHY
     ======================================================================== */
  const resetSectionMotion = (sectionEl) => {
    if (!sectionEl || prefersReducedMotion) return;
    sectionEl.classList.remove('is-motion-in', 'dir-down', 'dir-up');
    sectionEl.querySelectorAll('.reveal').forEach((el) => {
      el.classList.remove('is-visible');
    });
  };

  const prepareSectionMotion = (sectionEl, direction = 'down') => {
    if (!sectionEl || prefersReducedMotion) return;
    sectionEl.classList.remove('is-motion-in', 'dir-down', 'dir-up');
    sectionEl.classList.add(direction === 'up' ? 'dir-up' : 'dir-down');
    sectionEl.querySelectorAll('.reveal').forEach((el) => {
      el.classList.remove('is-visible');
    });
  };

  const triggerSectionAnimations = (sectionEl, direction = 'down') => {
    if (!sectionEl) return;
    if (!sectionEl.classList.contains('dir-down') && !sectionEl.classList.contains('dir-up')) {
      sectionEl.classList.add(direction === 'up' ? 'dir-up' : 'dir-down');
    }
    void sectionEl.offsetHeight;
    sectionEl.classList.add('is-motion-in');
    sectionEl.querySelectorAll('.reveal').forEach((el) => {
      el.classList.add('is-visible');
    });
  };

  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  if (prefersReducedMotion) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
    sections.forEach((sec) => sec.classList.add('is-motion-in'));
  } else {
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

  /* ========================================================================
     4. SECTION STATE SYNC (URL HASH, HEADER THEME & SCROLL ORB)
     ======================================================================== */
  const syncActiveSection = (sectionEl) => {
    if (!sectionEl) return;
    const idx = sections.indexOf(sectionEl);
    if (idx !== -1) {
      activeIndex = idx;
    }

    const id = sectionEl.id;
    const theme = sectionEl.dataset.theme || 'dark';
    const isLight = theme === 'light';
    const isLast = sectionEl === sections[sections.length - 1];

    activeSectionId = id;

    body.classList.toggle('is-light-section', isLight);
    header.classList.toggle('is-light-mode', isLight);
    header.classList.toggle('is-scrolled-dark', !isLight && id !== 'trang-chu');

    overlayNavLinks.forEach((link) => {
      link.classList.toggle('is-active', link.dataset.navSection === id);
    });

    if (scrollOrbBtn) {
      scrollOrbBtn.classList.toggle('is-at-bottom', isLast);
      scrollOrbBtn.setAttribute(
        'aria-label',
        isLast ? 'Quay lại đầu trang' : 'Cuộn sang phân khu tiếp theo'
      );
    }

    const desiredHash = `#${id}`;
    if (window.location.hash !== desiredHash) {
      try {
        window.history.replaceState(null, '', desiredHash);
      } catch {
        // Ignore history restrictions under file:// protocol
      }
    }
  };

  /* ========================================================================
     5. FULL-PAGE CURTAIN STACKING CONTROLLER (BLUEMARQ 1-FLICK OVERLAP)
     ======================================================================== */
  const clearDeckClasses = (el) => {
    el.classList.remove('is-active', 'is-entering', 'is-underneath', 'is-prep-down', 'is-prep-up');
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
      syncActiveSection(currentEl);
      prepareSectionMotion(currentEl, 'down');
      triggerSectionAnimations(currentEl, 'down');
      header.classList.remove('is-hidden');
    } else {
      sections.forEach((sec) => {
        clearDeckClasses(sec);
        triggerSectionAnimations(sec, 'down');
      });
      header.classList.remove('is-hidden');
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
    const direction = forcedDirection || (targetIndex > activeIndex ? 'down' : 'up');

    isTransitioning = true;

    // 1. Leaving section stays pinned stationary underneath at y=0 (z-index: 6)
    sections.forEach((sec) => {
      if (sec !== currentEl && sec !== targetEl) {
        clearDeckClasses(sec);
      }
    });

    if (currentEl) {
      currentEl.classList.remove('is-active', 'is-entering', 'is-prep-down', 'is-prep-up');
      currentEl.classList.add('is-underneath');
    }

    // 2. Position incoming section off-screen (below for down, above for up) with 0s transition
    targetEl.scrollTop = 0;
    clearDeckClasses(targetEl);
    prepareSectionMotion(targetEl, direction);
    targetEl.classList.add(direction === 'down' ? 'is-prep-down' : 'is-prep-up');

    // 3. Force layout reflow so browser commits starting ±100% position before gliding
    void targetEl.offsetHeight;

    // 4. Glide incoming curtain OVER stationary leaving section (z-index: 8, 950ms)
    targetEl.classList.remove('is-prep-down', 'is-prep-up');
    targetEl.classList.add('is-active', 'is-entering');

    // 5. Sync header theme, URL hash & scroll orb immediately
    syncActiveSection(targetEl);

    if (heroVideo && !prefersReducedMotion) {
      if (targetIndex === 0) {
        heroVideo.play().catch(() => {});
      } else {
        window.setTimeout(() => {
          if (activeIndex !== 0) heroVideo.pause();
        }, TRANSITION_MS);
      }
    }

    if (targetIndex === 0 || direction === 'up' || pointerNearTop) {
      header.classList.remove('is-hidden');
    } else if (direction === 'down') {
      header.classList.add('is-hidden');
    }

    // 6. Trigger MotionSites masked line pull-up & staggered card wave 100ms into curtain glide (Bluemarq onLeave + 100ms cadence)
    if (revealTimer) window.clearTimeout(revealTimer);
    revealTimer = window.setTimeout(() => {
      triggerSectionAnimations(targetEl, direction);
    }, 100);

    // 7. Settle layers cleanly and reset off-screen leaving section so choreography replays on revisit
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

  /* ========================================================================
     6. WHEEL & KEYBOARD HANDLERS (1 LIGHT FLICK + TRACKPAD INERTIA FILTER)
     ======================================================================== */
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
      if (!isDeckMode() || isIntroLocked) return;
      if (body.classList.contains('menu-open') || body.classList.contains('modal-open')) return;
      if (Math.abs(event.deltaY) < 4) return;

      const activeEl = sections[activeIndex];
      if (activeEl) {
        const hasRealOverflow = activeEl.scrollHeight - activeEl.clientHeight > 20;
        if (hasRealOverflow) {
          const canScrollDown = activeEl.scrollTop + activeEl.clientHeight < activeEl.scrollHeight - 6;
          const canScrollUp = activeEl.scrollTop > 6;
          if ((event.deltaY > 0 && canScrollDown) || (event.deltaY < 0 && canScrollUp)) {
            return; // Allow internal scrolling only when section genuinely overflows by >20px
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

      // Ignore lingering macOS/precision-trackpad inertia immediately following a transition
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

  // Keyboard navigation in deck mode
  window.addEventListener('keydown', (event) => {
    if (!isDeckMode() || isIntroLocked) return;
    if (body.classList.contains('menu-open') || body.classList.contains('modal-open')) return;

    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (event.key === 'ArrowDown' || event.key === 'PageDown') {
      const activeEl = sections[activeIndex];
      if (activeEl && activeEl.scrollHeight - activeEl.clientHeight > 20 && activeEl.scrollTop + activeEl.clientHeight < activeEl.scrollHeight - 6) return;
      event.preventDefault();
      goToSection(activeIndex + 1, 'down');
    } else if (event.key === 'ArrowUp' || event.key === 'PageUp') {
      const activeEl = sections[activeIndex];
      if (activeEl && activeEl.scrollHeight - activeEl.clientHeight > 20 && activeEl.scrollTop > 6) return;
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

  /* ========================================================================
     7. FULL-SCREEN LUXURY MENU OVERLAY
     ======================================================================== */
  const setMenuOpen = (isOpen) => {
    if (!isOpen && overlayMenu.contains(document.activeElement)) {
      menuToggle.focus();
    }
    body.classList.toggle('menu-open', isOpen);
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng');
    overlayMenu.setAttribute('aria-hidden', String(!isOpen));
    menuToggleLabel.textContent = isOpen ? 'ĐÓNG' : 'MENU';

    if (isOpen) {
      header.classList.remove('is-hidden');
    }
  };

  menuToggle.addEventListener('click', () => {
    setMenuOpen(!body.classList.contains('menu-open'));
  });

  /* ========================================================================
     8. UNIFIED NAVIGATION (ANCHOR LINKS & SCROLL ORB)
     ======================================================================== */
  const navigateToId = (targetId) => {
    const idx = sections.findIndex((sec) => sec.id === targetId);
    if (idx !== -1) {
      if (!isDeckMode()) {
        triggerSectionAnimations(sections[idx], 'down');
      }
      goToSection(idx);
      return true;
    }
    return false;
  };

  // Handle all in-page anchor links (Header brand, Overlay menu, Hero CTAs, About CTA, Footer links)
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
      if (anchor.classList.contains('js-open-solution')) return;
      const hash = anchor.getAttribute('href');
      if (!hash || hash === '#' || hash === '#main-content') return;

      const targetId = hash.slice(1);
      const exists = sections.some((sec) => sec.id === targetId);
      if (!exists) return;

      event.preventDefault();
      if (body.classList.contains('menu-open')) {
        setMenuOpen(false);
      }
      navigateToId(targetId);
    });
  });

  if (scrollOrbBtn) {
    scrollOrbBtn.addEventListener('click', () => {
      const isLast = activeIndex === sections.length - 1;
      goToSection(isLast ? 0 : activeIndex + 1, isLast ? 'up' : 'down');
    });
  }

  /* ========================================================================
     9. MOBILE / NON-DECK INTERSECTION OBSERVER & ADAPTIVE HEADER SCROLL
     ======================================================================== */
  const sectionVisibility = new Map();

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      if (isDeckMode()) return;

      entries.forEach((entry) => {
        sectionVisibility.set(entry.target, entry.isIntersecting ? entry.intersectionRatio : 0);
      });

      let bestSection = null;
      let bestRatio = 0;
      sectionVisibility.forEach((ratio, el) => {
        if (ratio > bestRatio) {
          bestRatio = ratio;
          bestSection = el;
        }
      });

      if (bestSection && bestRatio > 0.18) {
        syncActiveSection(bestSection);
      }
    },
    {
      threshold: [0.15, 0.3, 0.5, 0.7],
      rootMargin: '-8% 0px -12% 0px',
    }
  );

  sections.forEach((sec) => sectionObserver.observe(sec));

  let ticking = false;

  const updateHeaderOnScroll = () => {
    if (isDeckMode()) {
      ticking = false;
      return;
    }

    const currentY = window.scrollY;

    if (body.classList.contains('menu-open') || body.classList.contains('modal-open')) {
      header.classList.remove('is-hidden');
      lastScrollY = currentY;
      ticking = false;
      return;
    }

    if (currentY <= 80) {
      header.classList.remove('is-hidden', 'is-scrolled-dark');
    } else if (currentY > lastScrollY + 10 && !pointerNearTop && window.innerWidth >= DESKTOP_BREAKPOINT) {
      header.classList.add('is-hidden');
    } else if (currentY < lastScrollY - 6 || pointerNearTop) {
      header.classList.remove('is-hidden');
    }

    lastScrollY = currentY;
    ticking = false;
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        window.requestAnimationFrame(updateHeaderOnScroll);
        ticking = true;
      }
    },
    { passive: true }
  );

  window.addEventListener(
    'mousemove',
    (e) => {
      pointerNearTop = e.clientY <= 92;
      if (pointerNearTop) {
        header.classList.remove('is-hidden');
      }
    },
    { passive: true }
  );

  /* ========================================================================
     10. SOLUTION DETAIL MODAL (Interactive Details for Business Areas 01–04)
     ======================================================================== */
  const SOLUTIONS_DATA = {
    '01': {
      code: 'Lĩnh vực 01 · Truyền thông cơ sở',
      title: 'Hệ thống truyền thanh số',
      desc: 'Cung cấp, tư vấn và triển khai hệ thống truyền thanh ứng dụng công nghệ số, hỗ trợ quản lý, điều khiển và phát nội dung thông tin đến người dân.',
      scope: [
        'Khảo sát nhu cầu địa bàn và đề xuất phương án kỹ thuật phù hợp',
        'Thiết kế cấu hình thiết bị và hạ tầng truyền thanh ứng dụng công nghệ số',
        'Cung cấp thiết bị, thi công lắp đặt và tích hợp hoàn chỉnh vào vận hành',
        'Bảo trì, nâng cấp định kỳ và hỗ trợ kỹ thuật trong quá trình khai thác'
      ]
    },
    '02': {
      code: 'Lĩnh vực 02 · Hiển thị điện tử',
      title: 'Bảng thông tin điện tử',
      desc: 'Cung cấp và lắp đặt bảng thông tin điện tử phục vụ truyền tải thông báo, thông tin tuyên truyền và nội dung quản lý tại cơ quan, đơn vị.',
      scope: [
        'Khảo sát vị trí lắp đặt và tư vấn cấu hình bảng hiển thị phù hợp thực tế',
        'Cung cấp thiết bị hiển thị đồng bộ, rõ nét và ổn định khi vận hành',
        'Thi công, lắp đặt an toàn và hướng dẫn cán bộ quản trị nội dung trực quan',
        'Bảo dưỡng, sửa chữa và xử lý sự cố kỹ thuật kịp thời'
      ]
    },
    '03': {
      code: 'Lĩnh vực 03 · Quản trị tập trung',
      title: 'Hệ thống Thông tin nguồn',
      desc: 'Giải pháp quản lý, biên tập và phân phối nội dung tập trung, kết nối trực tiếp với hệ thống truyền thanh cơ sở và các nền tảng thông tin liên quan.',
      scope: [
        'Tư vấn mô hình kết nối tập trung giữa Thông tin nguồn và truyền thanh cơ sở',
        'Thiết kế kiến trúc hạ tầng và cấu hình đồng bộ với các nền tảng liên quan',
        'Triển khai, tích hợp và đưa hệ thống biên tập – phân phối vào vận hành',
        'Hướng dẫn sử dụng chi tiết và hỗ trợ kỹ thuật dài hạn cho đơn vị'
      ]
    },
    '04': {
      code: 'Lĩnh vực 04 · Hạ tầng số & Mạng',
      title: 'Giải pháp viễn thông và CNTT',
      desc: 'Tư vấn, thiết kế, cung cấp và triển khai hạ tầng viễn thông, công nghệ thông tin, hệ thống mạng và các giải pháp kỹ thuật theo yêu cầu.',
      scope: [
        'Khảo sát hiện trạng và thiết kế hạ tầng viễn thông – CNTT phù hợp quy mô',
        'Phân phối, cung cấp thiết bị viễn thông, CNTT và thiết bị kỹ thuật đồng bộ',
        'Thi công, lắp đặt, tích hợp hệ thống mạng và nghiệm thu vận hành thực tế',
        'Kiểm tra, bảo trì, nâng cấp mở rộng và hỗ trợ xử lý sự cố nhanh chóng'
      ]
    }
  };

  const modal = document.getElementById('solution-modal');
  const modalCode = document.getElementById('modal-code');
  const modalTitle = document.getElementById('modal-title');
  const modalDesc = document.getElementById('modal-desc');
  const modalScopeList = document.getElementById('modal-scope-list');

  const openSolutionModal = (solutionId) => {
    const data = SOLUTIONS_DATA[solutionId];
    if (!data || !modal) return;

    modalCode.textContent = data.code;
    modalTitle.textContent = data.title;
    modalDesc.textContent = data.desc;
    modalScopeList.innerHTML = data.scope.map((item) => `<li>${item}</li>`).join('');

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    body.classList.add('modal-open');
  };

  const closeSolutionModal = () => {
    if (!modal || !modal.classList.contains('is-open')) return;
    if (modal.contains(document.activeElement) && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    body.classList.remove('modal-open');
  };

  document.querySelectorAll('.js-open-solution').forEach((trigger) => {
    trigger.addEventListener('click', (event) => {
      event.preventDefault();
      openSolutionModal(trigger.dataset.solutionId);
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach((closer) => {
    closer.addEventListener('click', closeSolutionModal);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (modal?.classList.contains('is-open')) {
        closeSolutionModal();
      } else if (body.classList.contains('menu-open')) {
        setMenuOpen(false);
      }
    }
  });

  /* ========================================================================
     12. INITIALIZATION & RESPONSIVE RESIZE SYNC
     ======================================================================== */
  const initialHash = window.location.hash.replace('#', '');
  if (initialHash) {
    const hashIdx = sections.findIndex((sec) => sec.id === initialHash);
    if (hashIdx !== -1) {
      activeIndex = hashIdx;
      activeSectionId = initialHash;
    }
  }

  applyDeckModeState();

  if (!isDeckMode() && initialHash && sections[activeIndex]) {
    sections[activeIndex].scrollIntoView({ behavior: 'auto', block: 'start' });
  }

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    if (resizeTimer) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      const wasDeck = html.classList.contains('fp-deck-mode');
      if (wasDeck !== isDeckMode()) {
        applyDeckModeState();
      }
    }, 150);
  });
})();
