/**
 * Freelance Web Vault — main.js
 *
 * Responsibilities:
 *  1. Mobile navigation toggle (hamburger menu)
 *  2. Navbar scroll behavior (shrink on scroll)
 *  3. Project card filter system
 *  4. Intersection Observer for card entrance animations
 *  5. Dynamic copyright year
 *  6. Smooth active section tracking for nav links
 *
 * Philosophy: Vanilla JS only. DOM queries are cached. Event
 * listeners are delegated where possible to avoid memory leaks.
 * All interactions are keyboard and screen-reader friendly.
 */

'use strict';

/* ============================================================
   UTILITY HELPERS
   ============================================================ */

/**
 * Safe querySelector — throws a descriptive error in dev.
 * @param {string} selector
 * @param {Document|Element} [context=document]
 * @returns {Element}
 */
function qs(selector, context = document) {
  const el = context.querySelector(selector);
  if (!el) {
    console.warn(`[WebVault] Element not found: "${selector}"`);
  }
  return el;
}

/**
 * Safe querySelectorAll — always returns an Array (never NodeList).
 * @param {string} selector
 * @param {Document|Element} [context=document]
 * @returns {Element[]}
 */
function qsAll(selector, context = document) {
  return Array.from(context.querySelectorAll(selector));
}


/* ============================================================
   1. MOBILE NAVIGATION TOGGLE
   ============================================================ */
function initMobileNav() {
  const toggle    = qs('.nav-toggle');
  const navLinks  = qs('#nav-links');
  const navBar    = qs('.nav-bar');

  if (!toggle || !navLinks) return;

  /**
   * Open/close the nav. Manages:
   * - aria-expanded on toggle button
   * - .nav-open class on nav list (CSS handles visual)
   * - body scroll lock while menu is open
   * - Focus management: traps focus inside open menu
   */
  function setNavState(isOpen) {
    toggle.setAttribute('aria-expanded', String(isOpen));
    navLinks.classList.toggle('nav-open', isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : '';
  }

  function closeNav() {
    setNavState(false);
    toggle.focus(); // Return focus to trigger on close
  }

  toggle.addEventListener('click', () => {
    const isOpen = toggle.getAttribute('aria-expanded') === 'true';
    setNavState(!isOpen);
  });

  // Close when any nav link is clicked (SPA behavior)
  navLinks.addEventListener('click', (e) => {
    if (e.target.matches('.nav-link')) {
      closeNav();
    }
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      closeNav();
    }
  });

  // Close when clicking outside the nav area
  document.addEventListener('click', (e) => {
    const isOpen = toggle.getAttribute('aria-expanded') === 'true';
    if (isOpen && !navBar.contains(e.target)) {
      closeNav();
    }
  });
}


/* ============================================================
   2. NAVBAR SCROLL BEHAVIOR
   ============================================================ */
function initNavScroll() {
  const navBar = qs('.nav-bar');
  if (!navBar) return;

  // Use IntersectionObserver to detect when page is scrolled
  // More performant than scroll event listener
  const sentinel = document.createElement('div');
  sentinel.style.cssText = 'position:absolute;top:80px;left:0;width:1px;height:1px;pointer-events:none;';
  document.body.insertAdjacentElement('afterbegin', sentinel);

  const observer = new IntersectionObserver(
    ([entry]) => {
      // When sentinel is NOT intersecting, we've scrolled past 80px
      navBar.classList.toggle('scrolled', !entry.isIntersecting);
    },
    { threshold: 0 }
  );

  observer.observe(sentinel);
}


/* ============================================================
   3. PROJECT CARD FILTER SYSTEM
   ============================================================ */
function initFilters() {
  const filterBar  = qs('.filter-bar');
  const filterBtns = qsAll('.filter-btn');
  const cards      = qsAll('.project-card');

  if (!filterBar || filterBtns.length === 0) return;

  /**
   * Filter cards by tag. Cards have `data-tags` containing
   * space-separated tech names matching filter button data-filter values.
   * @param {string} filter — e.g. "css", "javascript", "all"
   */
  function applyFilter(filter) {
    cards.forEach((card) => {
      if (filter === 'all') {
        card.classList.remove('hidden');
      } else {
        const tags = card.dataset.tags || '';
        const matches = tags.split(' ').includes(filter);
        card.classList.toggle('hidden', !matches);
      }
    });
  }

  /**
   * Update button active states and ARIA pressed attributes.
   * @param {HTMLButtonElement} activeBtn
   */
  function updateButtonStates(activeBtn) {
    filterBtns.forEach((btn) => {
      const isActive = btn === activeBtn;
      btn.classList.toggle('filter-btn--active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
  }

  // Delegate click on the filter bar container (avoids N listeners)
  filterBar.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;

    const filter = btn.dataset.filter;
    updateButtonStates(btn);
    applyFilter(filter);
  });

  // Keyboard: allow arrow keys to move between filter buttons
  filterBar.addEventListener('keydown', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;

    let newIndex;
    const currentIndex = filterBtns.indexOf(btn);

    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      newIndex = (currentIndex + 1) % filterBtns.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      newIndex = (currentIndex - 1 + filterBtns.length) % filterBtns.length;
    } else {
      return;
    }

    filterBtns[newIndex].focus();
    filterBtns[newIndex].click();
  });
}


