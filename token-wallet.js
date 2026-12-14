"use strict";

/*
  NEXUS TOKEN WALLET
  ------------------
  Current stage: frontend preview.

  Business rules:
  - One token costs ₦5,000.
  - Minimum purchase: 2 tokens per transaction.
  - One token unlocks one property's protected details.
  - Previously unlocked properties must not cost another token.
  - The backend must verify payments before crediting tokens.
  - The browser must never be the authoritative wallet ledger.

  This file intentionally does not create fake purchases, deduct tokens,
  or store an authoritative balance in localStorage.

  Supabase and Squad payment integration will be added later.
*/

document.addEventListener("DOMContentLoaded", () => {
  const TOKEN_PRICE = 5000;
  const MINIMUM_PURCHASE = 2;

  const menuToggle = document.getElementById("menuToggle");
  const topNav = document.getElementById("topNav");
  const sidebar = document.getElementById("sidebar");
  const signOutButton = document.getElementById("signOutButton");

  const availableBalance = document.getElementById("availableBalance");
  const totalPurchased = document.getElementById("totalPurchased");
  const totalSpent = document.getElementById("totalSpent");
  const activityCount = document.getElementById("activityCount");

  const purchaseSummary = document.getElementById("purchaseSummary");
  const selectedQuantity = document.getElementById("selectedQuantity");
  const selectedPrice = document.getElementById("selectedPrice");
  const confirmPurchaseButton = document.getElementById(
    "confirmPurchaseButton"
  );

  const activityTableBody = document.getElementById("activityTableBody");
  const walletToast = document.getElementById("walletToast");

  let selectedTokenQuantity = MINIMUM_PURCHASE;
  let toastTimeout = null;

  /*
    This is only a preview display.
    These values must eventually come from verified backend records.
  */
  const previewWallet = {
    availableTokens: 0,
    totalPurchased: 0,
    totalSpent: 0,
    activity: []
  };

  function formatNumber(value) {
    return new Intl.NumberFormat("en-NG").format(value);
  }

  function formatNaira(amount) {
    return `₦${formatNumber(amount)}`;
  }

  function showToast(message) {
    if (!walletToast) return;

    walletToast.textContent = message;
    walletToast.classList.add("show");

    if (toastTimeout) {
      clearTimeout(toastTimeout);
    }

    toastTimeout = setTimeout(() => {
      walletToast.classList.remove("show");
    }, 3500);
  }

  function closeTopNavigation() {
    if (!topNav || !menuToggle) return;

    topNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");

    const icon = menuToggle.querySelector("i");

    if (icon) {
      icon.className = "fa-solid fa-bars";
    }
  }

  function toggleTopNavigation() {
    if (!topNav || !menuToggle) return;

    const isOpen = topNav.classList.toggle("open");

    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute(
      "aria-label",
      isOpen ? "Close navigation" : "Open navigation"
    );

    const icon = menuToggle.querySelector("i");

    if (icon) {
      icon.className = isOpen
        ? "fa-solid fa-xmark"
        : "fa-solid fa-bars";
    }
  }

  function toggleSidebar() {
    if (!sidebar) return;

    sidebar.classList.toggle("open");
  }

  function closeSidebarOnOutsideClick(event) {
    if (!sidebar || !sidebar.classList.contains("open")) {
      return;
    }

    const clickedInsideSidebar = sidebar.contains(event.target);
    const clickedMenuButton =
      menuToggle && menuToggle.contains(event.target);

    if (!clickedInsideSidebar && !clickedMenuButton) {
      sidebar.classList.remove("open");
    }
  }

  function renderWallet() {
    if (availableBalance) {
      availableBalance.textContent = formatNumber(
        previewWallet.availableTokens
      );
    }

    if (totalPurchased) {
      totalPurchased.textContent =
        `${formatNumber(previewWallet.totalPurchased)} tokens`;
    }

    if (totalSpent) {
      totalSpent.textContent =
        `${formatNumber(previewWallet.totalSpent)} tokens`;
    }

    if (activityCount) {
      activityCount.textContent = formatNumber(
        previewWallet.activity.length
      );
    }

    renderActivity();
  }

  function renderActivity() {
    if (!activityTableBody) return;

    activityTableBody.replaceChildren();

    if (previewWallet.activity.length === 0) {
      const row = document.createElement("tr");
      row.className = "empty-row";

      const cell = document.createElement("td");
      cell.colSpan = 4;

      const emptyState = document.createElement("div");
      emptyState.className = "empty-state";

      const icon = document.createElement("div");
      icon.className = "empty-icon";

      const iconElement = document.createElement("i");
      iconElement.className = "fa-solid fa-receipt";

      icon.appendChild(iconElement);

      const heading = document.createElement("h3");
      heading.textContent = "No wallet activity yet";

      const paragraph = document.createElement("p");
      paragraph.textContent =
        "Your confirmed purchases and token usage will appear here " +
        "after the wallet backend is connected.";

      emptyState.append(icon, heading, paragraph);
      cell.appendChild(emptyState);
      row.appendChild(cell);
      activityTableBody.appendChild(row);

      return;
    }

    previewWallet.activity.forEach((item) => {
      const row = document.createElement("tr");

      const activityCell = document.createElement("td");
      const activityName = document.createElement("div");
      activityName.className = "activity-name";

      const iconWrapper = document.createElement("span");
      iconWrapper.className = "activity-type-icon";

      const icon = document.createElement("i");

      if (item.type === "purchase") {
        icon.className = "fa-solid fa-cart-shopping";
      } else {
        icon.className = "fa-solid fa-key";
      }

      iconWrapper.appendChild(icon);

      const name = document.createElement("span");
      name.textContent = item.description;

      activityName.append(iconWrapper, name);
      activityCell.appendChild(activityName);

      const dateCell = document.createElement("td");
      dateCell.textContent = item.date;

      const quantityCell = document.createElement("td");

      const quantity = document.createElement("span");

      if (item.type === "purchase") {
        quantity.className = "token-positive";
        quantity.textContent = `+${formatNumber(item.tokens)}`;
      } else {
        quantity.className = "token-negative";
        quantity.textContent = `−${formatNumber(item.tokens)}`;
      }

      quantityCell.appendChild(quantity);

      const statusCell = document.createElement("td");
      const statusBadge = document.createElement("span");

      statusBadge.className = "status-badge";
      statusBadge.textContent = "Confirmed";

      statusCell.appendChild(statusBadge);

      row.append(
        activityCell,
        dateCell,
        quantityCell,
        statusCell
      );

      activityTableBody.appendChild(row);
    });
  }

  function updatePurchaseSummary(quantity) {
    if (!purchaseSummary || !selectedQuantity || !selectedPrice) {
      return;
    }

    if (!Number.isInteger(quantity) || quantity < MINIMUM_PURCHASE) {
      showToast(
        `The minimum purchase is ${MINIMUM_PURCHASE} tokens.`
      );
      return;
    }

    selectedTokenQuantity = quantity;

    const totalPrice = quantity * TOKEN_PRICE;

    selectedQuantity.textContent =
      `${formatNumber(quantity)} tokens`;

    selectedPrice.textContent = formatNaira(totalPrice);

    purchaseSummary.hidden = false;

    purchaseSummary.scrollIntoView({
      behavior: window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches ? "auto" : "smooth",
      block: "nearest"
    });

    showToast(
      `${formatNumber(quantity)} tokens selected. ` +
      `Total: ${formatNaira(totalPrice)}.`
    );
  }

  function handlePurchaseAttempt() {
    /*
      Do not simulate a payment or add tokens here.
      Payment verification and token crediting must happen on the backend.
    */

    showToast(
      "Token purchases are not active yet. " +
      "Your selection has not charged you."
    );
  }

  function handleSignOut() {
    /*
      Authentication has not yet been connected in this preview.
      Once Supabase Auth is configured, this button should call the
      actual sign-out function and redirect to the sign-in page.
    */

    showToast(
      "Sign-out will be available after NEXUS authentication is connected."
    );
  }

  function updateCurrentYear() {
    document.querySelectorAll("[data-current-year]").forEach((element) => {
      element.textContent = new Date().getFullYear();
    });
  }

  function setPreviewPurchaseButton() {
    if (!confirmPurchaseButton) return;

    confirmPurchaseButton.disabled = true;
    confirmPurchaseButton.innerHTML =
      '<i class="fa-solid fa-lock"></i> Payments Not Yet Available';
  }

  /*
    EVENT LISTENERS
  */

  if (menuToggle) {
    menuToggle.addEventListener("click", toggleTopNavigation);
  }

  if (topNav) {
    topNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeTopNavigation);
    });
  }

  if (menuToggle && sidebar) {
    menuToggle.addEventListener("click", toggleSidebar);
  }

  document.addEventListener("click", closeSidebarOnOutsideClick);

  document.querySelectorAll("[data-token-quantity]").forEach((button) => {
    button.addEventListener("click", () => {
      const quantity = Number(button.dataset.tokenQuantity);

      updatePurchaseSummary(quantity);
    });
  });

  if (confirmPurchaseButton) {
    confirmPurchaseButton.addEventListener(
      "click",
      handlePurchaseAttempt
    );
  }

  if (signOutButton) {
    signOutButton.addEventListener("click", handleSignOut);
  }

  /*
    INITIALIZE PAGE
  */

  updateCurrentYear();
  setPreviewPurchaseButton();
  renderWallet();

  /*
    Keep the variable available for future backend integration.
    Do not credit tokens from browser-side code.
  */
  void selectedTokenQuantity;
});