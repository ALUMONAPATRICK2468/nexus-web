"use strict";

/*
 * NEXUS TRANSACTIONS
 *
 * This file provides the transaction page's frontend behavior:
 * - Mobile navigation
 * - Search and filters
 * - Date sorting
 * - Transaction summary rendering
 * - Empty states
 * - Safe sign-out fallback
 *
 * IMPORTANT:
 * No real transaction records are fabricated.
 *
 * Connect this page to an authenticated backend before displaying
 * private financial records. Payment verification and token credits
 * must be handled securely on the server.
 */

document.addEventListener("DOMContentLoaded", () => {
  const $ = (selector) => document.querySelector(selector);

  const elements = {
    menuToggle: $("#menuToggle"),
    topNavigation: $("#topNavigation"),
    sidebar: $("#sidebar"),

    userAvatar: $("#userAvatar"),
    userName: $("#userName"),
    signOutButton: $("#signOutButton"),

    currentYear: $("#currentYear"),

    totalPayments: $("#totalPayments"),
    successfulPayments: $("#successfulPayments"),
    pendingPayments: $("#pendingPayments"),
    totalRefunds: $("#totalRefunds"),

    transactionSearch: $("#transactionSearch"),
    typeFilter: $("#typeFilter"),
    statusFilter: $("#statusFilter"),
    dateFilter: $("#dateFilter"),
    resetFilters: $("#resetFilters"),

    transactionTableBody: $("#transactionTableBody"),
    emptyState: $("#emptyState"),
    emptyTitle: $("#emptyTitle"),
    emptyMessage: $("#emptyMessage"),
    resultCount: $("#resultCount"),
    backendNotice: $("#backendNotice")
  };

  /*
   * Leave this empty until a real, authenticated backend is connected.
   *
   * Do not insert fake successful payments or token purchases here.
   *
   * Expected transaction object:
   *
   * {
   *   id: "internal-unique-id",
   *   description: "Token purchase",
   *   type: "payment", // payment, refund, token
   *   date: "2026-10-23T10:30:00Z",
   *   amount: 10000,
   *   status: "successful", // successful, pending, failed
   *   reference: "verified-provider-reference"
   * }
   *
   * Financial records must come from the authenticated user's
   * authorized backend query, not from user-editable localStorage.
   */

  let transactions = [];
  let recordsAvailable = false;

  /* ------------------------------
     GENERAL HELPERS
  ------------------------------ */

  function setText(element, value) {
    if (element) {
      element.textContent = String(value);
    }
  }

  function normalize(value) {
    return String(value ?? "")
      .trim()
      .toLowerCase();
  }

  function safeDate(value) {
    if (!value) {
      return null;
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
  }

  function formatDate(value) {
    const date = safeDate(value);

    if (!date) {
      return "Date unavailable";
    }

    return new Intl.DateTimeFormat("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric"
    }).format(date);
  }

  function formatMoney(value) {
    const amount = Number(value);

    if (!Number.isFinite(amount)) {
      return "—";
    }

    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 2
    }).format(amount);
  }

  function formatTransactionType(type) {
    const labels = {
      payment: "Payment",
      refund: "Refund",
      token: "Token activity"
    };

    return labels[type] || "Transaction";
  }

  function formatStatus(status) {
    const labels = {
      successful: "Successful",
      pending: "Pending",
      failed: "Failed"
    };

    return labels[status] || "Unknown";
  }

  function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
      element.className = className;
    }

    if (text !== undefined && text !== null) {
      element.textContent = String(text);
    }

    return element;
  }

  /* ------------------------------
     MOBILE NAVIGATION
  ------------------------------ */

  function toggleNavigation() {
    const isOpen =
      elements.topNavigation?.classList.toggle("open") ?? false;

    elements.menuToggle?.setAttribute(
      "aria-expanded",
      String(isOpen)
    );

    if (elements.menuToggle) {
      elements.menuToggle.setAttribute(
        "aria-label",
        isOpen ? "Close navigation" : "Open navigation"
      );

      const icon = elements.menuToggle.querySelector("i");

      if (icon) {
        icon.className = isOpen
          ? "fa-solid fa-xmark"
          : "fa-solid fa-bars";
      }
    }

    elements.sidebar?.classList.toggle("open", isOpen);
  }

  elements.menuToggle?.addEventListener("click", toggleNavigation);

  elements.topNavigation
    ?.querySelectorAll("a")
    .forEach((link) => {
      link.addEventListener("click", () => {
        elements.topNavigation?.classList.remove("open");
        elements.sidebar?.classList.remove("open");

        elements.menuToggle?.setAttribute(
          "aria-expanded",
          "false"
        );
      });
    });

  /* ------------------------------
     BASIC ACCOUNT PRESENTATION
  ------------------------------ */

  function loadAccountPresentation() {
    /*
     * This is presentation only.
     *
     * These values are not proof of authentication.
     * The backend must independently authenticate every request.
     *
     * If your authentication system uses different storage keys,
     * replace this section with your actual session integration.
     */

    let storedName = "";

    try {
      storedName =
        localStorage.getItem("nexusUserName") ||
        localStorage.getItem("userName") ||
        "";
    } catch (error) {
      storedName = "";
    }

    const name = storedName.trim() || "NEXUS Member";

    setText(elements.userName, name);

    if (elements.userAvatar) {
      elements.userAvatar.textContent =
        name.charAt(0).toUpperCase();
    }
  }

  /* ------------------------------
     FILTERING
  ------------------------------ */

  function getFilteredTransactions() {
    const searchTerm = normalize(
      elements.transactionSearch?.value
    );

    const selectedType =
      elements.typeFilter?.value || "all";

    const selectedStatus =
      elements.statusFilter?.value || "all";

    const dateOrder =
      elements.dateFilter?.value || "newest";

    const filtered = transactions.filter((transaction) => {
      const searchableText = [
        transaction.id,
        transaction.description,
        transaction.reference,
        transaction.type,
        transaction.status
      ]
        .map(normalize)
        .join(" ");

      const matchesSearch =
        !searchTerm || searchableText.includes(searchTerm);

      const matchesType =
        selectedType === "all" ||
        transaction.type === selectedType;

      const matchesStatus =
        selectedStatus === "all" ||
        transaction.status === selectedStatus;

      return matchesSearch && matchesType && matchesStatus;
    });

    filtered.sort((a, b) => {
      const dateA = safeDate(a.date)?.getTime() || 0;
      const dateB = safeDate(b.date)?.getTime() || 0;

      return dateOrder === "oldest"
        ? dateA - dateB
        : dateB - dateA;
    });

    return filtered;
  }

  /* ------------------------------
     STATUS BADGE
  ------------------------------ */

  function createStatusBadge(status) {
    const badge = createElement(
      "span",
      `status-badge ${status}`
    );

    const icon = document.createElement("i");

    const iconClasses = {
      successful: "fa-solid fa-circle-check",
      pending: "fa-solid fa-clock",
      failed: "fa-solid fa-circle-xmark"
    };

    icon.className =
      iconClasses[status] || "fa-solid fa-circle-question";

    badge.appendChild(icon);
    badge.appendChild(
      document.createTextNode(` ${formatStatus(status)}`)
    );

    return badge;
  }

  /* ------------------------------
     TRANSACTION TABLE
  ------------------------------ */

  function renderTransactionRow(transaction) {
    const row = document.createElement("tr");

    // Transaction description.
    const transactionCell = document.createElement("td");

    transactionCell.appendChild(
      createElement(
        "span",
        "transaction-title",
        transaction.description || "Account activity"
      )
    );

    transactionCell.appendChild(
      createElement(
        "span",
        "transaction-description",
        transaction.id
          ? `ID: ${transaction.id}`
          : "Transaction ID unavailable"
      )
    );

    row.appendChild(transactionCell);

    // Transaction type.
    const typeCell = document.createElement("td");
    const typeLabel = createElement("span", "type-label");

    const typeIcon = document.createElement("i");

    const typeIcons = {
      payment: "fa-solid fa-credit-card",
      refund: "fa-solid fa-rotate-left",
      token: "fa-solid fa-coins"
    };

    typeIcon.className =
      typeIcons[transaction.type] ||
      "fa-solid fa-arrow-right-arrow-left";

    typeLabel.appendChild(typeIcon);

    typeLabel.appendChild(
      document.createTextNode(
        ` ${formatTransactionType(transaction.type)}`
      )
    );

    typeCell.appendChild(typeLabel);
    row.appendChild(typeCell);

    // Date.
    const dateCell = createElement(
      "td",
      "",
      formatDate(transaction.date)
    );

    row.appendChild(dateCell);

    // Amount.
    const amount = Number(transaction.amount);

    const amountText =
      Number.isFinite(amount)
        ? formatMoney(amount)
        : "—";

    row.appendChild(
      createElement("td", "amount-cell", amountText)
    );

    // Status.
    const statusCell = document.createElement("td");

    statusCell.appendChild(
      createStatusBadge(transaction.status)
    );

    row.appendChild(statusCell);

    // Payment reference.
    row.appendChild(
      createElement(
        "td",
        "reference-cell",
        transaction.reference || "Unavailable"
      )
    );

    return row;
  }

  function renderTransactions() {
    if (!elements.transactionTableBody) {
      return;
    }

    elements.transactionTableBody.replaceChildren();

    const filtered = getFilteredTransactions();

    const noTransactions = transactions.length === 0;
    const noMatches = !noTransactions && filtered.length === 0;

    if (noTransactions || noMatches) {
      elements.transactionTableBody.appendChild(
        createEmptyTableRow(
          noTransactions
            ? "No verified transaction records are available."
            : "No transactions match your selected filters."
        )
      );

      if (elements.emptyState) {
        elements.emptyState.hidden = true;
      }

      setText(
        elements.resultCount,
        noTransactions
          ? "No verified records available"
          : "No matching transactions"
      );

      return;
    }

    const fragment = document.createDocumentFragment();

    filtered.forEach((transaction) => {
      fragment.appendChild(renderTransactionRow(transaction));
    });

    elements.transactionTableBody.appendChild(fragment);

    if (elements.emptyState) {
      elements.emptyState.hidden = true;
    }

    setText(
      elements.resultCount,
      `Showing ${filtered.length} of ${transactions.length} transaction${
        transactions.length === 1 ? "" : "s"
      }`
    );
  }

  function createEmptyTableRow(message) {
    const row = document.createElement("tr");
    const cell = createElement("td", "loading-cell", message);

    cell.colSpan = 6;

    row.appendChild(cell);

    return row;
  }

  /* ------------------------------
     SUMMARY
  ------------------------------ */

  function renderSummary() {
    if (!recordsAvailable) {
      setText(elements.totalPayments, "—");
      setText(elements.successfulPayments, "—");
      setText(elements.pendingPayments, "—");
      setText(elements.totalRefunds, "—");

      return;
    }

    const successfulPayments = transactions.filter(
      (transaction) =>
        transaction.type === "payment" &&
        transaction.status === "successful"
    ).length;

    const pendingPayments = transactions.filter(
      (transaction) =>
        transaction.type === "payment" &&
        transaction.status === "pending"
    ).length;

    const refunds = transactions.filter(
      (transaction) => transaction.type === "refund"
    ).length;

    setText(elements.totalPayments, transactions.length);
    setText(elements.successfulPayments, successfulPayments);
    setText(elements.pendingPayments, pendingPayments);
    setText(elements.totalRefunds, refunds);
  }

  /* ------------------------------
     FILTER EVENTS
  ------------------------------ */

  [
    elements.transactionSearch,
    elements.typeFilter,
    elements.statusFilter,
    elements.dateFilter
  ].forEach((element) => {
    element?.addEventListener("input", renderTransactions);
    element?.addEventListener("change", renderTransactions);
  });

  elements.resetFilters?.addEventListener("click", () => {
    if (elements.transactionSearch) {
      elements.transactionSearch.value = "";
    }

    if (elements.typeFilter) {
      elements.typeFilter.value = "all";
    }

    if (elements.statusFilter) {
      elements.statusFilter.value = "all";
    }

    if (elements.dateFilter) {
      elements.dateFilter.value = "newest";
    }

    renderTransactions();
  });

  /* ------------------------------
     SIGN OUT
  ------------------------------ */

  elements.signOutButton?.addEventListener("click", async () => {
    const confirmed = window.confirm(
      "Are you sure you want to sign out?"
    );

    if (!confirmed) {
      return;
    }

    /*
     * A production sign-out should terminate the authenticated
     * server session or use the configured authentication provider.
     *
     * Until that integration exists, this button only clears
     * the presentation name and redirects to the auth page.
     */

    try {
      localStorage.removeItem("nexusUserName");
      localStorage.removeItem("userName");
    } catch (error) {
      // Storage may be unavailable. Continue with navigation.
    }

    window.location.href = "auth.html";
  });

  /* ------------------------------
     INITIALIZE PAGE
  ------------------------------ */

  function initializePage() {
    setText(
      elements.currentYear,
      new Date().getFullYear()
    );

    loadAccountPresentation();

    /*
     * No transaction API is connected here.
     *
     * Do not mark records as available until an authenticated
     * backend has returned verified, authorized transaction data.
     */

    recordsAvailable = false;
    transactions = [];

    renderSummary();
    renderTransactions();

    if (elements.backendNotice) {
      elements.backendNotice.textContent =
        "The transaction backend is not connected to this page yet. " +
        "Your actual payment and token records will appear after secure " +
        "authentication, database access, and payment verification " +
        "are implemented.";
    }

    if (elements.emptyTitle) {
      elements.emptyTitle.textContent =
        "Transaction history is not connected yet";
    }

    if (elements.emptyMessage) {
      elements.emptyMessage.textContent =
        "This page is ready for integration. No transaction records " +
        "or payment totals are being invented or displayed as real.";
    }
  }

  initializePage();
});