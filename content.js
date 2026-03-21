/*
 * Knuspr Clean – Firefox Extension
 *
 * 1. Auto-clicks "Preis pro Einheit aufsteigend" sort button on category pages
 * 2. Disables the dropdown menus (Inspiration, Marken, Rezepte) so they
 *    don't overlay the main content
 */

(function () {
  "use strict";

  const DEBUG = true;
  function dbg(...args) {
    if (DEBUG) console.log("[Knuspr Clean]", ...args);
  }

  // ── 1. Disable nav hover/click menus ────────────────────────────────────────

  function disableNavMenus() {
    const selectors = [
      '[data-test="navigation-tab-INSPIRATION"]',
      '[data-test="navigation-tab-BRANDS"]',
      '[data-test="navigation-tab-RECIPES"]',
    ];

    for (const sel of selectors) {
      document.querySelectorAll(sel).forEach((btn) => {
        if (btn.dataset.knusprCleaned) return;
        btn.dataset.knusprCleaned = "true";

        btn.addEventListener("click", (e) => { e.stopPropagation(); e.preventDefault(); }, true);
        btn.addEventListener("mouseenter", (e) => { e.stopPropagation(); }, true);
        btn.addEventListener("mouseover", (e) => { e.stopPropagation(); }, true);
        btn.addEventListener("pointerenter", (e) => { e.stopPropagation(); }, true);
        btn.addEventListener("pointerover", (e) => { e.stopPropagation(); }, true);
        btn.addEventListener("focusin", (e) => { e.stopPropagation(); }, true);
        btn.addEventListener("focus", (e) => { btn.blur(); }, true);

        btn.style.pointerEvents = "none";
        btn.style.cursor = "default";
      });
    }

    document.querySelectorAll('nav[data-test="header-tabs"] div.absolute').forEach((div) => {
      if (div.classList.contains("top-full") || div.className.includes("top-full")) {
        div.style.display = "none";
      }
    });
  }

  // ── 2. Auto-select "Preis pro Einheit aufsteigend" ──────────────────────────

  function debugSortState() {
    const tabBtn = document.querySelector('[data-test="sorting-tab-unit-price-asc"]');
    const dropdownItem = document.querySelector('[data-test-value="unit-price-asc"]');
    const dropdownTrigger = document.querySelector('[data-test="dropdown-button"]');
    const sortingDropdown = document.querySelector('[data-test="sortingDropdown"]');
    dbg("Sort state:", {
      tabBtn: !!tabBtn,
      dropdownItem: !!dropdownItem,
      dropdownTrigger: dropdownTrigger ? dropdownTrigger.getAttribute("aria-label") : null,
      sortingDropdown: !!sortingDropdown,
    });
  }

  function findSortDropdownTrigger() {
    // The "Sortieren" button that opens the sort dropdown
    // It has data-test="dropdown-button" and contains sort icon or "Sortieren" text
    const candidates = document.querySelectorAll('[data-test="dropdown-button"]');
    for (const btn of candidates) {
      const label = btn.getAttribute("aria-label") || btn.textContent || "";
      if (label.includes("Sortieren") || label.includes("Preis") || label.includes("Empfohlen") || btn.querySelector('[data-test="IconSort"]')) {
        return btn;
      }
    }
    // Also try the sortingDropdown variant
    return document.querySelector('[data-test="sortingDropdown"]');
  }

  function findSortOption() {
    // Tab variant
    const tab = document.querySelector('[data-test="sorting-tab-unit-price-asc"]');
    if (tab) return tab;
    // Dropdown item variant
    return document.querySelector('[data-test-value="unit-price-asc"]');
  }

  function isSortAlreadyCorrect() {
    // Check if the dropdown trigger's aria-label already says unit price
    const trigger = findSortDropdownTrigger();
    if (trigger) {
      const label = trigger.getAttribute("aria-label") || "";
      if (label.includes("Einheit")) return true;
    }
    // Check tab variant
    const tab = document.querySelector('[data-test="sorting-tab-unit-price-asc"]');
    if (tab) {
      if (tab.getAttribute("aria-pressed") === "true") return true;
      if (tab.getAttribute("data-state") === "active") return true;
      const bg = window.getComputedStyle(tab).backgroundColor;
      if (bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") return true;
    }
    return false;
  }

  // State machine for the sort click sequence
  // STEP 1: open dropdown (if dropdown variant)
  // STEP 2: click the unit-price-asc option
  // STEP 3: verify it took effect
  let sortStep = 0; // 0 = need to start, 1 = dropdown opened waiting for option, 2 = done

  function clickUnitPriceSort() {
    // Already correct?
    if (isSortAlreadyCorrect()) {
      dbg(`Retry #${sortRetries}: Sort already set to unit price`);
      return true;
    }

    // Can we find the option directly? (tab variant or dropdown already open)
    const option = findSortOption();
    if (option) {
      dbg(`Retry #${sortRetries}: Found sort option, clicking it`, {
        dataTest: option.getAttribute("data-test"),
        dataTestValue: option.getAttribute("data-test-value"),
      });
      option.click();
      sortStep = 2;
      // Don't return true yet — verify on next pass
      return false;
    }

    // Need to open the dropdown first
    if (sortStep === 0) {
      const trigger = findSortDropdownTrigger();
      if (trigger) {
        dbg(`Retry #${sortRetries}: Opening sort dropdown`, {
          ariaLabel: trigger.getAttribute("aria-label"),
        });
        trigger.click();
        sortStep = 1;
        return false;
      }
      dbg(`Retry #${sortRetries}: No sort UI found yet`);
      return false;
    }

    // Waiting for dropdown to open
    if (sortStep === 1) {
      dbg(`Retry #${sortRetries}: Waiting for dropdown option to appear`);
      return false;
    }

    // Step 2: we clicked, waiting for confirmation
    dbg(`Retry #${sortRetries}: Waiting for sort to take effect`);
    return false;
  }

  // ── Observe DOM for dynamic content (SPA) ──────────────────────────────────

  let sortDone = false;
  let sortRetries = 0;
  const MAX_SORT_RETRIES = 50;

  function onMutation() {
    disableNavMenus();
    if (!sortDone && sortRetries < MAX_SORT_RETRIES) {
      sortRetries++;
      if (sortRetries % 5 === 1) debugSortState();
      sortDone = clickUnitPriceSort();
      if (sortDone) dbg("Sort confirmed active, stopping retries.");
      if (sortRetries >= MAX_SORT_RETRIES) {
        dbg("MAX RETRIES reached, giving up. Final state:");
        debugSortState();
      }
    }
  }

  // Run once immediately
  dbg("Extension loaded, URL:", location.href);
  onMutation();

  // Observe for SPA navigation / lazy-loaded content
  const observer = new MutationObserver(onMutation);
  observer.observe(document.body, { childList: true, subtree: true });

  // Also retry on a timer in case the button appears after initial mutations settle
  const retryInterval = setInterval(() => {
    if (sortDone || sortRetries >= MAX_SORT_RETRIES) {
      clearInterval(retryInterval);
      return;
    }
    onMutation();
  }, 500);

  // Re-enable sort clicking on SPA navigation (URL changes)
  function onNavigate() {
    sortDone = false;
    sortRetries = 0;
    sortStep = 0;
    dbg("Navigation detected, URL:", location.href);
    for (const delay of [300, 600, 1000, 2000, 3000]) {
      setTimeout(onMutation, delay);
    }
  }

  // Method 1: intercept history API
  const origPushState = history.pushState;
  const origReplaceState = history.replaceState;
  history.pushState = function () {
    origPushState.apply(this, arguments);
    onNavigate();
  };
  history.replaceState = function () {
    origReplaceState.apply(this, arguments);
    onNavigate();
  };
  window.addEventListener("popstate", onNavigate);

  // Method 2: poll for URL changes (catches all SPA navigation reliably)
  let lastUrl = location.href;
  setInterval(() => {
    if (location.href !== lastUrl) {
      dbg("URL change detected (poll):", lastUrl, "→", location.href);
      lastUrl = location.href;
      onNavigate();
    }
  }, 300);
})();
