(() => {
  "use strict";

  const SERIES_DESCRIPTIONS = {
    all: "40 selected plates spanning commercial campaigns, athlete studies, HBL courtside, and monochrome works.",
    campaign: "01 / Commercial & Brand Campaigns — NIKE JUST DO IT, NIKE RUN HK 2025, Optimum Nutrition, CTBC.",
    athletes: "02 / Editorial Athletes — Gym architecture, conditioning portraits, and suspended motion.",
    courtside: "03 / NIKE HBL Courtside — High-intensity live basketball documentary.",
    monochrome: "04 / Monochrome Studies — Raw high-contrast black & white emotion, grit, and silence.",
  };

  const state = {
    works: [],
    filtered: [],
    series: "all",
    view: "editorial",
    lightboxIndex: -1,
    touchStartX: 0,
  };

  const els = {
    gallery: document.getElementById("gallery"),
    telemetry: document.getElementById("telemetryCounter"),
    seriesCaption: document.getElementById("seriesCaption"),
    themeToggle: document.getElementById("themeToggle"),
    themeLabel: document.getElementById("themeLabel"),
    heroPlate: document.getElementById("heroPlate"),
    heroFrameCode: document.getElementById("heroFrameCode"),
    heroFrameTitle: document.getElementById("heroFrameTitle"),
    lightbox: document.getElementById("lightbox"),
    lbBackdrop: document.getElementById("lbBackdrop"),
    lbImg: document.getElementById("lbImg"),
    lbCode: document.getElementById("lbCode"),
    lbSeries: document.getElementById("lbSeries"),
    lbCounter: document.getElementById("lbCounter"),
    lbTitleEn: document.getElementById("lbTitleEn"),
    lbTitleZh: document.getElementById("lbTitleZh"),
    lbDims: document.getElementById("lbDims"),
    lbClose: document.getElementById("lbClose"),
    lbPrev: document.getElementById("lbPrev"),
    lbNext: document.getElementById("lbNext"),
    lbStage: document.getElementById("lbStage"),
    leicaCursor: document.getElementById("leicaCursor"),
    leicaTag: document.getElementById("leicaTag"),
  };

  let revealObserver = null;
  let telemetryObserver = null;

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  /* ── Theme Toggle (Gallery White ↔ Darkroom Black) ─────────────────────── */
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    els.themeLabel.textContent = theme === "dark" ? "GALLERY" : "DARKROOM";
    if (theme === "dark") {
      els.heroFrameCode.textContent = "TYR—040";
      els.heroFrameTitle.textContent = "TIP-OFF IN THE DARK";
    } else {
      els.heroFrameCode.textContent = "TYR—001";
      els.heroFrameTitle.textContent = "NIKE — JUST DO IT";
    }
    try {
      localStorage.setItem("tyr_theme", theme);
    } catch (_) {}
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem("tyr_theme");
    } catch (_) {}
    applyTheme(saved === "dark" ? "dark" : "light");

    els.themeToggle.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });
  }

  /* ── Editorial Slot Rhythm Calculator ──────────────────────────────────── */
  function pickEditorialSlot(work, index) {
    if (work.orientation === "portrait") {
      const cycle = index % 3;
      if (cycle === 0) return "slot-left";
      if (cycle === 1) return "slot-right";
      return "slot-center-portrait";
    }
    const cycle = index % 4;
    if (cycle === 0) return "slot-wide";
    if (cycle === 1) return "slot-offset-left";
    if (cycle === 2) return "slot-offset-right";
    return "slot-wide";
  }

  /* ── Render Gallery ────────────────────────────────────────────────────── */
  function renderGallery() {
    state.filtered =
      state.series === "all"
        ? state.works
        : state.works.filter((w) => w.series === state.series);

    els.seriesCaption.textContent = SERIES_DESCRIPTIONS[state.series] || "";
    els.gallery.className = `gallery gallery--${state.view}`;
    els.telemetry.textContent = `PLATE 01 / ${pad2(state.filtered.length)}`;

    if (revealObserver) revealObserver.disconnect();
    if (telemetryObserver) telemetryObserver.disconnect();

    const frag = document.createDocumentFragment();

    state.filtered.forEach((work, idx) => {
      const fig = document.createElement("figure");
      const slotClass = state.view === "editorial" ? pickEditorialSlot(work, idx) : "";
      fig.className = `work-card ${slotClass}`.trim();
      fig.tabIndex = 0;
      fig.dataset.index = String(idx);
      fig.setAttribute("role", "button");
      fig.setAttribute("aria-label", `View ${work.titleEn} (${work.frame})`);

      fig.innerHTML = `
        <div class="work-frame">
          <img
            src="${work.thumb}"
            alt="${work.titleEn} — ${work.titleZh}"
            width="${work.width}"
            height="${work.height}"
            loading="${idx < 4 ? "eager" : "lazy"}"
            decoding="async"
          />
        </div>
        <figcaption class="work-caption">
          <span class="work-code">${work.frame}</span>
          <span class="work-title-wrap">
            <span class="work-title-en">${work.titleEn}</span>
            <span class="work-title-zh">${work.titleZh}</span>
          </span>
        </figcaption>
      `;

      fig.addEventListener("click", () => openLightbox(idx));
      fig.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightbox(idx);
        }
      });

      frag.appendChild(fig);
    });

    els.gallery.replaceChildren(frag);
    setupObservers();
  }

  function setupObservers() {
    const cards = els.gallery.querySelectorAll(".work-card");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced || !("IntersectionObserver" in window)) {
      cards.forEach((c) => c.classList.add("is-visible"));
      return;
    }

    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -40px 0px", threshold: 0.04 }
    );

    telemetryObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.dataset.index) + 1;
            els.telemetry.textContent = `PLATE ${pad2(idx)} / ${pad2(state.filtered.length)}`;
          }
        });
      },
      { threshold: 0.5 }
    );

    cards.forEach((card) => {
      revealObserver.observe(card);
      telemetryObserver.observe(card);
    });
  }

  /* ── Fullscreen Optical Lightbox ───────────────────────────────────────── */
  function preloadAdjacent(idx) {
    const total = state.filtered.length;
    if (total < 2) return;
    [(idx + 1) % total, (idx - 1 + total) % total].forEach((i) => {
      const img = new Image();
      img.src = state.filtered[i].full;
    });
  }

  function showLightboxFrame(idx) {
    const total = state.filtered.length;
    if (!total) return;
    state.lightboxIndex = ((idx % total) + total) % total;
    const work = state.filtered[state.lightboxIndex];

    els.lbImg.src = work.full;
    els.lbImg.alt = `${work.titleEn} — ${work.titleZh}`;
    els.lbCode.textContent = work.frame;
    els.lbSeries.textContent = work.series.toUpperCase();
    els.lbCounter.textContent = `${pad2(state.lightboxIndex + 1)} / ${pad2(total)}`;
    els.lbTitleEn.textContent = work.titleEn;
    els.lbTitleZh.textContent = work.titleZh;
    els.lbDims.textContent = `${work.width} × ${work.height} PX`;

    preloadAdjacent(state.lightboxIndex);
  }

  function openLightbox(idx) {
    showLightboxFrame(idx);
    els.lightbox.classList.add("is-open");
    els.lightbox.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
    els.lbClose.focus({ preventScroll: true });
  }

  function closeLightbox() {
    els.lightbox.classList.remove("is-open");
    els.lightbox.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked");
  }

  function initControls() {
    // Series filter tabs
    document.querySelectorAll(".filter-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.series = btn.dataset.series;
        document.querySelectorAll(".filter-tab").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", String(active));
        });
        renderGallery();
      });
    });

    // Editorial / Index layout switcher
    document.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.view = btn.dataset.view;
        document.querySelectorAll(".seg-btn").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        renderGallery();
      });
    });

    // Hero plate click opens corresponding work
    const openHero = () => {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      const targetId = isDark ? "tyr-40" : "tyr-01";
      let idx = state.filtered.findIndex((w) => w.id === targetId);
      if (idx === -1) {
        state.series = "all";
        document.querySelectorAll(".filter-tab").forEach((b) => {
          const active = b.dataset.series === "all";
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", String(active));
        });
        renderGallery();
        idx = state.filtered.findIndex((w) => w.id === targetId);
      }
      if (idx >= 0) openLightbox(idx);
    };

    els.heroPlate.addEventListener("click", openHero);
    els.heroPlate.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openHero();
      }
    });

    // Lightbox navigation (instant keyboard response)
    els.lbClose.addEventListener("click", closeLightbox);
    els.lbBackdrop.addEventListener("click", closeLightbox);
    els.lbPrev.addEventListener("click", () => showLightboxFrame(state.lightboxIndex - 1));
    els.lbNext.addEventListener("click", () => showLightboxFrame(state.lightboxIndex + 1));

    document.addEventListener("keydown", (e) => {
      if (!els.lightbox.classList.contains("is-open")) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowRight") showLightboxFrame(state.lightboxIndex + 1);
      else if (e.key === "ArrowLeft") showLightboxFrame(state.lightboxIndex - 1);
    });

    // Mobile swipe navigation inside Lightbox
    els.lbStage.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length === 1) state.touchStartX = e.touches[0].clientX;
      },
      { passive: true }
    );
    els.lbStage.addEventListener(
      "touchend",
      (e) => {
        if (!e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - state.touchStartX;
        if (Math.abs(dx) > 48) {
          showLightboxFrame(state.lightboxIndex + (dx < 0 ? 1 : -1));
        }
      },
      { passive: true }
    );
  }

  /* ── Leica M Vintage Rangefinder Cursor (Fine Pointer Desktop Only) ────── */
  function initLeicaCursor() {
    if (!els.leicaCursor) return;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!finePointer.matches) return;

    document.documentElement.classList.add("has-leica-cursor");

    let pulseTimer = null;

    const updateMode = (target) => {
      if (!target || !(target instanceof Element)) return;
      if (target.closest(".work-card, .hero-plate")) {
        els.leicaCursor.dataset.cursor = "photo";
        if (els.leicaTag) els.leicaTag.textContent = "35MM · VIEW";
      } else if (target.closest("a, button, [role='tab']")) {
        els.leicaCursor.dataset.cursor = "action";
      } else if (els.lightbox.classList.contains("is-open")) {
        els.leicaCursor.dataset.cursor = "lightbox";
      } else {
        els.leicaCursor.dataset.cursor = "default";
      }
    };

    document.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
        els.leicaCursor.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
        if (!els.leicaCursor.classList.contains("is-visible")) {
          els.leicaCursor.classList.add("is-visible");
        }
        updateMode(e.target);
      },
      { passive: true }
    );

    document.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      els.leicaCursor.classList.add("is-shutter");
      els.leicaCursor.classList.remove("is-pulse");
      void els.leicaCursor.offsetWidth;
      els.leicaCursor.classList.add("is-pulse");
      clearTimeout(pulseTimer);
      pulseTimer = setTimeout(() => {
        els.leicaCursor.classList.remove("is-pulse");
      }, 300);
    });

    document.addEventListener("pointerup", () => {
      els.leicaCursor.classList.remove("is-shutter");
    });

    document.addEventListener("mouseleave", () => {
      els.leicaCursor.classList.remove("is-visible", "is-shutter");
    });

    window.addEventListener("blur", () => {
      els.leicaCursor.classList.remove("is-visible", "is-shutter");
    });
  }

  async function boot() {
    initTheme();
    initControls();
    initLeicaCursor();
    try {
      const res = await fetch("data/works.json");
      const data = await res.json();
      state.works = data.works || [];

      // Update accurate tab counts
      document.querySelector('[data-count="all"]').textContent = String(state.works.length);
      ["campaign", "athletes", "courtside", "monochrome"].forEach((s) => {
        const el = document.querySelector(`[data-count="${s}"]`);
        if (el) el.textContent = String(state.works.filter((w) => w.series === s).length);
      });

      renderGallery();
    } catch (err) {
      els.gallery.innerHTML = `<p style="font-family:var(--font-mono);color:var(--fg-muted)">ARCHIVE_LOAD_ERROR: ${err.message}</p>`;
    }
  }

  boot();
})();
