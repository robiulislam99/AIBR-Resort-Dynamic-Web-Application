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
    const checkinInput = document.getElementById('checkin-date');
    const checkoutInput = document.getElementById('checkout-date');
    if (!checkinInput || !checkoutInput || typeof HotelDatepicker === 'undefined') return;

    const today = new Date();

    // Disable checkout initially
    checkoutInput.disabled = true;

    const checkinHdp = new HotelDatepicker(checkinInput, {
      format: 'YYYY-MM-DD',
      startOfWeek: 'sunday',
      enableCheckout: false,
      animationSpeed: '0.3s',
      hoveringTooltip: false,
      autoClose: false,
      i18n: {
        selected: 'Check-in date:',
        button: 'Close',
        clearButton: 'Clear',
      },
      // Block past dates
      beforeShowDay(t) {
        const d = new Date(t);
        d.setHours(0, 0, 0, 0);
        today.setHours(0, 0, 0, 0);
        return d >= today;
      },
      onSelect(date) {
        const start = checkinHdp.getDateString(new Date(date), 'YYYY-MM-DD');
        checkinInput.value = start;
        // Enable checkout
        checkoutInput.disabled = false;
        // Set checkout start date to next day
        const nextDay = new Date(date + 86400000); // 24 hours in ms
        checkoutHdp.setStartDate(nextDay);
        // Close the datepicker
        checkinHdp.close();
      },
    });

    const checkoutHdp = new HotelDatepicker(checkoutInput, {
      format: 'YYYY-MM-DD',
      startOfWeek: 'sunday',
      enableCheckout: false,
      animationSpeed: '0.3s',
      hoveringTooltip: false,
      autoClose: false,
      i18n: {
        selected: 'Check-out date:',
        button: 'Close',
        clearButton: 'Clear',
      },
      // Block dates before checkin
      beforeShowDay(t) {
        const checkinValue = checkinInput.value;
        if (!checkinValue) return true; // Allow all if no checkin
        const checkinDate = new Date(checkinValue);
        const d = new Date(t);
        d.setHours(0, 0, 0, 0);
        checkinDate.setHours(0, 0, 0, 0);
        return d > checkinDate;
      },
      onSelect(date) {
        const end = checkoutHdp.getDateString(new Date(date), 'YYYY-MM-DD');
        checkoutInput.value = end;
        // Calculate price
        const startDate = new Date(checkinInput.value);
        const endDate = new Date(date);
        const nights = Math.round((endDate - startDate) / (1000 * 60 * 60 * 24));
        if (nights >= 1) {
          const total = nights * PRICE_PER_NIGHT;
          document.getElementById('price-per-night').textContent = formatUSD(PRICE_PER_NIGHT);
          document.getElementById('total-price').textContent = formatUSD(total);
          const statusEl = document.getElementById('dates-status');
          if (statusEl) statusEl.hidden = false;
        }
        // Close the datepicker
        checkoutHdp.close();
      },
    });

    // Also open when clicking anywhere on the date field wrapper or label
    document.querySelectorAll('.booking-card__date-field').forEach((field) => {
      const input = field.querySelector('input');
      if (input === checkinInput) {
        field.addEventListener('click', () => checkinHdp.open());
      } else if (input === checkoutInput) {
        field.addEventListener('click', () => {
          if (!checkoutInput.disabled) checkoutHdp.open();
        });
      }
    });
  }

  return { init };
})();

/* ─────────────────────────────────────────────────────────────
   4. PROPERTIES  — Fetch and display nearby properties
   ───────────────────────────────────────────────────────────── */
