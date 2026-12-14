"use strict";

/*
|--------------------------------------------------------------------------
| NEXUS MARKETPLACE
|--------------------------------------------------------------------------
|
| This version provides:
| - Search by location.
| - Accommodation-type filtering.
| - Maximum annual rent filtering.
| - Price sorting.
| - Responsive navigation.
| - Preview-only favorites stored locally.
| - Clear distinction between previews and real listings.
|
| IMPORTANT:
| Sample listings are not real accommodation offers.
| They do not consume tokens and cannot unlock private information.
|
| Live marketplace requirements:
| - Fetch only approved and available listings.
| - Verify property status on the server.
| - Read the authenticated user's token balance securely.
| - Verify unlocks and deduct tokens atomically on the server.
| - Make repeat unlocks of the same property free.
| - Reveal private property information only after authorization.
|--------------------------------------------------------------------------
*/

document.addEventListener("DOMContentLoaded", () => {
  initializeYear();
  initializeNavigation();
  initializeSearch();
  initializeFilters();
  initializeSorting();
  initializeFavorites();
  initializeClearFilters();
  initializePreviewNotice();
});


/*
|--------------------------------------------------------------------------
| YEAR
|--------------------------------------------------------------------------
*/

function initializeYear() {
  const year = new Date().getFullYear();

  document.querySelectorAll("[data-current-year]").forEach((element) => {
    element.textContent = year;
  });
}


/*
|--------------------------------------------------------------------------
| NAVIGATION
|--------------------------------------------------------------------------
*/

function initializeNavigation() {
  const menuToggle = document.getElementById("menu-toggle");
  const navLinks = document.getElementById("nav-links");
  const navActions = document.getElementById("nav-actions");

  if (!menuToggle || !navLinks) {
    return;
  }

  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");

    menuToggle.setAttribute("aria-expanded", String(isOpen));

    menuToggle.setAttribute(
      "aria-label",
      isOpen ? "Close navigation" : "Open navigation"
    );

    const icon = menuToggle.querySelector("i");

    if (icon) {
      icon.classList.toggle("fa-bars", !isOpen);
      icon.classList.toggle("fa-xmark", isOpen);
    }

    if (navActions && window.innerWidth <= 780) {
      navActions.classList.toggle("mobile-open", isOpen);
    }
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMobileNavigation);
  });

  if (navActions) {
    navActions.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMobileNavigation);
    });
  }

  document.addEventListener("click", (event) => {
    if (window.innerWidth > 780) {
      return;
    }

    const insideNav = navLinks.contains(event.target);
    const insideButton = menuToggle.contains(event.target);
    const insideActions = navActions && navActions.contains(event.target);

    if (!insideNav && !insideButton && !insideActions) {
      closeMobileNavigation();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 780) {
      closeMobileNavigation();
    }
  });

  function closeMobileNavigation() {
    navLinks.classList.remove("open");

    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");

    const icon = menuToggle.querySelector("i");

    if (icon) {
      icon.classList.remove("fa-xmark");
      icon.classList.add("fa-bars");
    }

    if (navActions) {
      navActions.classList.remove("mobile-open");
    }
  }
}


/*
|--------------------------------------------------------------------------
| PROPERTY ELEMENTS
|--------------------------------------------------------------------------
*/

function getPropertyCards() {
  return Array.from(
    document.querySelectorAll("#property-grid .property-card")
  );
}


/*
|--------------------------------------------------------------------------
| SEARCH, FILTERS AND SORTING
|--------------------------------------------------------------------------
*/

let activeTypeFilter = "all";

function initializeSearch() {
  const searchForm = document.getElementById("search-form");

  if (!searchForm) {
    return;
  }

  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    applyMarketplaceFilters();
  });

  const locationInput = document.getElementById("search-location");
  const typeSelect = document.getElementById("property-type");
  const priceInput = document.getElementById("max-price");

  if (locationInput) {
    locationInput.addEventListener("input", applyMarketplaceFilters);
  }

  if (typeSelect) {
    typeSelect.addEventListener("change", () => {
      activeTypeFilter = typeSelect.value || "all";
      updateFilterChipStates();
      applyMarketplaceFilters();
    });
  }

  if (priceInput) {
    priceInput.addEventListener("input", applyMarketplaceFilters);
  }
}


