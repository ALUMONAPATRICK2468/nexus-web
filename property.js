"use strict";

/*
|--------------------------------------------------------------------------
| NEXUS PROPERTY DETAILS
|--------------------------------------------------------------------------
|
| Responsibilities:
| 1. Mobile navigation.
| 2. Property information display.
| 3. Property image display.
| 4. Favorite button.
| 5. Property access interface.
| 6. Sign-in navigation.
|
| Token purchasing information belongs on token-wallet.html.
|
| This page does not implement token purchases or display token pricing.
|
| SECURITY:
| The backend must verify the user's identity, property eligibility,
| previous unlock records, and token balance before granting access.
|
|--------------------------------------------------------------------------
*/


/* =========================================================
   CONFIGURATION
========================================================= */

const PROPERTY_CONFIG = Object.freeze({

  pages: {
    auth: "auth.html",
    marketplace: "marketplace.html"
  }

});


/* =========================================================
   ELEMENTS
========================================================= */

const elements = {

  menuToggle: document.getElementById("menu-toggle"),

  navLinks: document.getElementById("nav-links"),

  title: document.getElementById("property-title"),

  location: document.getElementById("property-location"),

  mainImage: document.getElementById("main-image"),

  sideImageOne: document.getElementById("side-image-one"),

  sideImageTwo: document.getElementById("side-image-two"),

  propertyType: document.getElementById("property-type"),

  description: document.getElementById("property-description"),

  overviewType: document.getElementById("overview-type"),

  overviewLocation: document.getElementById("overview-location"),

  overviewStatus: document.getElementById("overview-status"),

  listingStatus: document.getElementById("listing-status"),

  previewNotice: document.getElementById("preview-notice"),

  favoriteButton: document.getElementById("favorite-btn"),

  amenitiesGrid: document.getElementById("amenities-grid"),

  locationCardTitle: document.getElementById("location-card-title"),

  locationDescription: document.getElementById("location-description"),

  protectedTitle: document.getElementById("protected-title"),

  protectedDescription: document.getElementById("protected-description"),

  protectedIcon: document.getElementById("protected-icon"),

  protectedList: document.getElementById("protected-list"),

  protectedNotice: document.getElementById("protected-notice"),

  accessStatusBox: document.getElementById("access-status-box"),

  accessStatusIcon: document.getElementById("access-status-icon"),

  accessStatusTitle: document.getElementById("access-status-title"),

  accessStatusDescription: document.getElementById(
    "access-status-description"
  ),

  accessButton: document.getElementById("access-button"),

  accessMessage: document.getElementById("access-message"),

  toast: document.getElementById("toast")

};


/* =========================================================
   STATE
========================================================= */

const propertyState = {

  propertyId: null,

  property: null,

  isAuthenticated: false,

  isLiveProperty: false,

  hasAccess: false,

  backendConnected: false,

  isFavorite: false

};


/* =========================================================
   SAMPLE DATA
========================================================= */

/*
 * This is development-only sample data.
 *
 * Replace it with a property returned by your secure backend
 * when the property database is connected.
 */

const sampleProperty = {

  id: null,

  title: "Student Accommodation",

  location: "Choba, Rivers State",

  type: "Self-contained",

  description:
    "This sample listing demonstrates how students will explore " +
    "accommodation options around the University of Port Harcourt. " +
    "The property information has not been verified.",

  status: "preview",

  isApproved: false,

  isAvailable: false,

  images: [
    "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=85",
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=700&q=85",
    "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=700&q=85"
  ],

  amenities: [
    { name: "Water supply", icon: "fa-droplet" },
    { name: "Electricity", icon: "fa-bolt" },
    { name: "Security", icon: "fa-shield-halved" },
    { name: "Bathroom", icon: "fa-bath" },
    { name: "Kitchen space", icon: "fa-kitchen-set" },
    { name: "Road access", icon: "fa-road" }
  ]

};


/* =========================================================
   UTILITIES
========================================================= */

function setText(element, value) {

  if (!element) {
    return;
  }

  element.textContent = value == null ? "" : String(value);

}