const Properties = (() => {
  const FAVORITES_KEY = 'favoriteProperties';

  function getFavorites() {
    try {
      const favs = localStorage.getItem(FAVORITES_KEY);
      return favs ? JSON.parse(favs) : [];
    } catch (e) {
      console.error('Error getting favorites:', e);
      return [];
    }
  }

  function setFavorites(favs) {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
    } catch (e) {
      console.error('Error setting favorites:', e);
    }
  }

  function isFavorited(id) {
    return getFavorites().includes(id);
  }

  function toggleFavorite(id) {
    const favs = getFavorites();
    const index = favs.indexOf(id);
    if (index > -1) {
      favs.splice(index, 1);
    } else {
      favs.push(id);
    }
    setFavorites(favs);
  }

  function getLimit() {
    // Desktop: 6, Mobile: 4
    return window.innerWidth < 768 ? 4 : 6;
  }

  function formatUSD(amount) {
    return 'USD $' + amount.toLocaleString('en-US');
  }

  function renderProperty(item) {
    const prop = item.Property;
    const geo = item.GeoInfo;
    const partner = item.Partner;

    const imageUrl = `https://beta.imgservice.rentbyowner.com/640x300/${prop.FeatureImage}`;

    // Top amenities (up to 3)
    const topAmenities = prop.TopAmenities.slice(0, 3).map(a => a.Name).join(' &bull; ');

    // Platform badge
    let platformClass = '';
    let platformText = '';
    if (partner.PropertyType.toLowerCase().includes('booking')) {
      platformClass = 'resort-card__platform-booking';
      platformText = 'Booking.com';
    } else if (partner.PropertyType.toLowerCase().includes('vrbo')) {
      platformClass = 'resort-card__platform-vrbo';
      platformText = 'Vrbo';
    } else {
      platformClass = 'resort-card__platform-expedia';
      platformText = 'Expedia';
    }

    // Check if favorited
    const isFav = isFavorited(item.ID);
    const favClass = isFav ? 'is-fav' : '';

    return `
      <article class="resort-card">
        <div class="resort-card__img-wrap">
          <img src="${imageUrl}" alt="${prop.PropertyName}" class="resort-card__img" loading="lazy" />
          <div class="resort-card__actions">
            <button class="resort-card__action-btn" aria-label="Share">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
              </svg>
            </button>
            <button class="resort-card__action-btn" aria-label="Location">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
              </svg>
            </button>
            <button class="resort-card__action-btn ${favClass}" data-id="${item.ID}" aria-label="Favorite">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
            </button>
          </div>
          <span class="resort-card__price-overlay">From ${formatUSD(prop.CachePrice)}</span>
        </div>
        <div class="resort-card__body">
          <div class="resort-card__meta-row">
            <span class="resort-card__rating">&#9733; ${prop.ReviewScore || 5.0} <span>(${prop.Counts.Reviews || 0} Reviews)</span></span>
            <span class="resort-card__badge">${prop.PropertyType}</span>
          </div>
          <h3 class="resort-card__name">${prop.PropertyName}</h3>
          <p class="resort-card__amenities">${topAmenities}</p>
          <p class="resort-card__location">${geo.Display}</p>
          <div class="resort-card__footer">
            <span class="${platformClass}">${platformText}</span>
            <a href="${partner.URL}" class="btn btn--orange" target="_blank">View Availability</a>
          </div>
        </div>
      </article>
    `;
  }

  function renderProperties(properties) {
    const container = document.getElementById('properties-container');
    if (!container) return;

    // Group into rows of 3
    const rows = [];
    for (let i = 0; i < properties.length; i += 3) {
      const row = properties.slice(i, i + 3);
      rows.push(`
        <div class="resort-cards">
          ${row.map(renderProperty).join('')}
        </div>
      `);
    }

    container.innerHTML = rows.join('');

    // Add event listeners for favorite buttons
    container.querySelectorAll('.resort-card__action-btn[data-id]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const id = btn.dataset.id;
        toggleFavorite(id);
        btn.classList.toggle('is-fav');
      });
    });
  }

  async function fetchProperties(sort = 'most_popular') {
    const limit = getLimit();
    try {
      const response = await fetch(`/get-property?sort=${sort}&limit=${limit}`);
      const data = await response.json();
      if (data.success && data.data) {
        renderProperties(data.data);
      } else {
        console.error('Failed to fetch properties:', data.error);
      }
    } catch (error) {
      console.error('Error fetching properties:', error);
    }
  }

  function init() {
    const dropdown = document.getElementById('property-sort');
    if (!dropdown) return;

    // Load initial properties
    fetchProperties();

    // Handle dropdown change
    dropdown.addEventListener('change', (e) => {
      fetchProperties(e.target.value);
    });
  }

  return { init };
})();



GalleryModal.init();
Datepicker.init();
Properties.init();

