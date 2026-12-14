"use strict";

/*
 * NEXUS REFERRAL DETAILS
 *
 * Established referral rules:
 *
 * STUDENT:
 * ₦2,000 cash reward after a referred student completes a
 * verified, successful NEXUS token purchase.
 * Registration alone does not qualify.
 *
 * LANDLORD:
 * ₦6,000 cash reward when a referred landlord reaches the
 * milestone of three distinct properties completing verified
 * accommodation transactions.
 *
 * The following do not qualify for the landlord milestone:
 * - Property listings alone.
 * - Student property unlocks.
 * - Three transactions on the same property.
 *
 * The landlord milestone reward is paid once.
 *
 * IMPORTANT:
 * This frontend does not record referral attribution, verify
 * payments, calculate eligibility, or process payouts.
 *
 * Those operations must be implemented and protected by the
 * authenticated backend.
 */

document.addEventListener("DOMContentLoaded", () => {
  const $ = (selector) => document.querySelector(selector);

  const elements = {
    menuToggle: $("#menuToggle"),
    topNav: $("#topNav"),
    sidebar: $("#sidebar"),

    userAvatar: $("#userAvatar"),
    userName: $("#userName"),
    signOutButton: $("#signOutButton"),

    shareButton: $("#shareButton"),
    copyLinkButton: $("#copyLinkButton"),
    toast: $("#referralToast"),

    currentYear: $("[data-current-year]"),

    referralCodeStatus: $("#referralCodeStatus"),
    verifiedReferrals: $("#verifiedReferrals"),
    pendingReferrals: $("#pendingReferrals"),
    confirmedRewards: $("#confirmedRewards")
  };

  let toastTimer = null;

  /* --------------------------------
     HELPER FUNCTIONS
  -------------------------------- */

  function setText(element, value) {
    if (element) {
      element.textContent = String(value);
    }
  }

  function showToast(message) {
    if (!elements.toast) {
      return;
    }

    elements.toast.textContent = message;
    elements.toast.classList.add("show");

    if (toastTimer) {
      window.clearTimeout(toastTimer);
    }

    toastTimer = window.setTimeout(() => {
      elements.toast.classList.remove("show");
    }, 3200);
  }

  /* --------------------------------
     MOBILE NAVIGATION
  -------------------------------- */

  function toggleNavigation() {
    const isOpen =
      elements.topNav?.classList.toggle("open") ?? false;

    elements.sidebar?.classList.toggle("open", isOpen);

    elements.menuToggle?.setAttribute(
      "aria-expanded",
      String(isOpen)
    );

    elements.menuToggle?.setAttribute(
      "aria-label",
      isOpen ? "Close navigation" : "Open navigation"
    );

    const icon = elements.menuToggle?.querySelector("i");

    if (icon) {
      icon.className = isOpen
        ? "fa-solid fa-xmark"
        : "fa-solid fa-bars";
    }
  }

  elements.menuToggle?.addEventListener(
    "click",
    toggleNavigation
  );

  elements.topNav
    ?.querySelectorAll("a")
    .forEach((link) => {
      link.addEventListener("click", () => {
        elements.topNav?.classList.remove("open");
        elements.sidebar?.classList.remove("open");

        elements.menuToggle?.setAttribute(
          "aria-expanded",
          "false"
        );

        elements.menuToggle?.setAttribute(
          "aria-label",
          "Open navigation"
        );

        const icon = elements.menuToggle?.querySelector("i");

        if (icon) {
          icon.className = "fa-solid fa-bars";
        }
      });
    });

  /* --------------------------------
     ACCOUNT PRESENTATION
  -------------------------------- */

  function loadAccountPresentation() {
    /*
     * This is a visual convenience only.
     *
     * localStorage is not a trusted authentication mechanism.
     * The backend must authenticate the user independently.
     */

    let name = "";

    try {
      name =
        localStorage.getItem("nexusUserName") ||
        localStorage.getItem("userName") ||
        "";
    } catch (error) {
      name = "";
    }

    name = name.trim() || "NEXUS Member";

    setText(elements.userName, name);

    if (elements.userAvatar) {
      elements.userAvatar.textContent =
        name.charAt(0).toUpperCase();
    }
  }

  /* --------------------------------
     WEBSITE SHARING
  -------------------------------- */

  function getWebsiteUrl() {
    /*
     * Share the current NEXUS page URL.
     *
     * This is not a personal referral URL.
     * It does not contain a unique referral code.
     */

    return window.location.href.split("#")[0];
  }

  async function copyWebsiteLink() {
    const websiteUrl = getWebsiteUrl();

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(websiteUrl);

        showToast(
          "Website link copied. This is a general link, not a tracked referral link."
        );

        return;
      }

      /*
       * Fallback for browsers without Clipboard API access.
       */

      const temporaryInput = document.createElement("textarea");

      temporaryInput.value = websiteUrl;
      temporaryInput.setAttribute("readonly", "");
      temporaryInput.style.position = "fixed";
      temporaryInput.style.opacity = "0";

      document.body.appendChild(temporaryInput);

      temporaryInput.select();
      temporaryInput.setSelectionRange(
        0,
        temporaryInput.value.length
      );

      const copied = document.execCommand("copy");

      temporaryInput.remove();

      if (copied) {
        showToast(
          "Website link copied. Referral tracking is not active."
        );
      } else {
        showToast(
          "Copy was unavailable. Please copy the page address from your browser."
        );
      }
    } catch (error) {
      showToast(
        "Unable to copy automatically. Please copy the website address from your browser."
      );
    }
  }

  async function shareWebsite() {
    const websiteUrl = getWebsiteUrl();

    const shareData = {
      title: "NEXUS Student Accommodation",
      text:
        "Explore NEXUS for student accommodation opportunities around UNIPORT.",
      url: websiteUrl
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);

        showToast(
          "Website shared. This does not create a tracked referral."
        );

        return;
      } catch (error) {
        /*
         * A cancelled share is not an application failure.
         * Avoid opening a second sharing action automatically.
         */

        if (error?.name === "AbortError") {
          return;
        }
      }
    }

    await copyWebsiteLink();
  }

  elements.shareButton?.addEventListener(
    "click",
    shareWebsite
  );

  elements.copyLinkButton?.addEventListener(
    "click",
    copyWebsiteLink
  );

  /* --------------------------------
     SIGN OUT
  -------------------------------- */

  elements.signOutButton?.addEventListener(
    "click",
    () => {
      const confirmed = window.confirm(
        "Are you sure you want to sign out?"
      );

      if (!confirmed) {
        return;
      }

      /*
       * Connect this action to the configured authentication
       * provider when implementing production authentication.
       *
       * Removing a display name from localStorage does not
       * terminate a server-side authentication session.
       */

      try {
        localStorage.removeItem("nexusUserName");
        localStorage.removeItem("userName");
      } catch (error) {
        // Continue to the authentication page.
      }

      window.location.href = "auth.html";
    }
  );

  /* --------------------------------
     REFERRAL DASHBOARD STATE
  -------------------------------- */

  function initializeReferralDashboard() {
    /*
     * Referral records are intentionally not read from
     * user-editable localStorage.
     *
     * Until an authenticated backend provides the actual
     * records, do not invent:
     * - Referral codes
     * - Referral counts
     * - Pending rewards
     * - Confirmed earnings
     * - Payout history
     */

    setText(
      elements.referralCodeStatus,
      "Not available"
    );

    setText(
      elements.verifiedReferrals,
      "—"
    );

    setText(
      elements.pendingReferrals,
      "—"
    );

    setText(
      elements.confirmedRewards,
      "—"
    );
  }

  /* --------------------------------
     INITIALIZE
  -------------------------------- */

  function initializePage() {
    setText(
      elements.currentYear,
      new Date().getFullYear()
    );

    loadAccountPresentation();
    initializeReferralDashboard();
  }

  initializePage();
});