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

    document.querySelectorAll("[data-bind-phones]").forEach((listEl) => {
      if (!Array.isArray(contact.phones)) return;
      const fragment = document.createDocumentFragment();
      contact.phones.forEach((phone) => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = phone.href;
        a.textContent = phone.display;
        li.appendChild(a);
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

    if (contact.googleMapsUrl) {
      document.querySelectorAll("[data-bind-maps]").forEach((el) => {
        el.href = contact.googleMapsUrl;
      });
    }

    document.querySelectorAll("[data-bind-whatsapp]").forEach((slot) => {
      const link = document.createElement("a");
      link.className = "btn btn--outline whatsapp-cta";

      if (contact.whatsapp && contact.whatsapp.number) {
        const cleanNumber = contact.whatsapp.number.replace(/[^\d]/g, "");
        link.href = `https://wa.me/${cleanNumber}`;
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
    document.querySelectorAll("[data-bind-social]").forEach((listEl) => {
      const fragment = document.createDocumentFragment();
      social.platforms.forEach((platform) => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = platform.url;
        a.textContent = platform.label;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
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
  }

  document.addEventListener("DOMContentLoaded", initComponents);
})();