function showToast(message, type = "info") {

  if (!elements.toast) {
    return;
  }

  elements.toast.textContent = message;

  elements.toast.className = `toast show toast-${type}`;

  clearTimeout(showToast.timeout);

  showToast.timeout = setTimeout(() => {

    elements.toast.className = "toast";

  }, 3200);

}


function setAccessMessage(message, type = "info") {

  if (!elements.accessMessage) {
    return;
  }

  elements.accessMessage.textContent = message;

  elements.accessMessage.className = "access-message";

  if (type !== "info") {
    elements.accessMessage.classList.add(`status-${type}`);
  }

}


function setAccessButton(iconClass, label) {

  const button = elements.accessButton;

  if (!button) {
    return;
  }

  const icon = document.createElement("i");

  icon.className = iconClass;

  const text = document.createElement("span");

  text.textContent = label;

  button.replaceChildren(icon, text);

}


/* =========================================================
   NAVIGATION
========================================================= */

function initializeNavigation() {

  const button = elements.menuToggle;

  const navigation = elements.navLinks;

  if (!button || !navigation) {
    return;
  }

  button.addEventListener("click", () => {

    const isOpen = navigation.classList.toggle("is-open");

    button.setAttribute("aria-expanded", String(isOpen));

    button.setAttribute(
      "aria-label",
      isOpen ? "Close navigation" : "Open navigation"
    );

    const icon = button.querySelector("i");

    if (icon) {

      icon.className = isOpen
        ? "fa-solid fa-xmark"
        : "fa-solid fa-bars";

    }

  });


  navigation.querySelectorAll("a").forEach((link) => {

    link.addEventListener("click", closeNavigation);

  });


  document.addEventListener("keydown", (event) => {

    if (event.key === "Escape") {
      closeNavigation();
    }

  });

}


function closeNavigation() {

  if (!elements.navLinks || !elements.menuToggle) {
    return;
  }

  elements.navLinks.classList.remove("is-open");

  elements.menuToggle.setAttribute("aria-expanded", "false");

  elements.menuToggle.setAttribute("aria-label", "Open navigation");

  const icon = elements.menuToggle.querySelector("i");

  if (icon) {
    icon.className = "fa-solid fa-bars";
  }

}


/* =========================================================
   PROPERTY ID
========================================================= */

function getPropertyId() {

  const params = new URLSearchParams(window.location.search);

  const id = params.get("id");

  return id ? id.trim() : null;

}


/* =========================================================
   RENDER PROPERTY
========================================================= */

function renderProperty(property) {

  if (!property) {
    return;
  }

  setText(
    elements.title,
    property.title || "Student Accommodation"
  );

  setText(
    elements.location,
    property.location || "Around University of Port Harcourt"
  );

  setText(
    elements.propertyType,
    property.type || "Accommodation"
  );

  setText(
    elements.overviewType,
    property.type || "Accommodation"
  );

  setText(
    elements.overviewLocation,
    property.location || "Not specified"
  );

  setText(
    elements.description,
    property.description || "No property description is available."
  );

  setText(
    elements.locationCardTitle,
    property.location || "Location information unavailable"
  );


  const images = Array.isArray(property.images)
    ? property.images
    : [];

  if (images[0] && elements.mainImage) {

    elements.mainImage.src = images[0];

    elements.mainImage.alt = `${property.title} main image`;

  }

  if (images[1] && elements.sideImageOne) {

    elements.sideImageOne.src = images[1];

    elements.sideImageOne.alt = `${property.title} second image`;

  }

  if (images[2] && elements.sideImageTwo) {

    elements.sideImageTwo.src = images[2];

    elements.sideImageTwo.alt = `${property.title} third image`;

  }


  renderAmenities(property.amenities || []);

  renderListingStatus(property);

}


/* =========================================================
   LISTING STATUS
========================================================= */

