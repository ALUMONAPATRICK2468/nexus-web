"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const sidebar = document.getElementById("sidebar");
  const menuToggle = document.getElementById("menuToggle");
  const sidebarOverlay = document.getElementById("sidebarOverlay");
  const signOutBtn = document.getElementById("signOutBtn");
  const refreshBtn = document.getElementById("refreshBtn");
  const conversationSearch = document.getElementById("conversationSearch");
  const conversationList = document.getElementById("conversationList");
  const conversationCount = document.getElementById("conversationCount");
  const filterButtons = document.querySelectorAll("[data-filter]");
  const messageForm = document.getElementById("messageForm");
  const messageInput = document.getElementById("messageInput");
  const chatOptionsBtn = document.getElementById("chatOptionsBtn");
  const toast = document.getElementById("toast");

  let activeFilter = "all";
  let toastTimer;

  // Messaging intentionally starts empty until secure backend messaging exists.
  const conversations = [];

  function showToast(message) {
    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("show");

    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("show");
    }, 3200);
  }

  function openSidebar() {
    if (!sidebar || !menuToggle || !sidebarOverlay) return;

    sidebar.classList.add("open");
    sidebarOverlay.classList.add("show");
    menuToggle.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
  }

  function closeSidebar() {
    if (!sidebar || !menuToggle || !sidebarOverlay) return;

    sidebar.classList.remove("open");
    sidebarOverlay.classList.remove("show");
    menuToggle.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  }

  if (menuToggle) {
    menuToggle.addEventListener("click", () => {
      if (sidebar && sidebar.classList.contains("open")) {
        closeSidebar();
      } else {
        openSidebar();
      }
    });
  }

  if (sidebarOverlay) {
    sidebarOverlay.addEventListener("click", closeSidebar);
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeSidebar();
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 850) closeSidebar();
  });

  function getPreviewUser() {
    try {
      const storedUser = localStorage.getItem("nexus_user");
      if (!storedUser) return null;

      const user = JSON.parse(storedUser);
      return user && typeof user === "object" ? user : null;
    } catch {
      return null;
    }
  }

  function updatePreviewIdentity() {
    const user = getPreviewUser();
    const nameElement = document.getElementById("topUserName");
    const avatarElement = document.getElementById("topAvatar");

    const possibleName =
      user && typeof user.fullName === "string"
        ? user.fullName
        : user && typeof user.name === "string"
          ? user.name
          : "";

    const name = possibleName.trim() || "NEXUS User";
    const initial = name.charAt(0).toUpperCase() || "N";

    if (nameElement) {
      nameElement.textContent = name;
    }

    if (avatarElement) {
      avatarElement.textContent = initial;
    }
  }

  function renderEmptyState(message, showLink = true) {
    conversationList.replaceChildren();

    const wrapper = document.createElement("div");
    wrapper.className = "conversation-empty";

    const icon = document.createElement("span");
    icon.className = "empty-icon";

    const iconElement = document.createElement("i");
    iconElement.className = "fa-regular fa-comments";
    icon.setAttribute("aria-hidden", "true");
    icon.appendChild(iconElement);

    const heading = document.createElement("h3");
    heading.textContent = "No conversations found";

    const paragraph = document.createElement("p");
    paragraph.textContent = message;

    wrapper.append(icon, heading, paragraph);

    if (showLink) {
      const link = document.createElement("a");
      link.href = "marketplace.html";
      link.textContent = "Find accommodation ";

      const arrow = document.createElement("i");
      arrow.className = "fa-solid fa-arrow-right";
      arrow.setAttribute("aria-hidden", "true");

      link.appendChild(arrow);
      wrapper.appendChild(link);
    }

    conversationList.appendChild(wrapper);
  }

  function renderConversations() {
    const searchTerm = conversationSearch.value.trim().toLowerCase();

    const filtered = conversations.filter((conversation) => {
      const matchesSearch =
        conversation.name.toLowerCase().includes(searchTerm) ||
        conversation.preview.toLowerCase().includes(searchTerm);

      const matchesFilter =
        activeFilter === "all" ||
        (activeFilter === "unread" && conversation.unread === true);

      return matchesSearch && matchesFilter;
    });

    conversationCount.textContent =
      `${conversations.length} ${conversations.length === 1 ? "conversation" : "conversations"}`;

    if (filtered.length === 0) {
      if (searchTerm || activeFilter === "unread") {
        renderEmptyState(
          searchTerm
            ? "No conversations match your search. Try another search term."
            : "You have no unread conversations.",
          false
        );
      } else {
        renderEmptyState(
          "Your student and landlord conversations will appear here when secure messaging is connected."
        );
      }

      return;
    }

    // Safe DOM construction is used instead of inserting user content with innerHTML.
    conversationList.replaceChildren();

    filtered.forEach((conversation) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "conversation-item";
      item.style.cssText =
        "display:flex;width:100%;gap:11px;align-items:center;padding:14px;text-align:left;background:#fff;border:0;border-bottom:1px solid #e3eaf1;";

      const avatar = document.createElement("span");
      avatar.className = "user-avatar";
      avatar.textContent = conversation.name.charAt(0).toUpperCase();

      const details = document.createElement("span");
      details.style.cssText = "display:flex;min-width:0;flex:1;flex-direction:column;";

      const name = document.createElement("strong");
      name.textContent = conversation.name;
      name.style.cssText =
        "overflow:hidden;color:#102a43;font-size:12px;text-overflow:ellipsis;white-space:nowrap;";

      const preview = document.createElement("span");
      preview.textContent = conversation.preview;
      preview.style.cssText =
        "overflow:hidden;color:#627d98;font-size:10px;text-overflow:ellipsis;white-space:nowrap;";

      details.append(name, preview);
      item.append(avatar, details);

      if (conversation.unread) {
        const unread = document.createElement("span");
        unread.setAttribute("aria-label", "Unread");
        unread.style.cssText =
          "width:8px;height:8px;flex-shrink:0;background:#087f8c;border-radius:50%;";
        item.appendChild(unread);
      }

      item.addEventListener("click", () => {
        showToast("Secure conversation access is not connected yet.");
      });

      conversationList.appendChild(item);
    });
  }

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter || "all";

      filterButtons.forEach((filterButton) => {
        const isActive = filterButton === button;
        filterButton.classList.toggle("active", isActive);
        filterButton.setAttribute("aria-pressed", String(isActive));
      });

      renderConversations();
    });

    button.setAttribute(
      "aria-pressed",
      String(button.dataset.filter === activeFilter)
    );
  });

  if (conversationSearch) {
    conversationSearch.addEventListener("input", renderConversations);
  }

  if (refreshBtn) {
    refreshBtn.addEventListener("click", () => {
      renderConversations();
      showToast("No connected messaging service to refresh yet.");
    });
  }

  if (messageForm) {
    messageForm.addEventListener("submit", (event) => {
      event.preventDefault();

      if (!messageInput || messageInput.disabled) {
        showToast("Messaging will be available after the NEXUS backend is configured.");
        return;
      }

      const message = messageInput.value.trim();

      if (!message) {
        showToast("Enter a message before sending.");
        return;
      }

      showToast("Your message has not been sent. Secure messaging is not connected.");
    });
  }

  if (chatOptionsBtn) {
    chatOptionsBtn.addEventListener("click", () => {
      showToast("Conversation options will be available when messaging is connected.");
    });
  }

  if (signOutBtn) {
    signOutBtn.addEventListener("click", () => {
      // This only clears the site's preview identity.
      // It does not sign out a Supabase-authenticated session.
      try {
        localStorage.removeItem("nexus_user");
      } catch {
        // Continue to the sign-in page if browser storage is unavailable.
      }

      window.location.href = "auth.html";
    });
  }

  document.querySelectorAll("[data-current-year]").forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });

  updatePreviewIdentity();
  renderConversations();
});