function initializeFilters() {
  const filterButtons = document.querySelectorAll("[data-filter]");
  const typeSelect = document.getElementById("property-type");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeTypeFilter = button.dataset.filter || "all";

      if (typeSelect) {
        typeSelect.value =
          activeTypeFilter === "all" ? "" : activeTypeFilter;
      }

      updateFilterChipStates();
      applyMarketplaceFilters();
    });
  });
}


function updateFilterChipStates() {
  document.querySelectorAll("[data-filter]").forEach((button) => {
    const isActive = button.dataset.filter === activeTypeFilter;

    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}


function initializeSorting() {
  const sortSelect = document.getElementById("sort-by");

  if (!sortSelect) {
    return;
  }

  sortSelect.addEventListener("change", () => {
    sortPropertyCards();
    applyMarketplaceFilters();
  });
}


function applyMarketplaceFilters() {
  const locationInput = document.getElementById("search-location");
  const typeSelect = document.getElementById("property-type");
  const priceInput = document.getElementById("max-price");

  const searchLocation = normalizeText(locationInput?.value || "");

  const selectedType =
    typeSelect?.value || activeTypeFilter || "all";

  const maxPriceValue = priceInput?.value.trim() || "";

  const maxPrice =
    maxPriceValue === "" ? null : Number(maxPriceValue);

  const cards = getPropertyCards();

  let visibleCount = 0;

  cards.forEach((card) => {
    const location = normalizeText(card.dataset.location || "");
    const type = card.dataset.type || "";
    const price = Number(card.dataset.price || 0);

    const matchesLocation =
      !searchLocation || location.includes(searchLocation);

    const matchesType =
      selectedType === "all" || type === selectedType;

    const matchesPrice =
      maxPrice === null ||
      (
        Number.isFinite(maxPrice) &&
        maxPrice >= 0 &&
        price <= maxPrice
      );

    const matches =
      matchesLocation && matchesType && matchesPrice;

    card.hidden = !matches;

    if (matches) {
      visibleCount += 1;
    }
  });

  updateResultsDescription(visibleCount, cards.length);
  updateEmptyState(visibleCount);
}


function normalizeText(value) {
  return String(value)
    .trim()
    .toLowerCase();
}


function updateResultsDescription(visibleCount, totalCount) {
  const description = document.getElementById("results-description");

  if (!description) {
    return;
  }

  description.textContent =
    `Showing ${visibleCount} of ${totalCount} preview listings.`;
}


function updateEmptyState(visibleCount) {
  const emptyState = document.getElementById("empty-state");
  const propertyGrid = document.getElementById("property-grid");

  if (!emptyState || !propertyGrid) {
    return;
  }

  emptyState.hidden = visibleCount > 0;
  propertyGrid.hidden = visibleCount === 0;
}


function sortPropertyCards() {
  const grid = document.getElementById("property-grid");
  const sortSelect = document.getElementById("sort-by");

  if (!grid || !sortSelect) {
    return;
  }

  const cards = getPropertyCards();
  const sortMode = sortSelect.value;

  if (sortMode === "price-low") {
    cards.sort((a, b) => {
      return Number(a.dataset.price) - Number(b.dataset.price);
    });
  } else if (sortMode === "price-high") {
    cards.sort((a, b) => {
      return Number(b.dataset.price) - Number(a.dataset.price);
    });
  } else {
    /*
     * The original HTML order is the preview's recommended order.
     */
    cards.sort((a, b) => {
      const aId = Number(
        String(a.dataset.id || "").replace("preview-", "")
      );

      const bId = Number(
        String(b.dataset.id || "").replace("preview-", "")
      );

      return aId - bId;
    });
  }

  cards.forEach((card) => grid.appendChild(card));
}


/*
|--------------------------------------------------------------------------
| CLEAR FILTERS
|--------------------------------------------------------------------------
*/

function initializeClearFilters() {
  const clearButton = document.getElementById("clear-filters");

  if (!clearButton) {
    return;
  }

  clearButton.addEventListener("click", () => {
    const locationInput = document.getElementById("search-location");
    const typeSelect = document.getElementById("property-type");
    const priceInput = document.getElementById("max-price");
    const sortSelect = document.getElementById("sort-by");

    if (locationInput) {
      locationInput.value = "";
    }

    if (typeSelect) {
      typeSelect.value = "";
    }

    if (priceInput) {
      priceInput.value = "";
    }

    if (sortSelect) {
      sortSelect.value = "recommended";
    }

    activeTypeFilter = "all";

    updateFilterChipStates();
    sortPropertyCards();
    applyMarketplaceFilters();
  });
}


/*
|--------------------------------------------------------------------------
| PREVIEW FAVORITES
|--------------------------------------------------------------------------
|
| These favorites belong only to the current browser's local preview.
| They are not synced to a NEXUS account or saved to the backend.
|--------------------------------------------------------------------------
*/

function initializeFavorites() {
  const favoriteButtons = document.querySelectorAll(".favorite-btn");

  favoriteButtons.forEach((button) => {
    const propertyId = button.dataset.propertyId;

    if (!propertyId) {
      return;
    }

    const favoriteKey = `nexus_preview_favorite_${propertyId}`;

    let isFavorite = false;

    try {
      isFavorite = localStorage.getItem(favoriteKey) === "true";
    } catch {
      isFavorite = false;
    }

    updateFavoriteButton(button, isFavorite);

    button.addEventListener("click", () => {
      const currentlyFavorite =
        button.getAttribute("aria-pressed") === "true";

      const nextFavorite = !currentlyFavorite;

      try {
        localStorage.setItem(favoriteKey, String(nextFavorite));
      } catch {
        showToast(
          "Your browser could not save this preview favorite."
        );
        return;
      }

      updateFavoriteButton(button, nextFavorite);

      showToast(
        nextFavorite
          ? "Preview saved in this browser."
          : "Preview removed from saved items."
      );
    });
  });
}


function updateFavoriteButton(button, isFavorite) {
  button.setAttribute("aria-pressed", String(isFavorite));

  button.setAttribute(
    "aria-label",
    isFavorite
      ? "Remove preview from favorites"
      : "Save preview property"
  );

  button.setAttribute(
    "title",
    isFavorite
      ? "Remove preview from favorites"
      : "Save preview property"
  );

  const icon = button.querySelector("i");

  if (icon) {
    icon.classList.toggle("fa-solid", isFavorite);
    icon.classList.toggle("fa-regular", !isFavorite);
    icon.classList.toggle("fa-heart", true);
  } else {
    button.textContent = isFavorite ? "♥" : "♡";
  }
}


/*
|--------------------------------------------------------------------------
| PREVIEW NOTICE
|--------------------------------------------------------------------------
*/

function initializePreviewNotice() {
  const noticeTitle = document.getElementById("notice-title");
  const noticeMessage = document.getElementById("notice-message");

  if (noticeTitle) {
    noticeTitle.textContent = "Marketplace preview";
  }

  if (noticeMessage) {
    noticeMessage.textContent =
      "These sample listings demonstrate the marketplace interface. " +
      "They are not verified accommodation offers. Live approved listings " +
      "and secure token unlocking require a connected backend.";
  }
}


/*
|--------------------------------------------------------------------------
| TOAST
|--------------------------------------------------------------------------
*/

let toastTimeout = null;

function showToast(message) {
  const toast = document.getElementById("marketplace-toast");

  if (!toast) {
    return;
  }

  toast.textContent = message;
  toast.classList.add("show");

  if (toastTimeout) {
    clearTimeout(toastTimeout);
  }

  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 3200);
}