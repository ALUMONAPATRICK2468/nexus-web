"use strict";

/*
|--------------------------------------------------------------------------
| NEXUS ADMIN DASHBOARD
|--------------------------------------------------------------------------
|
| Current status:
| - Frontend navigation works.
| - Mobile sidebar works.
| - Search and filter controls are prepared.
| - Dashboard statistics remain unpopulated until trusted data is connected.
| - Administrative actions are deliberately disabled.
|
| IMPORTANT:
| A Supabase client existing in the browser does not prove that the current
| user is an administrator or that database operations are secure.
|
| Before enabling administrative operations:
| 1. Verify the signed-in user's identity.
| 2. Verify the admin role using a trusted backend or protected database role.
| 3. Configure Supabase Row Level Security policies.
| 4. Implement protected server-side operations.
| 5. Verify Squad payments on the server before token credits.
| 6. Make token credits and referral rewards idempotent.
|
|--------------------------------------------------------------------------
*/

(function () {
    const state = {
        currentSection: "overview",
        toastTimer: null
    };

    const elements = {
        sidebar: document.getElementById("adminSidebar"),
        sidebarToggle: document.getElementById("sidebarToggle"),
        sidebarOverlay: document.getElementById("sidebarOverlay"),
        pageTitle: document.getElementById("pageTitle"),
        connectionStatus: document.getElementById("connectionStatus"),
        securityNotice: document.getElementById("securityNotice"),
        toast: document.getElementById("adminToast"),

        propertySearch: document.getElementById("propertySearch"),
        propertyStatusFilter: document.getElementById("propertyStatusFilter"),

        userSearch: document.getElementById("userSearch"),
        userRoleFilter: document.getElementById("userRoleFilter"),

        referralSearch: document.getElementById("referralSearch"),
        referralStatusFilter: document.getElementById("referralStatusFilter"),

        pendingPropertyCount: document.getElementById("pendingPropertyCount")
    };

    const sectionTitles = {
        overview: "Overview",
        properties: "Property Reviews",
        users: "User Management",
        reports: "Reports",
        payments: "Payments & Tokens",
        referrals: "Referrals & Rewards",
        accommodation: "Accommodation Records"
    };

    /*
    |--------------------------------------------------------------------------
    | SAFE INITIAL STATE
    |--------------------------------------------------------------------------
    */

    function initializeDashboard() {
        setPreviewStatus();
        initializeNavigation();
        initializeSidebar();
        initializeFilters();
        initializeDisabledActions();

        // Do not invent statistics or display sample transactions as real data.
        // Real statistics will be loaded after secure backend integration.
        setEmptyStatistics();
    }

    function setPreviewStatus() {
        if (elements.connectionStatus) {
            elements.connectionStatus.innerHTML = `
                <span class="status-dot"></span>
                Backend not verified
            `;
        }

        if (elements.pendingPropertyCount) {
            elements.pendingPropertyCount.textContent = "—";
        }
    }

    function setEmptyStatistics() {
        document.querySelectorAll("[data-stat]").forEach((element) => {
            element.textContent = "—";
        });

        document.querySelectorAll("[data-referral-stat]").forEach((element) => {
            element.textContent = "—";
        });
    }

    /*
    |--------------------------------------------------------------------------
    | NAVIGATION
    |--------------------------------------------------------------------------
    */

    function initializeNavigation() {
        document.querySelectorAll("[data-section]").forEach((button) => {
            button.addEventListener("click", () => {
                const section = button.dataset.section;

                if (!sectionTitles[section]) {
                    return;
                }

                openSection(section);
            });
        });

        document.querySelectorAll("[data-open-section]").forEach((button) => {
            button.addEventListener("click", () => {
                const section = button.dataset.openSection;

                if (!sectionTitles[section]) {
                    return;
                }

                openSection(section);
            });
        });
    }

    function openSection(sectionName) {
        const targetSection = document.getElementById(
            `section-${sectionName}`
        );

        if (!targetSection) {
            return;
        }

        state.currentSection = sectionName;

        document.querySelectorAll(".admin-section").forEach((section) => {
            const isActive = section.id === `section-${sectionName}`;

            section.classList.toggle("active", isActive);
            section.hidden = !isActive;
        });

        document.querySelectorAll(".admin-navigation [data-section]").forEach(
            (button) => {
                const isActive = button.dataset.section === sectionName;

                button.classList.toggle("active", isActive);

                if (isActive) {
                    button.setAttribute("aria-current", "page");
                } else {
                    button.removeAttribute("aria-current");
                }
            }
        );

        if (elements.pageTitle) {
            elements.pageTitle.textContent = sectionTitles[sectionName];
        }

        closeSidebar();

        window.scrollTo({
            top: 0,
            behavior: window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
                ? "auto"
                : "smooth"
        });
    }

    /*
    |--------------------------------------------------------------------------
    | MOBILE SIDEBAR
    |--------------------------------------------------------------------------
    */

    function initializeSidebar() {
        if (elements.sidebarToggle) {
            elements.sidebarToggle.addEventListener("click", () => {
                const isOpen = elements.sidebar?.classList.contains("open");

                if (isOpen) {
                    closeSidebar();
                } else {
                    openSidebar();
                }
            });
        }

        if (elements.sidebarOverlay) {
            elements.sidebarOverlay.addEventListener("click", closeSidebar);
        }

        document.querySelectorAll(".admin-sidebar a").forEach((link) => {
            link.addEventListener("click", () => {
                closeSidebar();
            });
        });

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
    }

    function openSidebar() {
        if (!elements.sidebar) {
            return;
        }

        elements.sidebar.classList.add("open");

        if (elements.sidebarOverlay) {
            elements.sidebarOverlay.classList.add("show");
        }

        if (elements.sidebarToggle) {
            elements.sidebarToggle.setAttribute("aria-expanded", "true");
            elements.sidebarToggle.setAttribute(
                "aria-label",
                "Close navigation"
            );
        }

        document.body.style.overflow = "hidden";
    }

    function closeSidebar() {
        elements.sidebar?.classList.remove("open");
        elements.sidebarOverlay?.classList.remove("show");

        if (elements.sidebarToggle) {
            elements.sidebarToggle.setAttribute("aria-expanded", "false");
            elements.sidebarToggle.setAttribute(
                "aria-label",
                "Open navigation"
            );
        }

        document.body.style.overflow = "";
    }

    /*
    |--------------------------------------------------------------------------
    | SEARCH AND FILTER PREPARATION
    |--------------------------------------------------------------------------
    |
    | These controls are ready for integration with database-backed records.
    | No fake records are created to make the filters appear functional.
    |
    */

    function initializeFilters() {
        const filterConfigurations = [
            {
                search: elements.propertySearch,
                filter: elements.propertyStatusFilter,
                tableId: "propertiesTable",
                emptyMessage: "No property records loaded."
            },
            {
                search: elements.userSearch,
                filter: elements.userRoleFilter,
                tableId: "usersTable",
                emptyMessage: "No user records loaded."
            },
            {
                search: elements.referralSearch,
                filter: elements.referralStatusFilter,
                tableId: "referralsTable",
                emptyMessage: "No referral records loaded."
            }
        ];

        filterConfigurations.forEach((configuration) => {
            const search = configuration.search;
            const filter = configuration.filter;

            if (search) {
                search.addEventListener("input", () => {
                    showFilterNotice(configuration);
                });
            }

            if (filter) {
                filter.addEventListener("change", () => {
                    showFilterNotice(configuration);
                });
            }
        });
    }

    function showFilterNotice(configuration) {
        const table = document.getElementById(configuration.tableId);

        if (!table) {
            return;
        }

        const hasRecords = table.querySelector(
            "tr[data-record-id]"
        );

        if (hasRecords) {
            return;
        }

        const searchValue = configuration.search
            ? configuration.search.value.trim()
            : "";

        const filterValue = configuration.filter
            ? configuration.filter.value
            : "all";

        if (searchValue || filterValue !== "all") {
            showToast(
                "Connect the authorized database to search and filter real records."
            );
        }
    }

    /*
    |--------------------------------------------------------------------------
    | DISABLED ADMINISTRATIVE ACTIONS
    |--------------------------------------------------------------------------
    |
    | Approving properties, changing account statuses, authorizing rewards,
    | and manually adjusting token balances must use protected backend
    | operations. They are not implemented by this frontend.
    |
    */

    function initializeDisabledActions() {
        document.querySelectorAll("[data-admin-action]").forEach((button) => {
            button.disabled = true;
            button.setAttribute("aria-disabled", "true");
        });
    }

    function showToast(message) {
        if (!elements.toast) {
            return;
        }

        elements.toast.textContent = message;
        elements.toast.classList.add("show");

        if (state.toastTimer) {
            window.clearTimeout(state.toastTimer);
        }

        state.toastTimer = window.setTimeout(() => {
            elements.toast.classList.remove("show");
        }, 3800);
    }

    /*
    |--------------------------------------------------------------------------
    | FUTURE BACKEND INTEGRATION
    |--------------------------------------------------------------------------
    |
    | Do not enable admin operations simply because window.supabase exists.
    | Client configuration is not authorization.
    |
    | When the backend is ready, implement protected operations for:
    |
    | Properties:
    | - Fetch approved, pending, and rejected property records.
    | - Approve or reject submissions after server-side authorization.
    | - Only expose approved and available listings publicly.
    |
    | Tokens:
    | - Verify Squad payments on the server.
    | - Enforce the minimum purchase of two tokens per transaction.
    | - Credit tokens once per verified payment reference.
    | - Deduct one token for a first-time property unlock.
    | - Allow repeat access to a previously unlocked property without
    |   deducting another token.
    | - Never let the browser directly modify wallet balances.
    |
    | Referrals:
    | - Fetch referral records from the authorized backend.
    | - Validate referral ownership and eligibility.
    | - Prevent self-referrals and duplicate reward issuance where applicable.
    | - Confirm the actual reward rules before issuing a reward.
    | - Record reward approval and payment references.
    | - Keep referral rewards separate from NEXUS token balances unless
    |   the actual business rules explicitly state otherwise.
    |
    | Security:
    | - Require authenticated administrator access.
    | - Enforce permissions in server-side code and database policies.
    | - Record sensitive administrative actions in an audit log.
    |
    |--------------------------------------------------------------------------
    */

    document.addEventListener("DOMContentLoaded", initializeDashboard);
})();