function renderListingStatus(property) {

  /*
   * The frontend must not mark a property as live solely because
   * an object or URL claims it is approved.
   *
   * A trusted backend response will be required for live status.
   */

  const isLive =
    property.isApproved === true &&
    property.isAvailable === true &&
    propertyState.backendConnected === true;

  if (isLive) {

    if (elements.listingStatus) {

      elements.listingStatus.className = "status-badge";

      elements.listingStatus.style.background = "var(--success-light)";

      elements.listingStatus.style.color = "var(--success)";

      elements.listingStatus.innerHTML =
        '<i class="fa-solid fa-circle-check"></i> Available';

    }

    setText(elements.overviewStatus, "Available");

    if (elements.previewNotice) {
      elements.previewNotice.hidden = true;
    }

    propertyState.isLiveProperty = true;

    return;

  }


  if (elements.listingStatus) {

    elements.listingStatus.className = "status-badge";

    elements.listingStatus.style.background = "var(--warning-light)";

    elements.listingStatus.style.color = "var(--warning)";

    elements.listingStatus.innerHTML =
      '<i class="fa-solid fa-circle-info"></i> Preview listing';

  }

  setText(elements.overviewStatus, "Preview");

  if (elements.previewNotice) {
    elements.previewNotice.hidden = false;
  }

  propertyState.isLiveProperty = false;

}


/* =========================================================
   AMENITIES
========================================================= */

function renderAmenities(amenities) {

  const container = elements.amenitiesGrid;

  if (!container) {
    return;
  }

  container.replaceChildren();

  if (!Array.isArray(amenities) || amenities.length === 0) {

    const message = document.createElement("p");

    message.className = "section-description";

    message.textContent = "No amenities have been provided.";

    container.appendChild(message);

    return;

  }


  amenities.forEach((amenity) => {

    const item = document.createElement("div");

    item.className = "amenity";

    const icon = document.createElement("i");

    icon.className = `fa-solid ${amenity.icon || "fa-check"}`;

    const label = document.createTextNode(
      ` ${amenity.name || "Property feature"}`
    );

    item.append(icon, label);

    container.appendChild(item);

  });

}


/* =========================================================
   INITIAL ACCESS STATE
========================================================= */

function configureInitialAccessState() {

  propertyState.isAuthenticated = false;

  propertyState.hasAccess = false;

  propertyState.backendConnected = false;


  setText(
    elements.accessStatusTitle,
    "Access not confirmed"
  );

  setText(
    elements.accessStatusDescription,
    "Sign in to continue. Access confirmation requires the secure backend."
  );

  setText(
    elements.protectedTitle,
    "Property details are protected"
  );

  setText(
    elements.protectedDescription,
    "Private landlord information and exact property details are " +
    "available only after authorized access is confirmed."
  );

  setText(
    elements.protectedNotice,
    "This sample property cannot be unlocked. Live property access " +
    "will be connected through the secure NEXUS backend."
  );

  setAccessButton(
    "fa-solid fa-right-to-bracket",
    "Sign in to continue"
  );

  setAccessMessage(
    "This sample listing is not available for unlocking.",
    "warning"
  );


  if (elements.accessButton) {

    elements.accessButton.disabled = false;

    elements.accessButton.classList.remove(
      "is-unlocked",
      "is-unavailable"
    );

  }

}


/* =========================================================
   FAVORITES
========================================================= */

/*
 * Temporary browser-only favorites.
 *
 * The permanent favorites feature should use the authenticated
 * user's records in the backend.
 */

function getFavoriteKey() {

  return propertyState.propertyId
    ? `nexus_favorite_${propertyState.propertyId}`
    : "nexus_favorite_sample_property";

}


function readFavorite() {

  try {

    return localStorage.getItem(getFavoriteKey()) === "true";

  } catch (error) {

    return false;

  }

}


function renderFavorite() {

  const button = elements.favoriteButton;

  if (!button) {
    return;
  }

  button.classList.toggle(
    "is-favorite",
    propertyState.isFavorite
  );

  button.setAttribute(
    "aria-pressed",
    String(propertyState.isFavorite)
  );

  const icon = button.querySelector("i");

  const label = button.querySelector("span");

  if (icon) {

    icon.className = propertyState.isFavorite
      ? "fa-solid fa-heart"
      : "fa-regular fa-heart";

  }

  if (label) {

    label.textContent = propertyState.isFavorite
      ? "Saved"
      : "Save";

  }

}


