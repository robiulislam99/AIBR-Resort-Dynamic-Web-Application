'use strict';

/* ─────────────────────────────────────────────────────────────
   1. GALLERY MODAL
   ───────────────────────────────────────────────────────────── */
const GalleryModal = (() => {
  const IMAGE_SERVICE = 'https://beta.imgservice.rentbyowner.com/640x300/';

  // DOM refs
  const modal        = document.getElementById('gallery-modal');
  const overlay      = document.getElementById('gallery-overlay');
  const gridEl       = document.getElementById('modal-image-grid');
  const sliderImg    = document.getElementById('slider-img');
  const sliderCounter= document.getElementById('slider-counter');
  const viewAllBtn   = document.querySelector('.gallery__view-all');
  const closeDesktop = document.getElementById('modal-close-btn');
  const closeMobile  = document.getElementById('modal-close-btn-mobile');
  const prevBtn      = document.getElementById('slider-prev');
  const nextBtn      = document.getElementById('slider-next');

  let images        = [];
  let currentIndex  = 0;
  let touchStartX   = 0;
  let touchEndX     = 0;

  /** Fetch image list from server */
  async function fetchImages() {
    try {
      const res  = await fetch('/images');
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (e) {
      console.warn('[GalleryModal] Could not fetch images:', e.message);
      return [];
    }
  }

  /** Populate desktop grid */
  function buildGrid(imgs) {
    gridEl.innerHTML = '';
    if (!imgs.length) {
      gridEl.innerHTML = '<p style="color:#fff;text-align:center;grid-column:1/-1">No images found in /public/images</p>';
      return;
    }
    imgs.forEach((src, i) => {
      const img = document.createElement('img');
      img.src  = src;
      img.alt  = `Gallery image ${i + 1}`;
      img.loading = 'lazy';
      gridEl.appendChild(img);
    });
  }

  /** Update mobile slider display */
  function updateSlider() {
    if (!images.length) return;
    sliderImg.src        = images[currentIndex];
    sliderImg.alt        = `Gallery image ${currentIndex + 1} of ${images.length}`;
    sliderCounter.textContent = `${currentIndex + 1} / ${images.length}`;
  }

  /** Open modal */
  async function openModal() {
    if (!images.length) {
      images = await fetchImages();
    }
    buildGrid(images);
    currentIndex = 0;
    updateSlider();
    modal.hidden   = false;
    overlay.hidden = false;
    // Prevent background scroll on desktop
    document.body.style.overflow = 'hidden';
    modal.focus();
  }

  /** Close modal */
  function closeModal() {
    modal.hidden   = true;
    overlay.hidden = true;
    document.body.style.overflow = '';
  }

  /** Navigate slider */
  function goTo(idx) {
    if (!images.length) return;
    currentIndex = (idx + images.length) % images.length;
    updateSlider();
  }

  /** Touch swipe handling */
  function onTouchStart(e) { touchStartX = e.changedTouches[0].screenX; }
  function onTouchEnd(e) {
    touchEndX = e.changedTouches[0].screenX;
    const delta = touchStartX - touchEndX;
    if (Math.abs(delta) > 40) {
      goTo(delta > 0 ? currentIndex + 1 : currentIndex - 1);
    }
  }

  function init() {
    if (!viewAllBtn) return;

    viewAllBtn.addEventListener('click', openModal);
    closeDesktop.addEventListener('click', closeModal);
    closeMobile.addEventListener('click', closeModal);
    overlay.addEventListener('click', closeModal);
    prevBtn.addEventListener('click', () => goTo(currentIndex - 1));
    nextBtn.addEventListener('click', () => goTo(currentIndex + 1));

    // Keyboard nav
    document.addEventListener('keydown', (e) => {
      if (modal.hidden) return;
      if (e.key === 'Escape')      closeModal();
      if (e.key === 'ArrowLeft')   goTo(currentIndex - 1);
      if (e.key === 'ArrowRight')  goTo(currentIndex + 1);
    });

    // Touch swipe on slider wrap
    const sliderWrap = document.getElementById('slider-wrap');
    if (sliderWrap) {
      sliderWrap.addEventListener('touchstart', onTouchStart, { passive: true });
      sliderWrap.addEventListener('touchend',   onTouchEnd,   { passive: true });
    }

    initShowMore();
  }

  function initShowMore() {
    const buttons = document.querySelectorAll('.btn-text');
    buttons.forEach((button) => {
      const aboutText      = button.closest('.about-section__text');
      const aboutAmenities = button.closest('.about-section__amenities');
      const reviewCard     = button.closest('.review-card');
      const target = aboutText || aboutAmenities || reviewCard;
      if (!target) return;

      button.setAttribute('aria-expanded', 'false');
      button.addEventListener('click', () => {
        const isExpanded = target.classList.toggle('is-expanded');
        button.textContent = isExpanded ? 'Show less' : 'Show more';
        button.setAttribute('aria-expanded', String(isExpanded));
      });
    });
  }

  return { init };
})();

GalleryModal.init();

