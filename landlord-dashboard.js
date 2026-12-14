"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const sidebar = document.getElementById("sidebar");
  const menuToggle = document.getElementById("menu-toggle");
  const overlay = document.getElementById("sidebar-overlay");
  const logoutButton = document.getElementById("logout-btn");

  function getDisplayName() {
    try {
      const user = JSON.parse(localStorage.getItem("nexus_user") || "null");

      if (user && typeof user.fullName === "string" && user.fullName.trim()) {
        return user.fullName.trim();
      }
    } catch {
      // Use the default account label when no local preview profile exists.
    }

    return "Landlord";
  }

  function getInitials(name) {
    const parts = name.trim().split(/\s+/).filter(Boolean);

    if (!parts.length) {
      return "L";
    }

    return parts
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase();
  }

  function renderLandlordName() {
    const name = getDisplayName();
    const firstName = name.split(/\s+/)[0] || "Landlord";
    const initials = getInitials(name);

    document.getElementById("landlord-name").textContent = name;
    document.getElementById("welcome-name").textContent = firstName;
    document.getElementById("topbar-name").textContent = firstName;
    document.getElementById("landlord-avatar").textContent = initials;
    document.getElementById("topbar-avatar").textContent = initials;
  }

  function openSidebar() {
    sidebar.classList.add("is-open");
    overlay.classList.add("is-visible");
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Close menu");
    menuToggle.innerHTML = '<i class="fa-solid fa-xmark"></i>';
    document.body.style.overflow = "hidden";
  }

  function closeSidebar() {
    sidebar.classList.remove("is-open");
    overlay.classList.remove("is-visible");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");
    menuToggle.innerHTML = '<i class="fa-solid fa-bars"></i>';
    document.body.style.overflow = "";
  }

  menuToggle.addEventListener("click", () => {
    if (sidebar.classList.contains("is-open")) {
      closeSidebar();
    } else {
      openSidebar();
    }
  });

  overlay.addEventListener("click", closeSidebar);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeSidebar();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) {
      closeSidebar();
    }
  });

  logoutButton.addEventListener("click", () => {
    const shouldLogout = window.confirm("Do you want to sign out of NEXUS?");

    if (!shouldLogout) {
      return;
    }

    /*
     * This clears the local preview identity only.
     * Replace this handler with Supabase signOut() integration
     * when the real authentication client is connected.
     */
    try {
      localStorage.removeItem("nexus_user");
    } catch {
      // Continue to the sign-in page if browser storage is unavailable.
    }

    window.location.href = "auth.html";
  });

  document.querySelectorAll("[data-current-year]").forEach((element) => {
    element.textContent = new Date().getFullYear();
  });

  renderLandlordName();
});