function initializeFavorites() {

  propertyState.isFavorite = readFavorite();

  renderFavorite();

  if (!elements.favoriteButton) {
    return;
  }

  elements.favoriteButton.addEventListener("click", () => {

    const nextValue = !propertyState.isFavorite;

    try {

      localStorage.setItem(
        getFavoriteKey(),
        String(nextValue)
      );

      propertyState.isFavorite = nextValue;

      renderFavorite();

      showToast(
        nextValue
          ? "Property saved in this browser."
          : "Property removed from saved items.",
        "success"
      );

    } catch (error) {

      showToast(
        "The property could not be saved in this browser.",
        "error"
      );

    }

  });

}


/* =========================================================
   SIGN-IN NAVIGATION
========================================================= */

function navigateToSignIn() {

  const returnPath =
    window.location.pathname + window.location.search;

  const signInUrl = new URL(
    PROPERTY_CONFIG.pages.auth,
    window.location.href
  );

  signInUrl.searchParams.set("returnTo", returnPath);

  window.location.href = signInUrl.toString();

}


/* =========================================================
   PROPERTY ACCESS
========================================================= */

/*
 * The access button does not deduct tokens or reveal contact details.
 *
 * Once the backend is connected, it must:
 *
 * 1. Authenticate the student.
 * 2. Verify the property is approved and available.
 * 3. Check whether the student already has access.
 * 4. Return previously authorized details without charging again.
 * 5. If access is new, verify the token balance.
 * 6. Atomically deduct one token and record the unlock.
 * 7. Return protected details only after successful verification.
 *
 * Do not implement this as a browser-only token deduction.
 */

async function handleAccessRequest() {

  if (!propertyState.isAuthenticated) {

    navigateToSignIn();

    return;

  }


  if (!propertyState.propertyId) {

    setAccessMessage(
      "This is a sample listing and cannot be unlocked.",
      "warning"
    );

    showToast(
      "A live property record is required.",
      "info"
    );

    return;

  }


  if (!propertyState.backendConnected) {

    setAccessMessage(
      "The secure property-access service is not connected yet.",
      "warning"
    );

    showToast(
      "Property access is not connected to the backend yet.",
      "info"
    );

    return;

  }


  /*
   * A secure backend operation must be implemented here when
   * the database and authentication system are connected.
   *
   * Do not grant access based on a localStorage flag or a
   * frontend-only balance check.
   */

  setAccessMessage(
    "The secure property-access operation has not been configured.",
    "warning"
  );

}


/* =========================================================
   ACCESS BUTTON
========================================================= */

function initializeAccessButton() {

  if (!elements.accessButton) {
    return;
  }

  elements.accessButton.addEventListener(
    "click",
    handleAccessRequest
  );

}


/* =========================================================
   IMAGE FALLBACKS
========================================================= */

function initializeImageFallbacks() {

  const images = [
    elements.mainImage,
    elements.sideImageOne,
    elements.sideImageTwo
  ];

  images.forEach((image) => {

    if (!image) {
      return;
    }

    image.addEventListener("error", () => {

      image.alt = "Property image unavailable";

      image.style.backgroundColor = "#e8eef3";

    });

  });

}


/* =========================================================
   FOOTER YEAR
========================================================= */

function initializeFooterYear() {

  document.querySelectorAll("[data-current-year]").forEach((element) => {

    element.textContent = new Date().getFullYear();

  });

}


/* =========================================================
   INITIALIZE PAGE
========================================================= */

function initializePropertyPage() {

  initializeFooterYear();

  initializeNavigation();

  propertyState.propertyId = getPropertyId();

  propertyState.property = {
    ...sampleProperty,
    id: propertyState.propertyId
  };

  renderProperty(propertyState.property);

  configureInitialAccessState();

  initializeFavorites();

  initializeAccessButton();

  initializeImageFallbacks();

}


/* =========================================================
   START
========================================================= */

if (document.readyState === "loading") {

  document.addEventListener(
    "DOMContentLoaded",
    initializePropertyPage
  );

} else {

  initializePropertyPage();

}