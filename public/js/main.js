"use strict";

/* ─────────────────────────────────────────────────────────────
   1. GALLERY MODAL
   ───────────────────────────────────────────────────────────── */
const GalleryModal = (() => {
  const IMAGE_SERVICE = "https://beta.imgservice.rentbyowner.com/640x300/";

  // DOM refs
  const modal = document.getElementById("gallery-modal");
  const overlay = document.getElementById("gallery-overlay");
  const gridEl = document.getElementById("modal-image-grid");
  const sliderImg = document.getElementById("slider-img");
  const sliderCounter = document.getElementById("slider-counter");
  const viewAllBtn = document.querySelector(".gallery__view-all");
  const closeDesktop = document.getElementById("modal-close-btn");
  const closeMobile = document.getElementById("modal-close-btn-mobile");
  const prevBtn = document.getElementById("slider-prev");
  const nextBtn = document.getElementById("slider-next");

  let images = [];
  let currentIndex = 0;
  let touchStartX = 0;
  let touchEndX = 0;

  /** Fetch image list from server */
  async function fetchImages() {
    try {
      const res = await fetch("/images");
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (e) {
      console.warn("[GalleryModal] Could not fetch images:", e.message);
      return [];
    }
  }

  /** Populate desktop grid */
  function buildGrid(imgs) {
    gridEl.innerHTML = "";
    if (!imgs.length) {
      gridEl.innerHTML =
        '<p style="color:#fff;text-align:center;grid-column:1/-1">No images found in /public/images</p>';
      return;
    }
    imgs.forEach((src, i) => {
      const img = document.createElement("img");
      img.src = src;
      img.alt = `Gallery image ${i + 1}`;
      img.loading = "lazy";
      gridEl.appendChild(img);
    });
  }

  /** Update mobile slider display */
  function updateSlider() {
    if (!images.length) return;
    sliderImg.src = images[currentIndex];
    sliderImg.alt = `Gallery image ${currentIndex + 1} of ${images.length}`;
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
    modal.hidden = false;
    overlay.hidden = false;
    // Prevent background scroll on desktop
    document.body.style.overflow = "hidden";
    modal.focus();
  }

  /** Close modal */
  function closeModal() {
    modal.hidden = true;
    overlay.hidden = true;
    document.body.style.overflow = "";
  }

  /** Navigate slider */
  function goTo(idx) {
    if (!images.length) return;
    currentIndex = (idx + images.length) % images.length;
    updateSlider();
  }

  /** Touch swipe handling */
  function onTouchStart(e) {
    touchStartX = e.changedTouches[0].screenX;
  }
  function onTouchEnd(e) {
    touchEndX = e.changedTouches[0].screenX;
    const delta = touchStartX - touchEndX;
    if (Math.abs(delta) > 40) {
      goTo(delta > 0 ? currentIndex + 1 : currentIndex - 1);
    }
  }

  function init() {
    if (!viewAllBtn) return;

    viewAllBtn.addEventListener("click", openModal);
    closeDesktop.addEventListener("click", closeModal);
    closeMobile.addEventListener("click", closeModal);
    overlay.addEventListener("click", closeModal);
    prevBtn.addEventListener("click", () => goTo(currentIndex - 1));
    nextBtn.addEventListener("click", () => goTo(currentIndex + 1));

    // Keyboard nav
    document.addEventListener("keydown", (e) => {
      if (modal.hidden) return;
      if (e.key === "Escape") closeModal();
      if (e.key === "ArrowLeft") goTo(currentIndex - 1);
      if (e.key === "ArrowRight") goTo(currentIndex + 1);
    });

    // Touch swipe on slider wrap
    const sliderWrap = document.getElementById("slider-wrap");
    if (sliderWrap) {
      sliderWrap.addEventListener("touchstart", onTouchStart, {
        passive: true,
      });
      sliderWrap.addEventListener("touchend", onTouchEnd, { passive: true });
    }

    initShowMore();
  }

  function initShowMore() {
    const buttons = document.querySelectorAll(".btn-text");
    buttons.forEach((button) => {
      const aboutText = button.closest(".about-section__text");
      const aboutAmenities = button.closest(".about-section__amenities");
      const reviewCard = button.closest(".review-card");
      const target = aboutText || aboutAmenities || reviewCard;
      if (!target) return;

      button.setAttribute("aria-expanded", "false");
      button.addEventListener("click", () => {
        const isExpanded = target.classList.toggle("is-expanded");
        button.textContent = isExpanded ? "Show less" : "Show more";
        button.setAttribute("aria-expanded", String(isExpanded));
      });
    });
  }

  return { init };
})();
/* ─────────────────────────────────────────────────────────────
   3. DATEPICKER  — Hotel datepicker calendar + price calculation
   ───────────────────────────────────────────────────────────── */
const Datepicker = (() => {
  const PRICE_PER_NIGHT = 2026;
  const SEPARATOR = " → ";

  function formatUSD(amount) {
    return "USD $" + amount.toLocaleString("en-US");
  }

  function formatDisplay(dateStr) {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function nightsBetween(checkinStr, checkoutStr) {
    const [y1, m1, d1] = checkinStr.split("-").map(Number);
    const [y2, m2, d2] = checkoutStr.split("-").map(Number);
    const a = new Date(y1, m1 - 1, d1);
    const b = new Date(y2, m2 - 1, d2);
    return Math.round((b - a) / (1000 * 60 * 60 * 24));
  }

  function init() {
    const hiddenInput   = document.getElementById("hotel-datepicker");
    const checkinDisp   = document.getElementById("checkin-display");
    const checkoutDisp  = document.getElementById("checkout-display");
    const checkinField  = document.getElementById("checkin-field");
    const checkoutField = document.getElementById("checkout-field");
    const pricePerEl    = document.getElementById("price-per-night");
    const totalEl       = document.getElementById("total-price");
    const statusEl      = document.getElementById("dates-status");

    if (!hiddenInput || typeof HotelDatepicker === "undefined") {
      console.warn("[Datepicker] HotelDatepicker not loaded.");
      return;
    }

    if (pricePerEl) pricePerEl.textContent = formatUSD(PRICE_PER_NIGHT);
    if (totalEl)    totalEl.textContent    = formatUSD(PRICE_PER_NIGHT);
    if (statusEl)   statusEl.hidden        = true;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // ── Holds temporarily selected dates until user confirms ──
    let pendingDates = { checkin: "", checkout: "" };

    const hdp = new HotelDatepicker(hiddenInput, {
      format:          "YYYY-MM-DD",
      infoFormat:      "YYYY-MM-DD",
      separator:       SEPARATOR,
      startOfWeek:     "sunday",
      minNights:       1,
      maxNights:       0,
      autoClose:       false,   // ← must be false so buttons are clickable
      hoveringTooltip: true,
      showTopbar:      false,
      singleMonth:     true,

      beforeShowDay(t) {
        const d = new Date(t);
        d.setHours(0, 0, 0, 0);
        return d >= today;
      },

      onSelectRange() {
        // Store temporarily — UI does NOT update until user clicks Confirm
        const raw   = hiddenInput.value || "";
        const parts = raw.split(SEPARATOR);
        const checkin  = parts[0] ? parts[0].trim() : "";
        const checkout = parts[1] ? parts[1].trim() : "";

        if (!checkin || !checkout) return;
        pendingDates = { checkin, checkout };
      },
    });

    // ── Reposition calendar below date fields ──
    function repositionCalendar() {
      const cal      = document.querySelector(".datepicker");
      const datesRow = document.getElementById("checkin-field")
                         ?.closest(".booking-card__dates");
      if (!cal || !datesRow) return;

      const rowRect  = datesRow.getBoundingClientRect();
      const cardRect = datesRow.closest(".booking-card__inner").getBoundingClientRect();

      cal.style.position = "absolute";
      cal.style.top      = rowRect.bottom - cardRect.top + 8 + "px";
      cal.style.left     = "0";
      cal.style.right    = "0";
      cal.style.width    = "100%";
      cal.style.zIndex   = "9999";
    }

    // ── Inject Confirm + Cancel buttons ──
    function injectActionButtons() {
      const cal = document.querySelector(".datepicker");
      if (!cal || cal.querySelector(".datepicker__actions")) return;

      const actions = document.createElement("div");
      actions.className = "datepicker__actions";

      // Cancel button — clears everything
      const cancelBtn = document.createElement("button");
      cancelBtn.className = "datepicker__btn datepicker__btn--cancel";
      cancelBtn.textContent = "Cancel";
      cancelBtn.addEventListener("click", () => {
        pendingDates        = { checkin: "", checkout: "" };
        hiddenInput.value   = "";

        if (checkinDisp) {
          checkinDisp.textContent = "Select date";
          checkinDisp.classList.remove("has-date");
        }
        if (checkoutDisp) {
          checkoutDisp.textContent = "Select date";
          checkoutDisp.classList.remove("has-date");
        }
        if (totalEl)  totalEl.textContent  = formatUSD(PRICE_PER_NIGHT);
        if (statusEl) statusEl.hidden      = true;

        hdp.close();
      });

      // Confirm button — applies pending dates to UI
      const submitBtn = document.createElement("button");
      submitBtn.className = "datepicker__btn datepicker__btn--submit";
      submitBtn.textContent = "Confirm Dates";
      submitBtn.addEventListener("click", () => {
        if (!pendingDates.checkin || !pendingDates.checkout) return;

        if (checkinDisp) {
          checkinDisp.textContent = formatDisplay(pendingDates.checkin);
          checkinDisp.classList.add("has-date");
        }
        if (checkoutDisp) {
          checkoutDisp.textContent = formatDisplay(pendingDates.checkout);
          checkoutDisp.classList.add("has-date");
        }

        const nights = nightsBetween(pendingDates.checkin, pendingDates.checkout);
        if (nights >= 1) {
          if (pricePerEl) pricePerEl.textContent = formatUSD(PRICE_PER_NIGHT);
          if (totalEl)    totalEl.textContent    = formatUSD(nights * PRICE_PER_NIGHT);
          if (statusEl)   statusEl.hidden        = false;
        }

        hdp.close();
      });

      actions.appendChild(cancelBtn);
      actions.appendChild(submitBtn);
      cal.appendChild(actions);
    }

    // ── Observe calendar: reposition + inject buttons ──
    const observer = new MutationObserver(() => {
      const cal = document.querySelector(".datepicker");
      if (cal && cal.style.display !== "none") {
        repositionCalendar();
        injectActionButtons();
      }
    });

    observer.observe(document.body, {
      childList:       true,
      subtree:         true,
      attributes:      true,
      attributeFilter: ["style"],
    });

    // ── Click handlers ──
    if (checkinField)
      checkinField.addEventListener("click", () => {
        hdp.open();
        setTimeout(() => { repositionCalendar(); injectActionButtons(); }, 10);
      });

    if (checkoutField)
      checkoutField.addEventListener("click", () => {
        hdp.open();
        setTimeout(() => { repositionCalendar(); injectActionButtons(); }, 10);
      });
  }

  return { init };
})();

/* ─────────────────────────────────────────────────────────────
   4. NEARBY MAP — Google Maps with marker ↔ card hover sync
   ───────────────────────────────────────────────────────────── */
const NearbyMap = (() => {
  let map = null;
  let markers = {};
  let activeInfo = null;

  const ICON_DEFAULT = {
    path: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z",
    fillColor: "#c8a96b",
    fillOpacity: 1,
    strokeColor: "#fff",
    strokeWeight: 2,
    scale: 1.6,
    anchor: null,
  };

  const ICON_HOVER = {
    ...ICON_DEFAULT,
    fillColor: "#e53e3e",
    scale: 1.9,
  };

  async function loadScript() {
    try {
      const res = await fetch("/config");
      const data = await res.json();
      const key = data.mapsKey;

      if (!key) {
        console.warn(
          "[NearbyMap] No GOOGLE_MAPS_API_KEY set in .env — map disabled."
        );
        renderFallback();
        return;
      }

      const script = document.createElement("script");
      script.async = true;
      script.defer = true;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${key}&callback=__aibrMapInit`;
      document.head.appendChild(script);
    } catch (err) {
      console.warn("[NearbyMap] Could not load config:", err.message);
      renderFallback();
    }
  }

  function renderFallback() {
    const el = document.getElementById("nearby-map");
    if (!el) return;
    el.innerHTML = `
      <iframe
        src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d60731.51!2d-68.4847!3d18.4636!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8ea897c5d0b8d4f5%3A0x1!2sCap%20Cana%2C%20Dominican%20Republic!5e0!3m2!1sen!2sus!4v1700000000000"
        width="100%" height="100%" style="border:0;border-radius:12px;" allowfullscreen
        loading="lazy" referrerpolicy="no-referrer-when-downgrade"
        title="Nearby resorts map"></iframe>`;
  }

  function init() {
    const el = document.getElementById("nearby-map");
    if (!el || !window.google) return;

    ICON_DEFAULT.anchor = new google.maps.Point(12, 22);
    ICON_HOVER.anchor = new google.maps.Point(12, 22);

    map = new google.maps.Map(el, {
      center: { lat: 18.46, lng: -68.48 },
      zoom: 5,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      styles: [
        { featureType: "poi", stylers: [{ visibility: "off" }] },
        { featureType: "transit", stylers: [{ visibility: "off" }] },
      ],
    });

    const current = NearbyProperties.getCurrent();
    if (current.length) update(current);
  }

  function clearMarkers() {
    Object.values(markers).forEach(({ marker, infoWindow }) => {
      infoWindow.close();
      marker.setMap(null);
    });
    markers = {};
    activeInfo = null;
  }

  function update(items) {
    if (!map) return;
    clearMarkers();

    const bounds = new google.maps.LatLngBounds();
    let placed = 0;

    items.forEach((item) => {
      const lat = parseFloat(item.GeoInfo?.Lat);
      const lng = parseFloat(item.GeoInfo?.Lng);
      const propId = String(item.ID);

      if (isNaN(lat) || isNaN(lng)) return;
      const pos = { lat, lng };

      const marker = new google.maps.Marker({
        position: pos,
        map,
        title: item.Property.PropertyName,
        icon: { ...ICON_DEFAULT, anchor: new google.maps.Point(12, 22) },
      });

      const price = item.Property.Price
        ? `<strong>$${Number(item.Property.Price).toLocaleString(
            "en-US"
          )}</strong>/night`
        : "";
      const city = item.GeoInfo?.City || "";
      const country = item.GeoInfo?.Country || "";

      const infoWindow = new google.maps.InfoWindow({
        content: `
          <div style="font-family:sans-serif;font-size:13px;line-height:1.5;max-width:200px;">
            <strong>${item.Property.PropertyName}</strong><br/>
            <span style="color:#666;">${[city, country]
              .filter(Boolean)
              .join(", ")}</span><br/>
            ${price}
          </div>`,
        pixelOffset: new google.maps.Size(0, -8),
      });

      marker.addListener("click", () => {
        if (activeInfo) activeInfo.close();
        infoWindow.open(map, marker);
        activeInfo = infoWindow;
        highlightCard(propId, true);
      });

      marker.addListener("mouseover", () => {
        marker.setIcon({
          ...ICON_HOVER,
          anchor: new google.maps.Point(12, 22),
        });
        highlightCard(propId, false);
      });

      marker.addListener("mouseout", () => {
        marker.setIcon({
          ...ICON_DEFAULT,
          anchor: new google.maps.Point(12, 22),
        });
        clearCardHighlight();
      });

      markers[propId] = { marker, infoWindow };
      bounds.extend(pos);
      placed++;
    });

    if (placed > 1) map.fitBounds(bounds);
    if (placed === 1) map.setZoom(12);
  }

  function highlightMarker(propId) {
    const entry = markers[String(propId)];
    if (!entry) return;
    entry.marker.setIcon({
      ...ICON_HOVER,
      anchor: new google.maps.Point(12, 22),
    });
    if (map) map.panTo(entry.marker.getPosition());
  }

  function resetMarker(propId) {
    const entry = markers[String(propId)];
    if (!entry) return;
    entry.marker.setIcon({
      ...ICON_DEFAULT,
      anchor: new google.maps.Point(12, 22),
    });
  }

  function highlightCard(propId, scroll) {
    clearCardHighlight();
    const card = document.querySelector(`.resort-card[data-id="${propId}"]`);
    if (!card) return;
    card.classList.add("is-highlighted");
    if (scroll) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function clearCardHighlight() {
    document
      .querySelectorAll(".resort-card.is-highlighted")
      .forEach((c) => c.classList.remove("is-highlighted"));
  }

  return { loadScript, init, update, highlightMarker, resetMarker };
})();

/* ─────────────────────────────────────────────────────────────
   5. NEARBY PROPERTIES  — Fetch and display nearby properties
   ───────────────────────────────────────────────────────────── */
const NearbyProperties = (() => {
  const FAVORITES_KEY = "favoriteProperties";
  let currentItems = [];

  function getFavorites() {
    try {
      const favs = localStorage.getItem(FAVORITES_KEY);
      return favs ? JSON.parse(favs) : [];
    } catch (e) {
      console.error("Error getting favorites:", e);
      return [];
    }
  }

  function setFavorites(favs) {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
    } catch (e) {
      console.error("Error setting favorites:", e);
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

  function getCurrent() {
    return currentItems.slice();
  }

  function getLimit() {
    return window.innerWidth < 768 ? 4 : 6;
  }

  function formatUSD(amount) {
    return "USD $" + amount.toLocaleString("en-US");
  }

  function renderProperty(item) {
    const prop = item.Property;
    const geo = item.GeoInfo;
    const partner = item.Partner;

    const imageUrl = `https://beta.imgservice.rentbyowner.com/640x300/${prop.FeatureImage}`;
    const topAmenities = prop.TopAmenities.slice(0, 3)
      .map((a) => a.Name)
      .join(" &bull; ");

    let platformClass = "";
    let platformText = "";
    if (partner.PropertyType.toLowerCase().includes("booking")) {
      platformClass = "resort-card__platform-booking";
      platformText = "Booking.com";
    } else if (partner.PropertyType.toLowerCase().includes("vrbo")) {
      platformClass = "resort-card__platform-vrbo";
      platformText = "Vrbo";
    } else {
      platformClass = "resort-card__platform-expedia";
      platformText = "Expedia";
    }

    const isFav = isFavorited(item.ID);
    const favClass = isFav ? "is-fav" : "";

    return `
      <article class="resort-card" data-id="${item.ID}">
        <div class="resort-card__img-wrap">
          <img src="${imageUrl}" alt="${
      prop.PropertyName
    }" class="resort-card__img" loading="lazy" />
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
            <button class="resort-card__action-btn ${favClass}" data-id="${
      item.ID
    }" aria-label="Favorite">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
            </button>
          </div>
          <span class="resort-card__price-overlay">From ${formatUSD(
            prop.CachePrice
          )}</span>
        </div>
        <div class="resort-card__body">
          <div class="resort-card__meta-row">
            <span class="resort-card__rating">&#9733; ${
              prop.ReviewScore || 5.0
            } <span>(${prop.Counts.Reviews || 0} Reviews)</span></span>
            <span class="resort-card__badge">${prop.PropertyType}</span>
          </div>
          <h3 class="resort-card__name">${prop.PropertyName}</h3>
          <p class="resort-card__amenities">${topAmenities}</p>
          <p class="resort-card__location">${geo.Display}</p>
          <div class="resort-card__footer">
            <span class="${platformClass}">${platformText}</span>
            <a href="${
              partner.URL
            }" class="btn btn--orange" target="_blank">View Availability</a>
          </div>
        </div>
      </article>
    `;
  }

  function renderProperties(properties) {
    const container = document.getElementById("nearby-cards-container");
    if (!container) return;

    currentItems = properties.slice();

    const rows = [];
    for (let i = 0; i < properties.length; i += 3) {
      const row = properties.slice(i, i + 3);
      rows.push(`
        <div class="resort-cards">
          ${row.map(renderProperty).join("")}
        </div>
      `);
    }

    container.innerHTML = rows.join("");

    container
      .querySelectorAll(".resort-card__action-btn[data-id]")
      .forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          const id = btn.dataset.id;
          toggleFavorite(id);
          btn.classList.toggle("is-fav");
        });
      });

    container.querySelectorAll(".resort-card").forEach((card) => {
      const propId = card.getAttribute("data-id");
      card.addEventListener("mouseenter", () =>
        NearbyMap.highlightMarker(propId)
      );
      card.addEventListener("mouseleave", () => NearbyMap.resetMarker(propId));
    });

    NearbyMap.update(properties);
  }

  async function fetchProperties(sort = "most_popular") {
    const limit = getLimit();
    try {
      const response = await fetch(`/get-property?sort=${sort}&limit=${limit}`);
      const data = await response.json();
      if (data.success && data.data) {
        renderProperties(data.data);
      } else {
        console.error("Failed to fetch properties:", data.error);
      }
    } catch (error) {
      console.error("Error fetching properties:", error);
    }
  }

  function init() {
    const dropdown = document.getElementById("property-sort");
    if (!dropdown) return;

    fetchProperties();

    dropdown.addEventListener("change", (e) => {
      fetchProperties(e.target.value);
    });
  }

  return { init, getCurrent };
})();

GalleryModal.init();
Datepicker.init();
NearbyProperties.init();
NearbyMap.loadScript();

// Global callback referenced by the Maps script src
window.__aibrMapInit = () => NearbyMap.init();
window.NearbyMap = NearbyMap;
