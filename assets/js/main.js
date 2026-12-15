/**
 * Interactive Homepage & Shared UI Behaviors — Shivanjali Wellness
 * Pure Vanilla JavaScript (ES6+), progressive enhancement, reduced-motion safe.
 */
(() => {
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (!prefersReducedMotion) {
    document.documentElement.classList.add("js-ready");
  }

  function initNavigationToggle() {
    const navToggle = document.querySelector("[data-nav-toggle]");
    const navPanel = document.querySelector("[data-nav-panel]");

    if (!navToggle || !navPanel || navToggle.dataset.bound === "true") return;
    navToggle.dataset.bound = "true";

    const closeNav = (restoreFocus = false) => {
      navToggle.setAttribute("aria-expanded", "false");
      navPanel.setAttribute("data-open", "false");
      if (restoreFocus) navToggle.focus();
    };

    navToggle.addEventListener("click", () => {
      const isExpanded = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!isExpanded));
      navPanel.setAttribute("data-open", String(!isExpanded));
    });

    navPanel.addEventListener("click", (event) => {
      if (event.target.closest("a") && window.innerWidth < 1152) {
        closeNav(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (
        event.key === "Escape" &&
        navToggle.getAttribute("aria-expanded") === "true"
      ) {
        closeNav(true);
      }
    });

    window.addEventListener("resize", () => {
      if (
        window.innerWidth >= 1152 &&
        navToggle.getAttribute("aria-expanded") === "true"
      ) {
        closeNav(false);
      }
    });
  }

  function initStickyHeader() {
    const header = document.querySelector("[data-sticky-header]");
    if (!header || header.dataset.bound === "true") return;
    header.dataset.bound = "true";

    const updateHeaderState = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    };

    updateHeaderState();
    window.addEventListener("scroll", updateHeaderState, { passive: true });
  }

  function initServiceFilters() {
    const buttons = Array.from(document.querySelectorAll("[data-service-filter]"));
    const cards = Array.from(document.querySelectorAll("[data-audience]"));
    if (!buttons.length || !cards.length) return;

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const filter = btn.getAttribute("data-service-filter");

        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });

        cards.forEach((card) => {
          const audience = card.getAttribute("data-audience");
          const shouldShow = filter === "all" || audience === filter;
          card.hidden = !shouldShow;
        });
      });
    });
  }

  function initInquiryContext() {
    const triggers = document.querySelectorAll("[data-inquiry-select]");
    const banner = document.querySelector("[data-inquiry-banner]");
    const topicEl = document.querySelector("[data-inquiry-topic]");

    if (banner && topicEl) {
      const params = new URLSearchParams(window.location.search);
      const urlTopic = params.get("topic");
      if (urlTopic) {
        topicEl.textContent = urlTopic;
        banner.hidden = false;
      }
    }

    if (!triggers.length || !banner || !topicEl) return;

    triggers.forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const topic = trigger.getAttribute("data-inquiry-select");
        if (!topic) return;
        topicEl.textContent = topic;
        banner.hidden = false;
      });
    });
  }

  function initMailtoComposer() {
    const composer = document.querySelector("[data-mailto-composer]");
    if (!composer) return;

    const nameInput = composer.querySelector("[data-composer-name]");
    const topicSelect = composer.querySelector("[data-composer-topic]");
    const noteInput = composer.querySelector("[data-composer-note]");
    const sendLink = composer.querySelector("[data-composer-submit]");
    const recipient = composer.getAttribute("data-recipient") || "shivanjaliwellness@gmail.com";

    const params = new URLSearchParams(window.location.search);
    const urlTopic = params.get("topic");
    if (urlTopic && topicSelect) {
      const match = Array.from(topicSelect.options).find(
        (opt) => opt.value.toLowerCase() === urlTopic.toLowerCase()
      );
      if (match) topicSelect.value = match.value;
    }

    const updateMailto = () => {
      const topic = topicSelect ? topicSelect.value : "General Enquiry";
      const name = nameInput ? nameInput.value.trim() : "";
      const note = noteInput ? noteInput.value.trim() : "";
      const subject = `Shivanjali Wellness Enquiry — ${topic}`;
      const lines = [
        "Hello Shivanjali Wellness (Iscon Branch),",
        "",
        `Service / Topic: ${topic}`,
        name ? `Name: ${name}` : null,
        note ? `Message: ${note}` : null,
      ].filter((line) => line !== null);

      sendLink.href = `mailto:${recipient}?subject=${encodeURIComponent(
        subject
      )}&body=${encodeURIComponent(lines.join("\n"))}`;
    };

    [nameInput, topicSelect, noteInput].forEach((el) => {
      if (el) el.addEventListener("input", updateMailto);
      if (el) el.addEventListener("change", updateMailto);
    });

    updateMailto();
  }

  function initScrollReveal() {
    const items = Array.from(document.querySelectorAll(".reveal-on-scroll"));
    if (!items.length) return;

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: "40px 0px 80px 0px" }
    );

    items.forEach((el) => observer.observe(el));
  }

  function initGalleryLightbox() {
    const items = Array.from(document.querySelectorAll("[data-gallery-item]"));
    const modal = document.getElementById("gallery-lightbox");
    if (!items.length || !modal) return;

    const imgEl = modal.querySelector("[data-lightbox-img]");
    const webpSource = modal.querySelector("[data-lightbox-webp]");
    const captionEl = modal.querySelector("[data-lightbox-caption]");
    const closeEls = modal.querySelectorAll("[data-lightbox-close]");
    const prevBtn = modal.querySelector("[data-lightbox-prev]");
    const nextBtn = modal.querySelector("[data-lightbox-next]");
    const closeBtn = modal.querySelector(".lightbox__close");

    const focusables = [closeBtn, prevBtn, nextBtn].filter(Boolean);
    const backgroundRegions = [
      document.querySelector('[data-component="header"]'),
      document.getElementById("main-content"),
      document.querySelector('[data-component="footer"]'),
    ].filter(Boolean);

    let currentIndex = 0;
    let lastTrigger = null;

    function setBackgroundInert(isInert) {
      backgroundRegions.forEach((region) => {
        if ("inert" in region) {
          region.inert = isInert;
        }
        if (isInert) {
          region.setAttribute("aria-hidden", "true");
        } else {
          region.removeAttribute("aria-hidden");
        }
      });
    }

    function showSlide(index) {
      currentIndex = (index + items.length) % items.length;
      const item = items[currentIndex];
      const jpgSrc = item.getAttribute("data-gallery-src") || "";
      if (webpSource && jpgSrc) {
        webpSource.srcset = jpgSrc.replace(
          "/assets/images/",
          "/assets/images/webp/"
        ).replace(/\.jpg$/i, ".webp");
      }
      imgEl.src = jpgSrc;
      imgEl.alt = item.getAttribute("data-gallery-alt") || "";
      captionEl.textContent = item.getAttribute("data-gallery-caption") || "";
    }

    function openModal(index, trigger) {
      lastTrigger = trigger;
      showSlide(index);
      modal.hidden = false;
      setBackgroundInert(true);
      document.body.style.overflow = "hidden";
      if (closeBtn) closeBtn.focus();
    }

    function closeModal() {
      modal.hidden = true;
      setBackgroundInert(false);
      if (webpSource) webpSource.removeAttribute("srcset");
      imgEl.removeAttribute("src");
      imgEl.alt = "";
      document.body.style.overflow = "";
      if (lastTrigger) lastTrigger.focus();
    }

    items.forEach((item, index) => {
      item.addEventListener("click", () => openModal(index, item));
    });

    closeEls.forEach((el) => el.addEventListener("click", closeModal));
    if (prevBtn) prevBtn.addEventListener("click", () => showSlide(currentIndex - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => showSlide(currentIndex + 1));

    document.addEventListener("keydown", (event) => {
      if (modal.hidden) return;
      if (event.key === "Escape") closeModal();
      if (event.key === "ArrowLeft") showSlide(currentIndex - 1);
      if (event.key === "ArrowRight") showSlide(currentIndex + 1);
      if (event.key === "Tab" && focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }

  function initBackToTop() {
    document.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-back-to-top]");
      if (!btn) return;
      event.preventDefault();
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    });
  }

  function initAll() {
    initNavigationToggle();
    initStickyHeader();
  }

  document.addEventListener("components:ready", initAll);
  document.addEventListener("DOMContentLoaded", () => {
    initAll();
    initServiceFilters();
    initInquiryContext();
    initMailtoComposer();
    initScrollReveal();
    initGalleryLightbox();
    initBackToTop();
  });
})();
