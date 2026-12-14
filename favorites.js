"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const FAVORITES_KEY = "nexus_favorite_previews";

  const favoritesGrid = document.getElementById("favoritesGrid");
  const emptyState = document.getElementById("emptyState");
  const emptyTitle = document.getElementById("emptyTitle");
  const emptyMessage = document.getElementById("emptyMessage");
  const searchInput = document.getElementById("favoriteSearch");
  const priceSort = document.getElementById("priceSort");

  const favoriteCount = document.getElementById("favoriteCount");
  const locationCount = document.getElementById("locationCount");
  const lowestPrice = document.getElementById("lowestPrice");
  const favoriteNavCount = document.getElementById("favoriteNavCount");

  const menuToggle = document.getElementById("menuToggle");
  const topNavigation = document.getElementById("topNavigation");
  const sidebar = document.getElementById("sidebar");
  const signOutButton = document.getElementById("signOutButton");

  /*
   * Marketplace preview data.
   * These listings are illustrative only, not verified available lodges.
   * Live listings should eventually come from the approved-properties
   * table in Supabase.
   */
  const previewProperties = [
    {
      id: "preview-1",
      title: "Comfortable Self-Contained Lodge",
      location: "Choba",
      type: "Self-contained",
      price: 280000,
      image:
        "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80",
      url: "property.html?id=preview-1"
    },
    {
      id: "preview-2",
      title: "Affordable Student Room",
      location: "Alakahia",
      type: "Single room",
      price: 180000,
      image:
        "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
      url: "property.html?id=preview-2"
    },
    {
      id: "preview-3",
      title: "Shared Student Apartment",
      location: "Rumuokoro",
      type: "Shared apartment",
      price: 220000,
      image:
        "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=900&q=80",
      url: "property.html?id=preview-3"
    }
  ];

  document.getElementById("currentYear").textContent =
    new Date().getFullYear();

  function loadPreviewIdentity() {
    try {
      const storedUser = localStorage.getItem("nexus_user");

      if (!storedUser) return;

      let user;

      try {
        user = JSON.parse(storedUser);
      } catch {
        user = { name: storedUser };
      }

      const name =
        typeof user.name === "string" && user.name.trim()
          ? user.name.trim()
          : typeof user.fullName === "string" && user.fullName.trim()
            ? user.fullName.trim()
            : "NEXUS Member";

      document.getElementById("userName").textContent = name;
      document.getElementById("userAvatar").textContent =
        name.charAt(0).toUpperCase();
    } catch (error) {
      console.warn("Preview identity could not be loaded.", error);
    }
  }

  function readFavoriteIds() {
    try {
      const stored = localStorage.getItem(FAVORITES_KEY);

      if (!stored) return [];

      const parsed = JSON.parse(stored);

      if (!Array.isArray(parsed)) return [];

      return [
        ...new Set(
          parsed.filter(id => typeof id === "string")
        )
      ];
    } catch (error) {
      console.warn("Favorites could not be read.", error);
      return [];
    }
  }

  function saveFavoriteIds(ids) {
    try {
      localStorage.setItem(
        FAVORITES_KEY,
        JSON.stringify([...new Set(ids)])
      );
      return true;
    } catch (error) {
      console.error("Favorites could not be saved.", error);
      alert("Your favorites could not be saved in this browser.");
      return false;
    }
  }

  function getSavedProperties() {
    const savedIds = readFavoriteIds();

    return savedIds
      .map(id => previewProperties.find(property => property.id === id))
      .filter(Boolean);
  }

  function formatNaira(amount) {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0
    }).format(amount);
  }

  function updateStats(properties) {
    favoriteCount.textContent = String(properties.length);
    favoriteNavCount.textContent = String(properties.length);

    const uniqueLocations = new Set(
      properties.map(property => property.location)
    );

    locationCount.textContent = String(uniqueLocations.size);

    if (properties.length === 0) {
      lowestPrice.textContent = "—";
      return;
    }

    const cheapest = Math.min(
      ...properties.map(property => property.price)
    );

    lowestPrice.textContent = formatNaira(cheapest);
  }

  function makeElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
      element.className = className;
    }

    if (text !== undefined) {
      element.textContent = text;
    }

    return element;
  }

  function createPropertyCard(property) {
    const card = makeElement("article", "favorite-card");

    const imageWrap = makeElement("div", "property-image-wrap");

    const image = makeElement("img", "property-image");
    image.src = property.image;
    image.alt = `${property.title} preview in ${property.location}`;
    image.loading = "lazy";

    image.addEventListener("error", () => {
      image.hidden = true;
      imageWrap.style.background = "#e6eef4";
    });

    const badge = makeElement(
      "span",
      "property-badge",
      "Preview listing"
    );

    const removeButton = makeElement("button", "remove-favorite");
    removeButton.type = "button";
    removeButton.setAttribute(
      "aria-label",
      `Remove ${property.title} from favorites`
    );
    removeButton.title = "Remove from favorites";
    removeButton.innerHTML = '<i class="fa-solid fa-heart"></i>';

    removeButton.addEventListener("click", () => {
      const remainingIds = readFavoriteIds().filter(
        id => id !== property.id
      );

      if (saveFavoriteIds(remainingIds)) {
        renderFavorites();
      }
    });

    imageWrap.append(image, badge, removeButton);

    const content = makeElement("div", "property-content");

    const type = makeElement(
      "span",
      "property-type",
      property.type
    );

    const title = makeElement("h3", "", property.title);

    const location = makeElement("p", "property-location");
    const locationIcon = makeElement("i", "fa-solid fa-location-dot");
    const locationText = document.createTextNode(property.location);
    location.append(locationIcon, locationText);

    const price = makeElement("div", "property-price");
    price.append(
      document.createTextNode(formatNaira(property.price))
    );

    const pricePeriod = makeElement("span", "", "per year");
    price.appendChild(pricePeriod);

    const footer = makeElement("div", "property-footer");

    const previewLabel = makeElement(
      "span",
      "preview-label",
      "Sample price"
    );

    const viewLink = makeElement("a", "view-property", "View Details");
    viewLink.href = property.url;
    viewLink.appendChild(
      makeElement("i", "fa-solid fa-arrow-right")
    );

    footer.append(previewLabel, viewLink);
    content.append(type, title, location, price, footer);
    card.append(imageWrap, content);

    return card;
  }

  function renderFavorites() {
    const savedProperties = getSavedProperties();
    const query = searchInput.value.trim().toLowerCase();

    let filtered = savedProperties.filter(property => {
      const searchable = [
        property.title,
        property.location,
        property.type
      ].join(" ").toLowerCase();

      return searchable.includes(query);
    });

    switch (priceSort.value) {
      case "low":
        filtered.sort((a, b) => a.price - b.price);
        break;

      case "high":
        filtered.sort((a, b) => b.price - a.price);
        break;

      case "name":
        filtered.sort((a, b) => a.title.localeCompare(b.title));
        break;

      default:
        break;
    }

    updateStats(savedProperties);
    favoritesGrid.replaceChildren();

    if (filtered.length === 0) {
      emptyState.hidden = false;

      if (savedProperties.length === 0) {
        emptyTitle.textContent = "Your favorites are waiting";
        emptyMessage.textContent =
          "You have no saved preview lodges yet. Visit the marketplace " +
          "and tap the heart icon on a listing to save it.";
      } else {
        emptyTitle.textContent = "No matching favorites";
        emptyMessage.textContent =
          "We couldn't find a saved lodge matching that search. " +
          "Try another name or location.";
      }

      return;
    }

    emptyState.hidden = true;

    const fragment = document.createDocumentFragment();

    filtered.forEach(property => {
      fragment.appendChild(createPropertyCard(property));
    });

    favoritesGrid.appendChild(fragment);
  }

  function closeMenus() {
    topNavigation.classList.remove("open");
    sidebar.classList.remove("open");

    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
    menuToggle.innerHTML = '<i class="fa-solid fa-bars"></i>';
  }

  menuToggle.addEventListener("click", () => {
    const opening = !topNavigation.classList.contains("open");

    topNavigation.classList.toggle("open", opening);
    sidebar.classList.toggle("open", opening);

    menuToggle.setAttribute("aria-expanded", String(opening));
    menuToggle.setAttribute(
      "aria-label",
      opening ? "Close navigation" : "Open navigation"
    );

    menuToggle.innerHTML = opening
      ? '<i class="fa-solid fa-xmark"></i>'
      : '<i class="fa-solid fa-bars"></i>';
  });

  document.addEventListener("click", event => {
    if (
      window.innerWidth <= 850 &&
      !event.target.closest("#sidebar") &&
      !event.target.closest("#menuToggle") &&
      !event.target.closest("#topNavigation")
    ) {
      closeMenus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 850) {
      closeMenus();
    }
  });

  signOutButton.addEventListener("click", () => {
    /*
     * Preview-only sign-out. Replace this with Supabase signOut()
     * when real authentication is connected.
     */
    try {
      localStorage.removeItem("nexus_user");
    } catch (error) {
      console.warn("Preview identity could not be cleared.", error);
    }

    window.location.href = "auth.html";
  });

  searchInput.addEventListener("input", renderFavorites);
  priceSort.addEventListener("change", renderFavorites);

  window.addEventListener("storage", event => {
    if (event.key === FAVORITES_KEY) {
      renderFavorites();
    }
  });

  loadPreviewIdentity();
  renderFavorites();
});