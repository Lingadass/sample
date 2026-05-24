/**
 * player.js — Shared video player & mobile UX enhancements
 * Handles: iframe fast-load, swipe navigation, touch controls,
 *          orientation changes, iOS scroll-lock, loading skeleton.
 * Loaded at bottom of every anime page via <script src="player.js">
 */
(function () {
  'use strict';

  /* ─── Device detection ──────────────────────────────────────── */
  var isMobile = /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i
    .test(navigator.userAgent) ||
    (window.matchMedia('(pointer: coarse)').matches && window.innerWidth <= 1024);
  if (isMobile) document.body.classList.add('is-mobile');

  /* ─── Element refs ──────────────────────────────────────────── */
  var modalEl     = document.getElementById('videoModal');
  var topbarEl    = modalEl  ? modalEl.querySelector('.modal-topbar')   : null;
  var controlsEl  = modalEl  ? modalEl.querySelector('.modal-controls') : null;
  var videoWrapEl = document.getElementById('videoWrap');
  var iframeEl    = document.getElementById('modalIframe');

  if (!modalEl || !topbarEl || !controlsEl || !videoWrapEl || !iframeEl) return;

  /* ─── Remove lazy attribute from modal iframe ───────────────────
     The iframe starts empty; lazy-loading it actually delays the
     first paint of the video after the user clicks an episode.     */
  iframeEl.removeAttribute('loading');

  /* ─── Loading state management ─────────────────────────────────
     Show a nice skeleton/spinner while Drive loads.               */
  var loadTimer = null;

  iframeEl.addEventListener('load', function () {
    if (iframeEl.src && iframeEl.src !== 'about:blank') {
      // Small grace period — Drive sometimes fires load early
      clearTimeout(loadTimer);
      loadTimer = setTimeout(function () {
        videoWrapEl.classList.add('loaded');
      }, 200);
    }
  });

  /* Expose a reset helper for the page script */
  window._playerShowLoading = function () {
    clearTimeout(loadTimer);
    videoWrapEl.classList.remove('loaded');
  };

  /* ─── iOS body scroll lock ──────────────────────────────────────
     Prevents the background page from scrolling while modal open. */
  var scrollY = 0;

  function lockBodyScroll() {
    if (!isMobile) return;
    scrollY = window.scrollY;
    document.body.style.position   = 'fixed';
    document.body.style.top        = '-' + scrollY + 'px';
    document.body.style.width      = '100%';
    document.body.style.overflowY  = 'hidden';
  }

  function unlockBodyScroll() {
    if (!isMobile) return;
    document.body.style.position  = '';
    document.body.style.top       = '';
    document.body.style.width     = '';
    document.body.style.overflowY = '';
    window.scrollTo(0, scrollY);
  }

  /* ─── Auto-hide controls (OTT-style) ───────────────────────── */
  var hideTimer = null;
  var HIDE_DELAY = 3500;

  function showCtrl() {
    topbarEl.classList.remove('auto-hidden');
    controlsEl.classList.remove('auto-hidden');
  }

  function hideCtrl() {
    if (!isMobile) return;
    topbarEl.classList.add('auto-hidden');
    controlsEl.classList.add('auto-hidden');
  }

  function resetTimer() {
    showCtrl();
    clearTimeout(hideTimer);
    if (isMobile && modalEl.classList.contains('active')) {
      hideTimer = setTimeout(hideCtrl, HIDE_DELAY);
    }
  }

  ['touchstart', 'touchmove', 'mousemove', 'click'].forEach(function (evt) {
    modalEl.addEventListener(evt, resetTimer, { passive: true });
  });

  /* ─── Touch-to-toggle controls on video area ────────────────── */
  videoWrapEl.addEventListener('click', function (e) {
    if (!isMobile) return;
    if (e.target.tagName === 'IFRAME') return;
    if (topbarEl.classList.contains('auto-hidden')) {
      resetTimer();
    } else {
      hideCtrl();
      clearTimeout(hideTimer);
    }
  });

  /* ─── Swipe left/right to navigate episodes ─────────────────── */
  var swipeStartX = 0;
  var swipeStartY = 0;
  var SWIPE_THRESHOLD = 60;

  modalEl.addEventListener('touchstart', function (e) {
    swipeStartX = e.touches[0].clientX;
    swipeStartY = e.touches[0].clientY;
  }, { passive: true });

  modalEl.addEventListener('touchend', function (e) {
    var dx = e.changedTouches[0].clientX - swipeStartX;
    var dy = e.changedTouches[0].clientY - swipeStartY;

    // Only treat as horizontal swipe if mostly horizontal
    if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) < Math.abs(dy) * 1.5) return;

    var btnPrev = document.getElementById('btnPrev');
    var btnNext = document.getElementById('btnNext');

    if (dx < 0 && btnNext && !btnNext.disabled) {
      // Swipe left → next episode
      btnNext.click();
      showSwipeHint('→ Next Episode');
    } else if (dx > 0 && btnPrev && !btnPrev.disabled) {
      // Swipe right → previous episode
      btnPrev.click();
      showSwipeHint('← Previous Episode');
    }
  }, { passive: true });

  /* Swipe hint toast */
  function showSwipeHint(text) {
    var existing = document.getElementById('swipeHint');
    if (existing) existing.remove();
    var hint = document.createElement('div');
    hint.id = 'swipeHint';
    hint.className = 'swipe-hint';
    hint.textContent = text;
    modalEl.appendChild(hint);
    setTimeout(function () { hint.classList.add('swipe-hint--visible'); }, 10);
    setTimeout(function () {
      hint.classList.remove('swipe-hint--visible');
      setTimeout(function () { hint.remove(); }, 300);
    }, 1200);
  }

  /* ─── Orientation change — recalculate video height ─────────── */
  var resizeTimer;
  function handleResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (videoWrapEl && modalEl.classList.contains('active')) {
        // Force a reflow to pick up new CSS calc values
        videoWrapEl.style.display = 'none';
        void videoWrapEl.offsetHeight;
        videoWrapEl.style.display = '';
      }
    }, 150);
  }
  window.addEventListener('orientationchange', handleResize, { passive: true });
  window.addEventListener('resize', handleResize, { passive: true });

  /* ─── Watch modal open/close ────────────────────────────────── */
  new MutationObserver(function (mutations) {
    mutations.forEach(function (m) {
      if (m.attributeName !== 'class') return;
      if (modalEl.classList.contains('active')) {
        lockBodyScroll();
        resetTimer();
      } else {
        unlockBodyScroll();
        clearTimeout(hideTimer);
        showCtrl();
      }
    });
  }).observe(modalEl, { attributes: true, attributeFilter: ['class'] });

  /* ─── Double-tap close on backdrop ─────────────────────────── */
  var lastTap = 0;
  modalEl.addEventListener('touchend', function (e) {
    if (e.target !== modalEl) return;
    var now = Date.now();
    if (now - lastTap < 350) {
      var btnClose = document.getElementById('modalClose');
      if (btnClose) btnClose.click();
    }
    lastTap = now;
  }, { passive: true });

})();
