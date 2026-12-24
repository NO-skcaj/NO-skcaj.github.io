(() => {
  'use strict';

  const root = document.documentElement;
  root.classList.remove('no-js');
  root.classList.add('js');

  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const pad = (value) => String(value).padStart(2, '0');

  const progressBar = document.getElementById('scrollProgress');
  const navLinks = Array.from(document.querySelectorAll('.site-nav a[data-nav]'));
  const navSections = ['skills', 'about', 'projects']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const list = document.getElementById('projectList');
  const projects = list ? Array.from(list.querySelectorAll('.project')) : [];
  const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
  const filterStatus = document.getElementById('filterStatus');

  const indexLinks = Array.from(document.querySelectorAll('.index-list a'));
  const indexItems = indexLinks.map((link) => link.closest('li')).filter(Boolean);
  const indexCount = document.getElementById('indexCount');
  const indexProgressBar = document.getElementById('indexProgressBar');
  const indexProgressText = document.getElementById('indexProgressText');

  const filterLabels = {
    all: 'projects',
    robotics: 'robotics projects',
    tools: 'tools and app projects',
    hardware: 'hardware and library projects',
  };

  let visibleProjects = projects.slice();
  let activeProjectId = '';

  function setActiveProject(id) {
    activeProjectId = id;

    indexLinks.forEach((link) => {
      const isActive = link.dataset.index === id;
      link.classList.toggle('is-active', isActive);
      if (isActive) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });

    if (!indexProgressText || !visibleProjects.length) return;
    const current = visibleProjects.find((project) => project.id === id) || visibleProjects[0];
    const position = visibleProjects.indexOf(current);
    indexProgressText.textContent = `${pad(position + 1)} / ${pad(visibleProjects.length)}`;
  }

  function updateProjectState() {
    if (!list || !visibleProjects.length) return;

    const readingLine = Math.min(window.innerHeight * 0.4, 380);
    const atBottom = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
    let current = visibleProjects[0];

    if (atBottom) {
      current = visibleProjects[visibleProjects.length - 1];
    } else {
      for (const project of visibleProjects) {
        if (project.getBoundingClientRect().top <= readingLine) current = project;
        else break;
      }
    }

    if (current.id !== activeProjectId) setActiveProject(current.id);

    if (indexProgressBar) {
      const rect = list.getBoundingClientRect();
      const progress = clamp((readingLine - rect.top) / Math.max(rect.height, 1));
      indexProgressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }
  }

  function updateScrollState() {
    const y = window.scrollY || window.pageYOffset || 0;
    const maxScroll = root.scrollHeight - window.innerHeight;

    if (progressBar) {
      const pageProgress = maxScroll > 0 ? clamp(y / maxScroll) : 0;
      progressBar.style.transform = `scaleX(${pageProgress.toFixed(4)})`;
    }

    let activeSection = '';
    const navMarker = Math.min(window.innerHeight * 0.4, 380);
    navSections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= navMarker && rect.bottom > navMarker) activeSection = section.id;
    });
    if (maxScroll > 0 && y >= maxScroll - 2) {
      activeSection = navSections[navSections.length - 1].id;
    }
    navLinks.forEach((link) => {
      const isActive = link.dataset.nav === activeSection;
      link.classList.toggle('is-active', isActive);
      if (isActive) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });

    updateProjectState();
  }

  let scrollTicking = false;
  function requestScrollUpdate() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      scrollTicking = false;
      updateScrollState();
    });
  }

  function applyFilter(filter) {
    const normalized = filter || 'all';

    filterButtons.forEach((button) => {
      const isActive = button.dataset.filter === normalized;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });

    visibleProjects = projects.filter((project) => (
      normalized === 'all' || project.dataset.category === normalized
    ));
    const visibleIds = new Set(visibleProjects.map((project) => project.id));
    const firstVisible = visibleProjects[0];

    projects.forEach((project) => {
      const show = visibleIds.has(project.id);
      project.hidden = !show;
      project.classList.toggle('is-first', show && project === firstVisible);
    });

    indexItems.forEach((item) => {
      const link = item.querySelector('a');
      const id = link ? link.dataset.index : '';
      item.hidden = !visibleIds.has(id);
    });

    if (indexCount) {
      indexCount.textContent = visibleProjects.length === projects.length
        ? `${projects.length} projects`
        : `${visibleProjects.length} of ${projects.length}`;
    }

    if (filterStatus) {
      const label = filterLabels[normalized] || 'projects';
      filterStatus.textContent = `Showing ${visibleProjects.length} ${label}.`;
    }

    if (!visibleIds.has(activeProjectId) && visibleProjects.length) {
      activeProjectId = '';
      setActiveProject(visibleProjects[0].id);
    } else if (visibleProjects.length) {
      setActiveProject(activeProjectId);
    }

    requestScrollUpdate();
  }

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => applyFilter(button.dataset.filter));
  });

  if (projects.length) applyFilter('all');

  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate, { passive: true });
  window.addEventListener('load', requestScrollUpdate, { once: true });
  window.addEventListener('hashchange', requestScrollUpdate);

  updateScrollState();
})();
