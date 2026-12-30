/**
 * Shared HTML Component Loader & Data Binder — Shivanjali Wellness
 * Loads /components/*.html fragments via native fetch() and binds /data/*.json.
 * Requires an HTTP server (file:// protocol blocks fetch in modern browsers).
 */
(() => {
  const MAX_NESTING_DEPTH = 4;

  async function fetchText(url) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} loading ${url}`);
    }
    return response.text();
  }

  async function fetchJson(url) {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        return null;
      }
      return await response.json();
    } catch {
      return null;
    }
  }

  function renderFallback(slot, name) {
    const notice = document.createElement("div");
    notice.className = "component-fallback";
    notice.textContent =
      window.location.protocol === "file:"
        ? `Component "${name}" requires an HTTP server. Run "node scripts/serve.mjs" to preview locally.`
        : `Unable to load "${name}" component.`;
    slot.replaceChildren(notice);
  }

  async function hydrateComponentSlots(root = document, depth = 0) {
    if (depth >= MAX_NESTING_DEPTH) return;

    const slots = Array.from(root.querySelectorAll("[data-component]"));
    if (slots.length === 0) return;

    await Promise.all(
      slots.map(async (slot) => {
        const name = slot.getAttribute("data-component");
        if (!name || !/^[a-z0-9-]+$/.test(name) || slot.dataset.loaded === "true") {
          return;
        }

        try {
          const html = await fetchText(`/components/${name}.html`);
          const template = document.createElement("template");
          template.innerHTML = html;
          slot.replaceChildren(template.content);
          slot.dataset.loaded = "true";
          await hydrateComponentSlots(slot, depth + 1);
        } catch {
          renderFallback(slot, name);
        }
      })
    );
  }

  function bindText(selector, value) {
    if (!value) return;
    document.querySelectorAll(selector).forEach((el) => {
      el.textContent = value;
    });
  }

  function bindNavigation(navigation) {
    if (!navigation) return;
    const currentPath = window.location.pathname;

    document.querySelectorAll("[data-bind-nav]").forEach((listEl) => {
      const groupKey = listEl.getAttribute("data-bind-nav");
      const items = navigation[groupKey];
      if (!Array.isArray(items)) return;

      const isPrimary = groupKey === "primary";
      const fragment = document.createDocumentFragment();

      items.forEach((item) => {
        const li = document.createElement("li");
        if (isPrimary) li.className = "site-nav__item";

        const a = document.createElement("a");
        a.href = item.url;
        a.textContent = item.label;
        if (isPrimary) a.className = "site-nav__link";

        if (
          currentPath === item.url ||
          (currentPath === "/index.html" && item.url === "/")
        ) {
          a.setAttribute("aria-current", "page");
        }

        li.appendChild(a);
        fragment.appendChild(li);
      });

      listEl.replaceChildren(fragment);
    });
  }

  function bindContact(contact) {
    if (!contact) return;

    bindText('[data-bind="branch"]', contact.branch);
    if (contact.address && contact.address.full) {
      bindText('[data-bind="addressFull"]', contact.address.full);
    }

    const primary = String(contact.whatsapp?.number || "").replace(/\D/g, "");
    const secondary = String(contact.whatsapp?.secondaryNumber || "").replace(/\D/g, "");
    if (primary) {
      const chat = `https://wa.me/${primary}`;
      const composer = document.querySelector("[data-whatsapp-composer]");
      if (composer) composer.action = chat;
      document.querySelectorAll('[data-book-appointment], a[href^="/contact/?topic="]').forEach((link) => {
        const topic = new URL(link.href).searchParams.get("topic");
        const message = topic
          ? `Hello Shivanjali Wellness, I would like to enquire about ${topic}.`
          : "Hello Shivanjali Wellness, I would like to book an appointment.";
        link.href = `${chat}?text=${encodeURIComponent(message)}`;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      });
    }

    document.querySelectorAll("[data-bind-phones]").forEach((listEl) => {
      if (!Array.isArray(contact.phones)) return;
      const fragment = document.createDocumentFragment();
      contact.phones.forEach((phone) => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = phone.href;
        a.textContent = phone.display;
        li.appendChild(a);
        const number = phone.href.replace(/\D/g, "");
        if (number && (number === primary || number === secondary)) {
          const chat = document.createElement("a");
          chat.href = `https://wa.me/${number}`;
          chat.target = "_blank";
          chat.rel = "noopener noreferrer";
          chat.textContent = "WhatsApp";
          chat.setAttribute("aria-label", `WhatsApp ${phone.display}`);
          li.append(" · ", chat);
        }
        fragment.appendChild(li);
      });
      listEl.replaceChildren(fragment);
    });

    if (contact.email) {
      document.querySelectorAll("[data-bind-email]").forEach((el) => {
        el.href = `mailto:${contact.email}`;
        el.textContent = contact.email;
      });
    }

    if (contact.hours?.status === "CONFIRMED" && Array.isArray(contact.hours.days)
      && ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].every((day) => contact.hours.days.includes(day))) {
      const formatTime = (value) => {
        const match = /^(\d{2}):(\d{2})$/.exec(value || "");
        if (!match) return "";
        const hour = Number(match[1]);
        const minute = Number(match[2]);
        if (hour > 23 || minute > 59) return "";
        return `${hour % 12 || 12}:${match[2]} ${hour < 12 ? "AM" : "PM"}`;
      };
      const opens = formatTime(contact.hours.opens);
      const closes = formatTime(contact.hours.closes);
      if (opens && closes) {
        document.querySelectorAll("[data-bind-hours]").forEach((el) => {
          el.textContent = `Open Daily\n${opens} – ${closes}`;
        });
      }
    }

    if (contact.googleMapsUrl) {
      document.querySelectorAll("[data-bind-maps]").forEach((el) => {
        el.href = contact.googleMapsUrl;
      });
    }

    document.querySelectorAll("[data-bind-whatsapp]").forEach((slot) => {
      const link = document.createElement("a");
      link.className = "btn btn--outline whatsapp-cta";

      if (primary) {
        link.href = `https://wa.me/${primary}`;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "WhatsApp Inquiry";
      } else if (Array.isArray(contact.phones) && contact.phones[0]) {
        link.href = contact.phones[0].href;
        link.textContent = `Call ${contact.phones[0].display}`;
      } else {
        return;
      }

      slot.replaceChildren(link);
    });
  }

  function bindSocial(social) {
    if (!social || !Array.isArray(social.platforms)) return;
    const ns = "http://www.w3.org/2000/svg";
    document.querySelectorAll("[data-bind-social]").forEach((listEl) => {
      const fragment = document.createDocumentFragment();
      social.platforms.forEach((platform) => {
        if (platform.id === "x" && listEl.closest("footer")) return;
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = platform.url;
        a.setAttribute("aria-label", platform.label);
        a.title = platform.label;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");
        const path = document.createElementNS(ns, "path");
        const icons = {
          instagram: "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7Zm5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.5-3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z",
          facebook: "M13.5 22v-9h3l.5-3h-3.5V8c0-.9.3-1.5 1.7-1.5H17V3.8c-.7-.1-1.5-.2-2.4-.2-2.6 0-4.4 1.6-4.4 4.5V10H7.5v3h2.7v9h3.3Z",
          youtube: "M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.7 15.5v-7l6.1 3.5-6.1 3.5Z",
          x: "M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.8 5.7 22H2.5l7.3-8.4L1.8 2h6.4l4.5 6.7L18.9 2Zm-1.1 18h1.7L7.3 3.9H5.5L17.8 20Z",
        };
        path.setAttribute("d", icons[platform.id] || icons.instagram);
        svg.appendChild(path);
        a.appendChild(svg);
        const text = document.createElement("span");
        text.className = "sr-only";
        text.textContent = platform.label;
        a.appendChild(text);
        li.appendChild(a);
        fragment.appendChild(li);
      });
      listEl.replaceChildren(fragment);
    });
  }

  function bindBreadcrumbs() {
    document.querySelectorAll("[data-bind-breadcrumbs]").forEach((listEl) => {
      const host = listEl.closest("[data-breadcrumbs]");
      const raw = host ? host.getAttribute("data-breadcrumbs") : "";
      let trail = [];

      if (raw) {
        try {
          trail = JSON.parse(raw);
        } catch {
          trail = [];
        }
      } else {
        const currentTitle = document.body.getAttribute("data-page-title");
        trail = [{ label: "Home", url: "/" }];
        if (currentTitle) {
          trail.push({ label: currentTitle, url: null });
        }
      }

      const fragment = document.createDocumentFragment();
      trail.forEach((crumb, idx) => {
        const li = document.createElement("li");
        const isLast = idx === trail.length - 1;

        if (!isLast && crumb.url) {
          const a = document.createElement("a");
          a.href = crumb.url;
          a.textContent = crumb.label;
          li.appendChild(a);
          li.appendChild(document.createTextNode(" /"));
        } else {
          const span = document.createElement("span");
          span.setAttribute("aria-current", "page");
          span.textContent = crumb.label;
          li.appendChild(span);
        }

        fragment.appendChild(li);
      });

      listEl.replaceChildren(fragment);
    });
  }

  async function loadMapIfMissing() {
    // The production build already includes the location section.
    const main = document.querySelector("main");
    if (!main || main.querySelector(".location-section__map") || !document.querySelector('link[rel="canonical"]')) return;
    const template = document.createElement("template");
    template.innerHTML = await fetchText("/components/location-section.html");
    const map = template.content.querySelector(".location-section__map");
    if (!map) return;
    const container = document.createElement("div");
    container.className = "container section";
    container.appendChild(map);
    main.appendChild(container);
  }

  async function initComponents() {
    await hydrateComponentSlots(document);

    const [site, contact, social, navigation] = await Promise.all([
      fetchJson("/data/site.json"),
      fetchJson("/data/contact.json"),
      fetchJson("/data/social.json"),
      fetchJson("/data/navigation.json"),
    ]);

    if (site) {
      bindText('[data-bind="brandName"]', site.brandName);
      bindText('[data-bind="branch"]', site.branch);
      bindText(
        '[data-bind="brandTagline"]',
        `${site.positioning} — ${site.branch}`
      );
      if (site.logo && site.logo.src) {
        const logoImgs = document.querySelectorAll(".site-brand__logo, .site-footer__logo");
        logoImgs.forEach((img) => {
          if (img.getAttribute("src") !== site.logo.src) {
            img.src = site.logo.src;
          }
          if (site.logo.alt) img.alt = site.logo.alt;
        });
      }
    }

    bindText('[data-bind="year"]', String(new Date().getFullYear()));
    bindNavigation(navigation);
    bindContact(contact);
    bindSocial(social);
    bindBreadcrumbs();

    document.dispatchEvent(new CustomEvent("components:ready"));
    loadMapIfMissing().catch((error) => console.warn("Unable to load the location map.", error));
  }

  document.addEventListener("DOMContentLoaded", initComponents);
})();
