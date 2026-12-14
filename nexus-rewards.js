"use strict";

/*
|--------------------------------------------------------------------------
| NEXUS REWARDS
|--------------------------------------------------------------------------
| This is the frontend layer only.
|
| It does not:
| - Generate referral codes.
| - Record or attribute referrals.
| - Verify token purchases or accommodation transactions.
| - Calculate a user's actual reward balance.
| - Process or authorize cash payouts.
|
| These operations require a secure backend.
|--------------------------------------------------------------------------
*/

document.addEventListener("DOMContentLoaded", () => {
  initializeCurrentYear();
  initializeNavigation();
  initializeMemberDisplay();
  initializePreviewValues();
  initializeSignOut();
});


/*
|--------------------------------------------------------------------------
| CURRENT YEAR
|--------------------------------------------------------------------------
*/

function initializeCurrentYear() {
  const yearElements = document.querySelectorAll("[data-current-year]");
  const currentYear = new Date().getFullYear();

  yearElements.forEach((element) => {
    element.textContent = currentYear;
  });
}


/*
|--------------------------------------------------------------------------
| NAVIGATION
|--------------------------------------------------------------------------
*/

function initializeNavigation() {
  const menuToggle = document.getElementById("menuToggle");
  const topNav = document.getElementById("topNav");
  const sidebar = document.getElementById("sidebar");

  if (menuToggle && topNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = topNav.classList.toggle("open");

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
    });

    topNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        topNav.classList.remove("open");

        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation");

        const icon = menuToggle.querySelector("i");

        if (icon) {
          icon.classList.remove("fa-xmark");
          icon.classList.add("fa-bars");
        }
      });
    });
  }

  /*
   * The menu button also opens the dashboard sidebar on small screens.
   * On larger screens, the sidebar remains visible normally.
   */
  if (menuToggle && sidebar) {
    menuToggle.addEventListener("click", () => {
      if (window.innerWidth <= 850) {
        const isOpen = sidebar.classList.toggle("open");

        menuToggle.setAttribute(
          "aria-expanded",
          String(isOpen)
        );
      }
    });

    sidebar.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        sidebar.classList.remove("open");
      });
    });

    document.addEventListener("click", (event) => {
      if (window.innerWidth > 850) {
        return;
      }

      const clickedInsideSidebar = sidebar.contains(event.target);
      const clickedMenuButton = menuToggle.contains(event.target);

      if (!clickedInsideSidebar && !clickedMenuButton) {
        sidebar.classList.remove("open");
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 850) {
        sidebar.classList.remove("open");
      }
    });
  }
}


/*
|--------------------------------------------------------------------------
| MEMBER DISPLAY
|--------------------------------------------------------------------------
| This only reads familiar display values if they exist.
| It does not authenticate a user or establish account ownership.
|--------------------------------------------------------------------------
*/

function initializeMemberDisplay() {
  const userNameElement = document.getElementById("userName");
  const userAvatarElement = document.getElementById("userAvatar");

  if (!userNameElement || !userAvatarElement) {
    return;
  }

  let displayName = "";

  try {
    const possibleKeys = [
      "nexusUser",
      "nexus_user",
      "currentUser"
    ];

    for (const key of possibleKeys) {
      const rawValue = localStorage.getItem(key);

      if (!rawValue) {
        continue;
      }

      try {
        const parsedValue = JSON.parse(rawValue);

        if (parsedValue && typeof parsedValue === "object") {
          displayName =
            parsedValue.fullName ||
            parsedValue.full_name ||
            parsedValue.name ||
            parsedValue.displayName ||
            "";

          if (displayName) {
            break;
          }
        }
      } catch {
        /*
         * A stored value may be plain text instead of JSON.
         * Only use it as a display name when it looks like a name.
         */
        if (
          key === "nexusUser" &&
          rawValue.length <= 80 &&
          !rawValue.includes("@")
        ) {
          displayName = rawValue;
          break;
        }
      }
    }
  } catch {
    /*
     * localStorage may be unavailable in some browser contexts.
     * Keep the default member display in that case.
     */
  }

  if (typeof displayName === "string") {
    displayName = displayName.trim().slice(0, 80);
  } else {
    displayName = "";
  }

  if (displayName) {
    userNameElement.textContent = displayName;
    userAvatarElement.textContent = getInitials(displayName);
  }
}


function getInitials(name) {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return "N";
  }

  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }

  return (
    parts[0].charAt(0) +
    parts[parts.length - 1].charAt(0)
  ).toUpperCase();
}


/*
|--------------------------------------------------------------------------
| PREVIEW VALUES
|--------------------------------------------------------------------------
| Em dashes indicate that personal reward data is unavailable.
| Do not replace them with invented balances or referral counts.
|--------------------------------------------------------------------------
*/

function initializePreviewValues() {
  const rewardsEarned = document.getElementById("rewardsEarned");
  const successfulReferrals = document.getElementById(
    "successfulReferrals"
  );
  const availableOffers = document.getElementById("availableOffers");

  if (rewardsEarned) {
    rewardsEarned.textContent = "—";
    rewardsEarned.setAttribute(
      "aria-label",
      "Cash reward balance unavailable"
    );
  }

  if (successfulReferrals) {
    successfulReferrals.textContent = "—";
    successfulReferrals.setAttribute(
      "aria-label",
      "Verified referral count unavailable"
    );
  }

  /*
   * Zero active offers is a deliberate program-status value:
   * no earning offer is currently active on this preview page.
   */
  if (availableOffers) {
    availableOffers.textContent = "0";
  }
}


/*
|--------------------------------------------------------------------------
| SIGN OUT
|--------------------------------------------------------------------------
| No authentication SDK or session contract was provided in this page.
| Therefore, this handler only navigates to the existing auth page.
| It does not claim to revoke a session.
|--------------------------------------------------------------------------
*/

function initializeSignOut() {
  const signOutButton = document.getElementById("signOutButton");

  if (!signOutButton) {
    return;
  }

  signOutButton.addEventListener("click", () => {
    window.location.href = "auth.html";
  });
}