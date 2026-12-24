(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  /* Header, scroll progress, and nav --------------------------------------- */
  const header = document.getElementById('siteHeader');
  const progressBar = document.getElementById('scrollProgress');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const navSections = ['work', 'skills', 'about', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  /* Scroll-driven loop scene ----------------------------------------------- */
  const track = document.getElementById('loopTrack');
  const stage = document.getElementById('loopStage');
  const loopSteps = Array.from(document.querySelectorAll('.loop-step'));
  const railSteps = Array.from(document.querySelectorAll('.rail-step'));
  const sceneSteps = Array.from(document.querySelectorAll('[data-scene-label]'));
  const stepNames = ['PERCEIVE', 'PLAN', 'ACT', 'SHARE'];
  const scene = document.getElementById('loopScene');
  const sceneMode = document.getElementById('sceneMode');
  const robot = document.getElementById('loopRobot');
  const scanner = document.getElementById('robotScanner');
  const cameraCone = document.getElementById('cameraCone');
  const robotPath = document.getElementById('robotPath');
  const pathProgress = document.getElementById('pathProgress');
  const waypoints = Array.from(document.querySelectorAll('.waypoint'));
  const tags = Array.from(document.querySelectorAll('.tag'));
  const targetBracket = document.querySelector('.target-bracket');

  let pathLength = 0;
  let startPoint = null;
  let startHeading = 0;
  let tagAngles = [];
  let targetAngle = -45;
  let lastActive = -1;

  function setupScene() {
    if (!robotPath) return;
    pathLength = robotPath.getTotalLength();
    if (!pathLength) return;

    startPoint = robotPath.getPointAtLength(0);
    const nextPoint = robotPath.getPointAtLength(Math.min(2, pathLength));
    startHeading = Math.atan2(nextPoint.y - startPoint.y, nextPoint.x - startPoint.x) * 180 / Math.PI;

    if (pathProgress) {
      pathProgress.style.strokeDasharray = String(pathLength);
      pathProgress.style.strokeDashoffset = String(pathLength);
    }

    waypoints.forEach((waypoint) => {
      const at = parseFloat(waypoint.dataset.at || '0.5');
      const point = robotPath.getPointAtLength(pathLength * at);
      waypoint.setAttribute('transform', `translate(${point.x.toFixed(2)} ${point.y.toFixed(2)})`);
    });

    tagAngles = tags.map((tag) => {
      const x = parseFloat(tag.dataset.x || '0');
      const y = parseFloat(tag.dataset.y || '0');
      let angle = Math.atan2(y - startPoint.y, x - startPoint.x) * 180 / Math.PI - startHeading;
      angle = ((angle + 540) % 360) - 180;
      return angle;
    });

    const targetIndex = tags.findIndex((tag) => tag.id === 'tagTarget');
    targetAngle = targetIndex >= 0 ? tagAngles[targetIndex] : -45;

    if (!reduceMotion.matches && robot) {
      robot.setAttribute('transform', `translate(${startPoint.x.toFixed(2)} ${startPoint.y.toFixed(2)}) rotate(${startHeading.toFixed(2)})`);
    }
  }

  function setActiveStep(active) {
    loopSteps.forEach((step, index) => {
      step.classList.toggle('is-active', index === active);
      step.classList.toggle('is-past', index < active);
    });
    railSteps.forEach((dot, index) => {
      dot.classList.toggle('is-active', index === active);
      dot.classList.toggle('is-done', index < active);
    });
    sceneSteps.forEach((item, index) => {
      item.classList.toggle('is-active', index === active);
      item.classList.toggle('is-done', index < active);
    });
    if (scene) scene.dataset.phase = String(active);
    if (sceneMode) sceneMode.textContent = stepNames[active];
  }

  function updateLoop() {
    if (!track || !stage || !robotPath || !pathLength) return;
    if (reduceMotion.matches) return;

    const distance = track.offsetHeight - stage.offsetHeight;
    if (distance <= 0) return;

    const progress = clamp(-track.getBoundingClientRect().top / distance);
    const scaled = progress * 4;
    const active = Math.min(3, Math.floor(scaled));

    if (active !== lastActive) {
      lastActive = active;
      setActiveStep(active);
    }

    /* PLAN: draw the path and pop the waypoints. */
    const draw = easeInOut(clamp((progress - 0.25) / 0.25));
    if (pathProgress) pathProgress.style.strokeDashoffset = String(pathLength * (1 - draw));
    waypoints.forEach((waypoint) => {
      const at = parseFloat(waypoint.dataset.at || '0.5');
      waypoint.classList.toggle('is-reached', draw >= at);
    });

    /* ACT: drive the robot along the drawn path. */
    const travel = easeInOut(clamp((progress - 0.5) / 0.3));
    const distanceAlong = travel * pathLength;
    const point = robotPath.getPointAtLength(distanceAlong);
    const ahead = robotPath.getPointAtLength(Math.min(pathLength, distanceAlong + 2));
    const behind = robotPath.getPointAtLength(Math.max(0, distanceAlong - 2));
    const heading = Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180 / Math.PI;
    if (robot) {
      robot.setAttribute('transform', `translate(${point.x.toFixed(2)} ${point.y.toFixed(2)}) rotate(${heading.toFixed(2)})`);
    }

    /* PERCEIVE: sweep the camera, then settle on the target tag. */
    let scanAngle;
    if (progress < 0.25) {
      scanAngle = -75 + 80 * easeInOut(clamp(progress / 0.25));
    } else {
      scanAngle = 5 + (targetAngle - 5) * easeInOut(clamp((progress - 0.25) / 0.14));
    }
    if (scanner) scanner.setAttribute('transform', `rotate(${scanAngle.toFixed(2)})`);

    let coneOpacity;
    if (progress < 0.25) coneOpacity = 0.85;
    else if (progress < 0.72) coneOpacity = 0.85 - 0.35 * clamp((progress - 0.25) / 0.47);
    else coneOpacity = 0.5 - 0.38 * clamp((progress - 0.72) / 0.16);
    if (cameraCone) cameraCone.style.opacity = coneOpacity.toFixed(2);

    tags.forEach((tag, index) => {
      const seen = progress < 0.25 && Math.abs(scanAngle - tagAngles[index]) < 7.5;
      tag.classList.toggle('is-seen', seen);
    });
    if (targetBracket) targetBracket.classList.toggle('is-locked', progress >= 0.24);
    if (scene) scene.classList.toggle('is-driving', travel > 0.005 && travel < 0.995);
  }

  /* Scroll handler: header state, progress bar, active nav, loop state. */
  let scrollTicking = false;
  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;

    requestAnimationFrame(() => {
      scrollTicking = false;
      const y = window.scrollY || window.pageYOffset || 0;

      if (header) header.classList.toggle('is-scrolled', y > 24);

      const doc = document.documentElement;
      const maxScroll = doc.scrollHeight - window.innerHeight;
      if (progressBar) progressBar.style.transform = `scaleX(${maxScroll > 0 ? clamp(y / maxScroll) : 0})`;

      let activeId = '';
      const marker = window.innerHeight * 0.42;
      navSections.forEach((section) => {
        if (section.getBoundingClientRect().top <= marker) activeId = section.id;
      });
      navLinks.forEach((link) => link.classList.toggle('is-active', link.dataset.nav === activeId));

      updateLoop();
    });
  }

  /* Reveal on scroll -------------------------------------------------------- */
  function initReveal() {
    const revealEls = Array.from(document.querySelectorAll('.reveal'));
    if (!('IntersectionObserver' in window) || reduceMotion.matches) {
      revealEls.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    revealEls.forEach((el) => observer.observe(el));
  }

  /* Project filters --------------------------------------------------------- */
  function initFilters() {
    const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
    const grid = document.getElementById('projectsGrid');
    const filterStatus = document.getElementById('filterStatus');
    if (!filterButtons.length || !grid) return;
    const cards = Array.from(grid.querySelectorAll('.project-card'));

    filterButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const filter = button.dataset.filter || 'all';
        filterButtons.forEach((btn) => {
          const isActive = btn === button;
          btn.classList.toggle('is-active', isActive);
          btn.setAttribute('aria-pressed', String(isActive));
        });

        let visibleCount = 0;
        cards.forEach((card) => {
          const show = filter === 'all' || card.dataset.category === filter;
          card.classList.toggle('is-hidden', !show);
          if (show) {
            card.classList.add('is-visible');
            visibleCount += 1;
          }
        });

        grid.classList.toggle('is-filtered', filter !== 'all');
        grid.dataset.visibleCount = String(visibleCount);
        if (filterStatus) {
          filterStatus.textContent = `Showing ${visibleCount} project${visibleCount === 1 ? '' : 's'}.`;
        }
        onScroll();
      });
    });
  }

  /* Hero pointer parallax --------------------------------------------------- */
  function initHeroParallax() {
    const hero = document.getElementById('top');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!hero || !finePointer.matches) return;

    let frame = 0;
    let targetX = 0;
    let targetY = 0;

    hero.addEventListener('pointermove', (event) => {
      if (reduceMotion.matches) return;
      const rect = hero.getBoundingClientRect();
      targetX = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      targetY = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        hero.style.setProperty('--px', targetX.toFixed(3));
        hero.style.setProperty('--py', targetY.toFixed(3));
      });
    });

    hero.addEventListener('pointerleave', () => {
      hero.style.setProperty('--px', '0');
      hero.style.setProperty('--py', '0');
    });
  }

  /* Project card spotlight -------------------------------------------------- */
  function initCardSpotlight() {
    const cards = Array.from(document.querySelectorAll('.project-card'));
    cards.forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        if (reduceMotion.matches || event.pointerType === 'touch') return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--spot-x', `${(event.clientX - rect.left).toFixed(0)}px`);
        card.style.setProperty('--spot-y', `${(event.clientY - rect.top).toFixed(0)}px`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.removeProperty('--spot-x');
        card.style.removeProperty('--spot-y');
      });
    });
  }

  /* Init and global listeners ----------------------------------------------- */
  function handleMotionChange() {
    lastActive = -1;
    setupScene();
    if (!reduceMotion.matches) setActiveStep(0);
    onScroll();
  }

  function init() {
    initReveal();
    initFilters();
    initHeroParallax();
    initCardSpotlight();

    setupScene();
    onScroll();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => {
      setupScene();
      onScroll();
    }, { passive: true });
    window.addEventListener('load', onScroll, { once: true });

    if (typeof reduceMotion.addEventListener === 'function') {
      reduceMotion.addEventListener('change', handleMotionChange);
    } else if (typeof reduceMotion.addListener === 'function') {
      reduceMotion.addListener(handleMotionChange);
    }
  }

  init();
})();
