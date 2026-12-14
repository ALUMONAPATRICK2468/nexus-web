"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "nexus_notifications_preview";

  const notificationList = document.getElementById("notificationList");
  const emptyState = document.getElementById("emptyState");
  const emptyTitle = document.getElementById("emptyTitle");
  const emptyMessage = document.getElementById("emptyMessage");

  const categoryFilter = document.getElementById("categoryFilter");
  const filterButtons = document.querySelectorAll("[data-filter]");

  const totalCount = document.getElementById("totalCount");
  const unreadCount = document.getElementById("unreadCount");
  const readCount = document.getElementById("readCount");
  const sidebarUnreadCount = document.getElementById("sidebarUnreadCount");
  const allTabCount = document.getElementById("allTabCount");
  const unreadTabCount = document.getElementById("unreadTabCount");
  const listCount = document.getElementById("listCount");

  const menuToggle = document.getElementById("menuToggle");
  const topNavigation = document.getElementById("topNavigation");
  const sidebar = document.getElementById("sidebar");
  const signOutButton = document.getElementById("signOutButton");

  let activeFilter = "all";
  let notifications = loadNotifications();

  document.getElementById("currentYear").textContent =
    new Date().getFullYear();

  /*
   * Notifications start empty.
   * Actual account notifications should be fetched from Supabase after
   * authentication is connected. This page never invents booking,
   * payment, or account events.
   */

  function loadNotifications() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (!saved) return [];

      const parsed = JSON.parse(saved);

      if (!Array.isArray(parsed)) return [];

      return parsed.filter(item =>
        item &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.message === "string" &&
        typeof item.category === "string" &&
        ["account", "property", "message", "finance", "system"].includes(
          item.category
        ) &&
        typeof item.read === "boolean"
      );
    } catch (error) {
      console.warn("Preview notifications could not be loaded.", error);
      return [];
    }
  }

  function saveNotifications() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
      return true;
    } catch (error) {
      console.error("Preview notifications could not be saved.", error);
      alert("Your notification changes could not be saved in this browser.");
      return false;
    }
  }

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

  function getCategoryIcon(category) {
    const icons = {
      account: "fa-user-check",
      property: "fa-house",
      message: "fa-message",
      finance: "fa-wallet",
      system: "fa-circle-info"
    };

    return icons[category] || "fa-bell";
  }

  function formatNotificationTime(value) {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Date unavailable";
    }

    return new Intl.DateTimeFormat("en-NG", {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(date);
  }

  function updateSummary() {
    const unread = notifications.filter(item => !item.read).length;
    const read = notifications.length - unread;

    totalCount.textContent = String(notifications.length);
    unreadCount.textContent = String(unread);
    readCount.textContent = String(read);

    sidebarUnreadCount.textContent = String(unread);
    allTabCount.textContent = String(notifications.length);
    unreadTabCount.textContent = String(unread);
  }

  function makeElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;

    return element;
  }

  function createNotificationElement(notification) {
    const item = makeElement(
      "article",
      `notification-item${notification.read ? "" : " unread"}`
    );

    const icon = makeElement(
      "div",
      `notification-icon ${notification.category}`
    );

    const iconElement = makeElement(
      "i",
      `fa-solid ${getCategoryIcon(notification.category)}`
    );

    icon.appendChild(iconElement);

    const body = makeElement("div", "notification-body");
    const titleRow = makeElement("div", "notification-title-row");

    const title = makeElement(
      "h3",
      "notification-title",
      notification.title
    );

    titleRow.appendChild(title);

    if (!notification.read) {
      const dot = makeElement("span", "unread-dot");
      dot.setAttribute("aria-label", "Unread");
      titleRow.appendChild(dot);
    }

    const message = makeElement(
      "p",
      "notification-message",
      notification.message
    );

    const time = makeElement(
      "time",
      "notification-time",
      formatNotificationTime(notification.createdAt)
    );

    if (notification.createdAt) {
      time.dateTime = notification.createdAt;
    }

    body.append(titleRow, message, time);

    const actions = makeElement("div", "notification-actions");

    if (!notification.read) {
      const markReadButton = makeElement(
        "button",
        "notification-action",
        "Mark read"
      );

      markReadButton.type = "button";

      markReadButton.addEventListener("click", () => {
        updateReadState(notification.id, true);
      });

      actions.appendChild(markReadButton);
    }

    const deleteButton = makeElement(
      "button",
      "delete-notification"
    );

    deleteButton.type = "button";
    deleteButton.setAttribute(
      "aria-label",
      `Delete notification: ${notification.title}`
    );
    deleteButton.title = "Delete notification";
    deleteButton.innerHTML = '<i class="fa-solid fa-trash-can"></i>';

    deleteButton.addEventListener("click", () => {
      deleteNotification(notification.id);
    });

    actions.appendChild(deleteButton);
    item.append(icon, body, actions);

    return item;
  }

  function getVisibleNotifications() {
    return notifications
      .filter(notification => {
        const matchesReadState =
          activeFilter === "all" ||
          (activeFilter === "unread" && !notification.read) ||
          (activeFilter === "read" && notification.read);

        const matchesCategory =
          categoryFilter.value === "all" ||
          notification.category === categoryFilter.value;

        return matchesReadState && matchesCategory;
      })
      .sort((a, b) => {
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();

        return dateB - dateA;
      });
  }

  function renderNotifications() {
    updateSummary();

    const visible = getVisibleNotifications();
    notificationList.replaceChildren();

    if (visible.length === 0) {
      emptyState.hidden = false;

      if (notifications.length === 0) {
        emptyTitle.textContent = "No notifications yet";
        emptyMessage.textContent =
          "When NEXUS generates verified account updates, they will appear here.";
      } else {
        emptyTitle.textContent = "No matching notifications";
        emptyMessage.textContent =
          "Try another category or notification filter.";
      }

      listCount.textContent = "No notifications in this view";
      return;
    }

    emptyState.hidden = true;

    const fragment = document.createDocumentFragment();

    visible.forEach(notification => {
      fragment.appendChild(createNotificationElement(notification));
    });

    notificationList.appendChild(fragment);

    listCount.textContent =
      `Showing ${visible.length} notification${visible.length === 1 ? "" : "s"}`;
  }

  function updateReadState(id, read) {
    const original = notifications.find(item => item.id === id);

    if (!original || original.read === read) return;

    const previous = original.read;
    original.read = read;

    if (!saveNotifications()) {
      original.read = previous;
      return;
    }

    renderNotifications();
  }

  function deleteNotification(id) {
    const previous = notifications;
    notifications = notifications.filter(item => item.id !== id);

    if (!saveNotifications()) {
      notifications = previous;
      return;
    }

    renderNotifications();
  }

  function markAllAsRead() {
    const previous = notifications.map(item => ({ ...item }));

    notifications = notifications.map(item => ({
      ...item,
      read: true
    }));

    if (!saveNotifications()) {
      notifications = previous;
      return;
    }

    renderNotifications();
  }

  function clearReadNotifications() {
    const previous = notifications;

    notifications = notifications.filter(item => !item.read);

    if (!saveNotifications()) {
      notifications = previous;
      return;
    }

    renderNotifications();
  }

  function setActiveFilter(filter) {
    activeFilter = filter;

    filterButtons.forEach(button => {
      const isActive = button.dataset.filter === filter;

      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });

    renderNotifications();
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
    if (window.innerWidth > 850) closeMenus();
  });

  signOutButton.addEventListener("click", () => {
    /*
     * Preview-only sign-out. Replace with Supabase auth.signOut()
     * when real authentication is connected.
     */
    try {
      localStorage.removeItem("nexus_user");
    } catch (error) {
      console.warn("Preview identity could not be cleared.", error);
    }

    window.location.href = "auth.html";
  });

  filterButtons.forEach(button => {
    button.addEventListener("click", () => {
      setActiveFilter(button.dataset.filter);
    });
  });

  categoryFilter.addEventListener("change", renderNotifications);

  document.getElementById("markAllRead").addEventListener(
    "click",
    markAllAsRead
  );

  document.getElementById("clearRead").addEventListener(
    "click",
    clearReadNotifications
  );

  document.getElementById("showAll").addEventListener("click", () => {
    categoryFilter.value = "all";
    setActiveFilter("all");
  });

  window.addEventListener("storage", event => {
    if (event.key === STORAGE_KEY) {
      notifications = loadNotifications();
      renderNotifications();
    }
  });

  loadPreviewIdentity();
  renderNotifications();
});