/* ============================================================
   4. CARD ENTRANCE ANIMATIONS (Intersection Observer)
   ============================================================ */
function initCardAnimations() {
  const cards = qsAll('.project-card');
  if (cards.length === 0) return;

  // Skip if user prefers reduced motion
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  if (prefersReducedMotion) {
    // Make all cards immediately visible
    cards.forEach((card) => { card.style.opacity = '1'; });
    return;
  }

  // Initially hide cards (start state for animation)
  cards.forEach((card, index) => {
    card.style.opacity = '0';
    // CSS custom property for stagger delay
    card.style.setProperty('--stagger-delay', `${index * 80}ms`);
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        const card = entry.target;
        // Delay based on card's position in the grid
        const delay = card.style.getPropertyValue('--stagger-delay') || '0ms';

        setTimeout(() => {
          card.classList.add('animate-in');
          card.style.opacity = ''; // Let CSS animation handle it
        }, parseInt(delay, 10));

        // Once animated in, stop observing
        observer.unobserve(card);
      });
    },
    {
      threshold: 0.1,       // Trigger when 10% visible
      rootMargin: '0px 0px -40px 0px', // Slightly before full visibility
    }
  );

  cards.forEach((card) => observer.observe(card));
}


/* ============================================================
   5. DYNAMIC COPYRIGHT YEAR
   ============================================================ */
function initCopyrightYear() {
  const yearEl = qs('#current-year');
  if (!yearEl) return;
  yearEl.textContent = new Date().getFullYear();
}


/* ============================================================
   6. ACTIVE NAV LINK — SECTION TRACKING
   ============================================================ */
function initActiveSectionTracking() {
  const sections  = qsAll('main section[id]');
  const navLinks  = qsAll('.nav-links .nav-link:not(.nav-link--cta)');

  if (sections.length === 0 || navLinks.length === 0) return;

  /**
   * Map section IDs to their corresponding nav links.
   * Build this once for performance.
   */
  const linkMap = new Map();
  navLinks.forEach((link) => {
    const href = link.getAttribute('href');
    if (href && href.startsWith('#')) {
      linkMap.set(href.slice(1), link);
    }
  });

  function setActiveLink(id) {
    navLinks.forEach((link) => {
      link.removeAttribute('aria-current');
      link.style.color = '';
    });

    const activeLink = linkMap.get(id);
    if (activeLink) {
      activeLink.setAttribute('aria-current', 'page');
      activeLink.style.color = 'var(--clr-accent)';
    }
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveLink(entry.target.id);
        }
      });
    },
    {
      // Observe center of viewport
      rootMargin: '-40% 0px -40% 0px',
      threshold: 0,
    }
  );

  sections.forEach((section) => observer.observe(section));
}


/* ============================================================
   7. HERO TYPEWRITER EFFECT (optional — subtle, accessible)
   ============================================================ */
function initTypewriter() {
  const target = qs('.hero-role');
  if (!target) return;

  // Respect reduced motion
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const finalText   = target.textContent.trim();
  const typingSpeed = 45; // ms per character

  target.textContent = '';
  target.setAttribute('aria-label', finalText);

  // Create a visually-displayed span (not read by screen readers)
  const displaySpan = document.createElement('span');
  displaySpan.setAttribute('aria-hidden', 'true');
  target.appendChild(displaySpan);

  let charIndex = 0;

  function type() {
    if (charIndex < finalText.length) {
      displaySpan.textContent += finalText.charAt(charIndex);
      charIndex++;
      setTimeout(type, typingSpeed);
    }
  }

  // Delay start until hero is visible
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        // Brief delay for page load feel
        setTimeout(type, 800);
        observer.disconnect();
      }
    },
    { threshold: 0.5 }
  );

  observer.observe(target);
}


/* ============================================================
   8. INITIALIZE — Wait for DOM ready
   ============================================================ */
function init() {
  initMobileNav();
  initNavScroll();
  initFilters();
  initCardAnimations();
  initCopyrightYear();
  initActiveSectionTracking();
  initTypewriter();

  console.log(
    '%c[WebVault] Initialized ✓',
    'color: #00d4ff; font-family: monospace; font-weight: bold;'
  );
}

// DOMContentLoaded is fired before images/fonts load — ideal for JS init
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  // DOM already parsed (script deferred or at end of body)
  init();
}