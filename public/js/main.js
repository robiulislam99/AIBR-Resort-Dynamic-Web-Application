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
/* ─────────────────────────────────────────────────────────────
   3. DATEPICKER  — Hotel datepicker + price calculation
   ───────────────────────────────────────────────────────────── */
const Datepicker = (() => {
  const PRICE_PER_NIGHT = 2026;

  function formatUSD(amount) {
    return 'USD $' + amount.toLocaleString('en-US');
  }

  function init() {
    const input = document.getElementById('checkin-date');
    if (!input || typeof HotelDatepicker === 'undefined') return;

    const today = new Date();

    const hdp = new HotelDatepicker(input, {
      format: 'YYYY-MM-DD',
      infoFormat: 'YYYY-MM-DD',
      separator: ' → ',
      startOfWeek: 'sunday',
      minNights: 1,
      maxNights: 0,
      selectForward: true,
      disabledDates: [],
      noCheckInDates: [],
      noCheckOutDates: [],
      enableCheckout: true,
      animationSpeed: '0.3s',
      hoveringTooltip: true,
      autoClose: true,
      i18n: {
        selected: 'Your stay:',
        night: 'Night',
        nights: 'Nights',
        button: 'Close',
        clearButton: 'Clear',
        submitButton: 'Submit',
        'check-in': 'Check-In',
        'check-out': 'Check-Out',
        previousMonth: '← Previous',
        nextMonth: 'Next →',
        closeDatepicker: '×',
      },
      // Block past dates
      beforeShowDay(t) {
        const d = new Date(t);
        d.setHours(0, 0, 0, 0);
        today.setHours(0, 0, 0, 0);
        return d >= today;
      },
      onSelectRange() {
        if (!hdp.start || !hdp.end) return;

        const startDate = new Date(parseInt(hdp.start, 10));
        const endDate   = new Date(parseInt(hdp.end, 10));
        const start     = hdp.getDateString(startDate, 'YYYY-MM-DD');
        const end       = hdp.getDateString(endDate,   'YYYY-MM-DD');

        document.getElementById('checkin-date').value  = start;
        document.getElementById('checkout-date').value = end;

        const nights = Math.round(
          (endDate - startDate) / (1000 * 60 * 60 * 24)
        );

        if (nights >= 1) {
          const total = nights * PRICE_PER_NIGHT;
          document.getElementById('price-per-night').textContent = formatUSD(PRICE_PER_NIGHT);
          document.getElementById('total-price').textContent     = formatUSD(total);
          const statusEl = document.getElementById('dates-status');
          if (statusEl) statusEl.hidden = false;
        }
      },
    });

    // Open datepicker when clicking on checkin or checkout inputs
    const checkinInput  = document.getElementById('checkin-date');
    const checkoutInput = document.getElementById('checkout-date');
    if (checkinInput)  checkinInput.addEventListener('click', () => hdp.open());
    if (checkoutInput) checkoutInput.addEventListener('click', () => hdp.open());

    // Also open when clicking anywhere on the date field wrapper or label
    document.querySelectorAll('.booking-card__date-field').forEach((field) => {
      field.addEventListener('click', () => hdp.open());
    });
  }

  return { init };
})();



GalleryModal.init();
Datepicker.init();

