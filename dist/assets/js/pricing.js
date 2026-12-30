/**
 * Verified Pricing Catalogue, Packages & Membership Renderer — Shivanjali Wellness
 * Pure Vanilla JavaScript (ES6+), DOM API only (no HTML string interpolation).
 */
(() => {
  const inrFormatter = new Intl.NumberFormat("en-IN");
  let contactConfig = null;

  function formatInr(amount) {
    if (typeof amount !== "number" || !Number.isFinite(amount)) return "";
    return `₹${inrFormatter.format(amount)}`;
  }

  async function fetchJson(url) {
    try {
      const response = await fetch(url);
      if (!response.ok) return null;
      return await response.json();
    } catch (_) {
      return null;
    }
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function enquiryLink(name, variant, price, duration, label = "Enquire") {
    const detail = [variant, duration ? `${duration} minutes` : "", typeof price === "number" ? formatInr(price) : ""].filter(Boolean).join(" — ");
    const message = `Hello Shivanjali Wellness, I am interested in ${name}${detail ? ` (${detail})` : ""}. Please share available appointment timings.`;
    const link = el("a", "pricing-enquiry", label);
    link.setAttribute("aria-label", `Enquire about ${name}${variant ? `, ${variant}` : ""}`);
    const waNumber = contactConfig?.whatsapp?.number;
    const normalized = String(waNumber || "").replace(/\D/g, "");
    if (normalized) {
      link.href = `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "WhatsApp enquiry";
    } else {
      const phone = contactConfig?.phones?.find((item) => item.href)?.href;
      link.href = phone || "/contact/";
      if (label === "Enquire") link.textContent = "Call to enquire";
    }
    return link;
  }

  function renderFallback(container, topic) {
    const box = el("div", "pricing-fallback");
    const p = el(
      "p",
      "pricing-fallback__copy",
      "Please contact our Iscon Branch desk directly for current service schedules and availability."
    );
    const link = el("a", "btn btn--outline btn--sm", "Contact Reception");
    link.href = `/contact/?topic=${encodeURIComponent(topic || "General Enquiry")}`;
    box.append(p, link);
    container.replaceChildren(box);
  }

  function serviceAnchor(item) {
    return `pricing-${String(item.id).replace(/[^a-z0-9_-]/gi, "-")}`;
  }

  function serviceDuration(item) {
    const duration = item.durationMinutes ? `${item.durationMinutes} min` : item.durationLabel;
    return duration === item.variant ? "" : duration;
  }

  function itemDetails(item) {
    return [item.variant, serviceDuration(item), !item.priceLabel && item.priceBasis && item.priceBasis !== "Per service" ? item.priceBasis : ""].filter(Boolean).join(" · ");
  }

  function groupBySubcategory(items) {
    const map = new Map();
    items.forEach((item) => {
      const key = item.subcategory || item.sourceCategory || "Services";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    });
    return Array.from(map.entries());
  }

  function renderSubcategoryGroups(container, items, headingTag = "h3") {
    const groups = groupBySubcategory(items);
    const wrap = el("div", "pricing-groups");

    groups.forEach(([subName, subItems]) => {
      const section = el("section", "pricing-subcategory");
      const categoryKey = subItems[0]?.categoryId || "services";
      section.id = `pricing-subcategory-${categoryKey}-${subName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${serviceAnchor(subItems[0])}`;
      section.appendChild(el(headingTag, "pricing-subcategory__title", subName));
      const tableWrap = el("div", "pricing-table-wrap");
      const table = el("table", "pricing-table");
      const makeHeader = (label, className = "", scope = "col") => {
        const cell = el("th", className, label);
        cell.scope = scope;
        return cell;
      };
      // Sort after setting the section anchor so existing links stay valid.
      subItems.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
      const variants = [...new Set(subItems.map((item) => item.variant).filter(Boolean))];
      const byName = new Map();
      subItems.forEach((item) => {
        if (!item.variant) return;
        if (!byName.has(item.name)) byName.set(item.name, []);
        byName.get(item.name).push(item);
      });
      const pivot = variants.length >= 2 && variants.length <= 5 && byName.size > 0
        && [...byName.values()].every((rows) => rows.length === variants.length && new Set(rows.map((row) => row.variant)).size === variants.length)
        && byName.size * variants.length === subItems.length;
      const head = el("thead");
      const headRow = el("tr");
      const isBleaching = categoryKey === "ladies-salon" && subName === "Bleaching / De-Tan";
      if (isBleaching) headRow.appendChild(makeHeader("Sr. No."));
      headRow.appendChild(makeHeader(isBleaching ? "Service Name" : "Service"));
      if (pivot) variants.forEach((variant) => headRow.appendChild(makeHeader(variant, "pricing-table__price")));
      else {
        if (subItems.some((item) => itemDetails(item))) headRow.appendChild(makeHeader("Details"));
        headRow.appendChild(makeHeader("Price", "pricing-table__price"));
      }
      head.appendChild(headRow);
      const body = el("tbody");
      const addPriceCell = (row, item) => {
        const cell = el("td", "pricing-table__price");
        const amount = el("span", "", item.priceLabel || formatInr(item.price) || "Price on request");
        amount.id = serviceAnchor(item);
        cell.appendChild(amount);
        const detail = [serviceDuration(item), !item.priceLabel && item.priceBasis && item.priceBasis !== "Per service" ? item.priceBasis : "", item.priceNote].filter(Boolean).join(" · ");
        if (detail) cell.appendChild(el("small", "pricing-table__note", detail));
        row.appendChild(cell);
      };
      if (pivot) {
        byName.forEach((options, name) => {
          const row = el("tr");
          row.appendChild(makeHeader(name, "", "row"));
          variants.forEach((variant) => addPriceCell(row, options.find((item) => item.variant === variant)));
          body.appendChild(row);
        });
      } else {
        subItems.forEach((item, index) => {
          const row = el("tr");
          row.id = serviceAnchor(item);
          if (isBleaching) row.appendChild(el("td", "", index + 1));
          const service = makeHeader(item.name, "", "row");
          if (item.priceNote) service.appendChild(el("small", "pricing-table__note", item.priceNote));
          row.appendChild(service);
          if (subItems.some((entry) => itemDetails(entry))) row.appendChild(el("td", "pricing-table__detail", itemDetails(item) || "—"));
          const priceCell = el("td", "pricing-table__price", item.priceLabel || formatInr(item.price) || "Price on request");
          row.appendChild(priceCell);
          body.appendChild(row);
        });
      }
      table.append(head, body);
      tableWrap.appendChild(table);
      section.appendChild(tableWrap);
      wrap.appendChild(section);
    });

    container.replaceChildren(wrap);
  }

  async function initCategoryPricing() {
    const slots = document.querySelectorAll("[data-pricing-category]");
    if (!slots.length) return;

    const data = await fetchJson("/data/services.json");
    slots.forEach((slot) => {
      const catId = slot.getAttribute("data-pricing-category");
      if (!data || !Array.isArray(data.items)) return;

      const items = data.items.filter((item) => item.isActive && item.categoryId === catId);
      if (!items.length) return;

      renderSubcategoryGroups(slot, items);
    });
  }

  async function initFullCatalogue() {
    const slot = document.querySelector("[data-pricing-catalogue]");
    if (!slot) return;

    const data = await fetchJson("/data/services.json");
    if (!data || !Array.isArray(data.items) || !Array.isArray(data.categories)) return;

    const activeItems = data.items.filter((item) => item.isActive);
    const categories = data.categories;

    const controls = el("div", "catalogue-controls");
    const searchWrap = el("div", "catalogue-search");
    const searchLabel = el("label", "catalogue-search__label", "Search Services");
    searchLabel.setAttribute("for", "catalogue-search-input");
    const searchInput = el("input", "catalogue-search__input");
    searchInput.type = "search";
    searchInput.id = "catalogue-search-input";
    searchInput.placeholder = "Filter by name (e.g. Keratin, Shirodhara, Bridal, Cleanup)...";
    searchInput.autocomplete = "off";
    searchWrap.append(searchLabel, searchInput);

    const statusLine = el("p", "catalogue-status", `Showing ${activeItems.length} of ${activeItems.length} services`);

    const catPills = el("div", "filter-bar catalogue-filters");
    catPills.setAttribute("role", "group");
    catPills.setAttribute("aria-label", "Filter full price catalogue by category");

    const resultsHost = el("div", "catalogue-results");

    let selectedCat = "all";
    let query = "";

    const renderCatalogue = () => {
      const q = query.trim().toLowerCase();
      const filtered = activeItems.filter((item) => {
        if (!q && selectedCat !== "all" && item.categoryId !== selectedCat) return false;
        if (!q) return true;
        const haystack = [item.name, item.subcategory, item.variant, item.description, item.sourceCategory]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(q);
      });

      statusLine.textContent = `Showing ${filtered.length} of ${activeItems.length} verified salon & wellness services (INR)`;

      if (!filtered.length) {
        const empty = el("div", "pricing-empty");
        empty.appendChild(
          el("p", "pricing-empty__copy", "No matching services found. Clear your search filter or enquire with our desk.")
        );
        const resetBtn = el("button", "btn btn--outline btn--sm", "Reset Filters");
        resetBtn.type = "button";
        resetBtn.addEventListener("click", () => {
          selectedCat = "all";
          query = "";
          searchInput.value = "";
          syncCatButtons();
          renderCatalogue();
        });
        empty.appendChild(resetBtn);
        resultsHost.replaceChildren(empty);
        return;
      }

      const catBlocks = el("div", "catalogue-blocks");
      categories.forEach((cat) => {
        const catItems = filtered.filter((item) => item.categoryId === cat.id);
        if (!catItems.length) return;

        const section = el("section", "catalogue-category");
        section.id = `catalogue-${cat.id}`;

        const bar = el("div", "catalogue-category__head");
        const titleBox = el("div");
        titleBox.appendChild(el("h3", "catalogue-category__title", cat.name));
        titleBox.appendChild(
          el("span", "catalogue-category__meta", `${catItems.length} services`)
        );
        bar.appendChild(titleBox);

        if (cat.url && !cat.url.includes("#")) {
          const catLink = el("a", "text-link", `View ${cat.name} Page →`);
          catLink.href = cat.url;
          bar.appendChild(catLink);
        }
        bar.appendChild(enquiryLink(cat.name, "", null, null, "Enquire about this category"));

        const innerGroups = el("div");
        renderSubcategoryGroups(innerGroups, catItems, "h4");
        section.append(bar, innerGroups);
        catBlocks.appendChild(section);
      });

      resultsHost.replaceChildren(catBlocks);
    };

    const syncCatButtons = () => {
      catPills.querySelectorAll(".filter-pill").forEach((btn) => {
        const active = btn.dataset.catId === selectedCat;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    };

    const addCatButton = (id, label) => {
      const btn = el("button", `filter-pill${id === "all" ? " is-active" : ""}`, label);
      btn.type = "button";
      btn.dataset.catId = id;
      btn.setAttribute("aria-pressed", String(id === "all"));
      btn.addEventListener("click", () => {
        selectedCat = id;
        syncCatButtons();
        renderCatalogue();
      });
      catPills.appendChild(btn);
    };

    addCatButton("all", `All (${activeItems.length})`);
    categories.forEach((cat) => {
      const count = activeItems.filter((it) => it.categoryId === cat.id).length;
      if (count > 0) addCatButton(cat.id, `${cat.name} (${count})`);
    });

    searchInput.addEventListener("input", () => {
      query = searchInput.value;
      renderCatalogue();
    });

    controls.append(searchWrap, catPills, statusLine);
    slot.replaceChildren(controls, resultsHost);
    renderCatalogue();
  }

  async function initPackagesPricing() {
    const slot = document.querySelector("[data-pricing-packages]");
    if (!slot) return;

    const [pkgData, svcData] = await Promise.all([
      fetchJson("/data/packages.json"),
      fetchJson("/data/services.json"),
    ]);

    if (!pkgData || !Array.isArray(pkgData.items) || !pkgData.items.length) {
      renderFallback(slot, "Packages");
      return;
    }

    const wrap = el("div", "packages-catalogue");
    const grid = el("div", "package-cards-grid");

    pkgData.items
      .filter((pkg) => pkg.isActive)
      .forEach((pkg) => {
        const card = el("article", "package-card");
        const head = el("div", "package-card__head");
        head.appendChild(el("span", "pill-tag pill-tag--subtle", pkg.subcategory || "Package"));
        head.appendChild(el("h3", "package-card__title", pkg.name));

        const priceRow = el("div", "package-card__price-row");
        priceRow.appendChild(el("span", "package-card__price", formatInr(pkg.price)));
        if (pkg.priceBasis) {
          priceRow.appendChild(el("span", "package-card__basis", pkg.priceBasis));
        }

        const listTitle = el("p", "package-card__includes-label", "Included Services:");
        const incList = el("ul", "package-card__includes");
        (pkg.includedServices || []).forEach((inc) => {
          incList.appendChild(el("li", "", inc));
        });

        const footer = el("div", "package-card__footer");
        const cta = enquiryLink(pkg.name, "Package", pkg.price, pkg.durationMinutes, "Enquire Now");
        cta.classList.add("btn", "btn--gradient", "btn--sm", "package-enquiry");
        footer.appendChild(cta);

        card.append(head, priceRow, listTitle, incList, footer);
        grid.appendChild(card);
      });

    wrap.appendChild(grid);

    if (svcData && Array.isArray(svcData.items)) {
      const sittingPackages = svcData.items.filter(
        (item) => item.isActive && item.priceBasis && /^package\s*\(/i.test(item.priceBasis)
      );
      if (sittingPackages.length > 0) {
        const multiBlock = el("div", "packages-multi-block");
        const multiHeader = el("div", "catalogue-category__head");
        const hWrap = el("div");
        hWrap.appendChild(
          el("h3", "catalogue-category__title", "Multi-Sitting Hair & Skin Programs")
        );
        hWrap.appendChild(
          el("span", "catalogue-category__meta", `${sittingPackages.length} sitting options (6 & 8 sittings)`)
        );
        multiHeader.appendChild(hWrap);

        const groupContainer = el("div");
        renderSubcategoryGroups(groupContainer, sittingPackages);
        multiBlock.append(multiHeader, groupContainer);
        wrap.appendChild(multiBlock);
      }
    }

    slot.replaceChildren(wrap);
  }

  async function initMembershipPricing() {
    const slot = document.querySelector("[data-pricing-memberships]");
    if (!slot) return;

    const data = await fetchJson("/data/memberships.json");
    if (!data || !Array.isArray(data.tiers) || !data.tiers.length) {
      renderFallback(slot, "Membership");
      return;
    }

    const wrap = el("div", "membership-catalogue");
    const grid = el("div", "membership-grid");

    data.tiers
      .filter((t) => t.isActive)
      .forEach((tier) => {
        const card = el("article", "membership-card");
        const top = el("div", "membership-card__top");
        top.appendChild(el("h3", "membership-card__name", tier.name));
        const priceBadge = tier.price ? formatInr(tier.price) : tier.priceLabel || "On Request";
        top.appendChild(el("p", "membership-card__price", priceBadge));

        const detailList = el("ul", "membership-card__details");
        if (tier.serviceValue) {
          detailList.appendChild(
            el("li", "", `Service value: ${formatInr(tier.serviceValue)}`)
          );
        }
        if (tier.validity) {
          detailList.appendChild(el("li", "", `Validity: ${tier.validity}`));
        }
        if (!tier.serviceValue && tier.summary) {
          detailList.appendChild(el("li", "", tier.summary));
        }

        const foot = el("div", "membership-card__footer");
        const cta = enquiryLink(tier.name.replace(/\*$/, ""), "Membership", tier.price, null, `Enquire: ${tier.name.replace(/\*$/, "")}`);
        cta.classList.add("btn", tier.price ? "btn--outline" : "btn--gradient", "btn--sm");
        foot.appendChild(cta);

        card.append(top, detailList, foot);
        grid.appendChild(card);
      });

    wrap.appendChild(grid);

    if (Array.isArray(data.giftCards) && data.giftCards.length > 0) {
      data.giftCards
        .filter((gc) => gc.isActive)
        .forEach((gc) => {
          const banner = el("aside", "notice-banner membership-gift-banner");
          const left = el("div");
          left.appendChild(el("span", "pill-tag pill-tag--subtle", "Gifting"));
          left.appendChild(
            el("h3", "notice-banner__title", `${gc.name} — ${gc.priceLabel}`)
          );
          left.appendChild(el("p", "notice-banner__copy", gc.summary));

          const right = el("div");
          const cta = enquiryLink(gc.name, null, null, null, "Enquire About Giftcards");
          cta.className = "btn btn--gradient";
          right.appendChild(cta);

          banner.append(left, right);
          wrap.appendChild(banner);
        });
    }

    wrap.appendChild(
      el(
        "p",
        "membership-footnote",
        "*Terms and conditions apply at Iscon Branch, Bhavnagar. Confirm applicable services upon enrolment."
      )
    );

    slot.replaceChildren(wrap);
  }

  document.addEventListener("DOMContentLoaded", async () => {
    contactConfig = await fetchJson("/data/contact.json");
    initCategoryPricing();
    initFullCatalogue();
    initPackagesPricing();
    initMembershipPricing();
  });
})();
