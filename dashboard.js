"use strict";

/*
|--------------------------------------------------------------------------
| NEXUS STUDENT DASHBOARD
|--------------------------------------------------------------------------
|
| Current frontend capabilities:
| - Responsive mobile navigation.
| - Student display-name placeholders.
| - Saved-property preview from the existing favorites localStorage key.
| - Dashboard year and interface updates.
| - Safe preview status for wallet and rewards.
| - Sign-out integration when Supabase authentication is configured.
|
| IMPORTANT:
| This file does not invent token balances, reward points, or profile status.
| Actual account data must come from authenticated, authorized backend queries.
|
|--------------------------------------------------------------------------
*/

(function () {
    const elements = {
        sidebar: document.getElementById("sidebar"),
        sidebarOverlay: document.getElementById("sidebar-overlay"),
        menuToggle: document.getElementById("menu-toggle"),
        logoutButton: document.getElementById("logout-btn"),

        sidebarName: document.getElementById("sidebar-name"),
        sidebarAvatar: document.getElementById("sidebar-avatar"),

        topbarName: document.getElementById("topbar-name"),
        topbarAvatar: document.getElementById("topbar-avatar"),

        welcomeName: document.getElementById("welcome-name"),

        savedCount: document.getElementById("saved-count"),
        tokenCount: document.getElementById("token-count"),
        rewardCount: document.getElementById("reward-count"),
        profileStatus: document.getElementById("profile-status"),

        savedProperties: document.getElementById("saved-properties"),
        dashboardNotice: document.getElementById("dashboard-notice"),

        toast: document.getElementById("dashboard-toast")
    };

    const config = {
        /*
         * Change this only if your favorites page uses a different key.
         *
         * This supports the existing frontend favorites preview.
         * It does not replace secure database-backed favorites.
         */
        favoritesStorageKey: "nexusFavorites",

        /*
         * Keep false until secure backend queries are implemented.
         */
        backendConnected: false
    };

    let toastTimer = null;

    /*
    |--------------------------------------------------------------------------
    | INITIALIZATION
    |--------------------------------------------------------------------------
    */

    function initializeDashboard() {
        setCurrentYear();
        initializeMobileNavigation();
        initializeStudentDisplay();
        initializePreviewStatistics();
        renderSavedProperties();
        initializeSignOut();
    }

    /*
    |--------------------------------------------------------------------------
    | CURRENT YEAR
    |--------------------------------------------------------------------------
    */

    function setCurrentYear() {
        const year = new Date().getFullYear();

        document.querySelectorAll("[data-current-year]").forEach((element) => {
            element.textContent = String(year);
        });
    }

    /*
    |--------------------------------------------------------------------------
    | STUDENT DISPLAY
    |--------------------------------------------------------------------------
    |
    | The default name is a display placeholder, not an authenticated identity.
    | Replace it with a name obtained from the authenticated profile once
    | your real Supabase profile integration is implemented.
    |
    */

    function initializeStudentDisplay() {
        const displayName = "Student";

        setText(elements.sidebarName, displayName);
        setText(elements.topbarName, displayName);
        setText(elements.welcomeName, displayName);

        const initial = displayName.charAt(0).toUpperCase() || "S";

        setText(elements.sidebarAvatar, initial);
        setText(elements.topbarAvatar, initial);
    }

    function setText(element, value) {
        if (element) {
            element.textContent = value;
        }
    }

    /*
    |--------------------------------------------------------------------------
    | PREVIEW STATISTICS
    |--------------------------------------------------------------------------
    */

    function initializePreviewStatistics() {
        /*
         * Token count:
         * Do not read a token balance from localStorage. A browser-controlled
         * value must never be treated as the student's authoritative balance.
         */
        setText(elements.tokenCount, "—");

        /*
         * Reward points:
         * Referral rewards and token balances are different concepts.
         * Only display actual rewards after the backend returns authorized data.
         */
        setText(elements.rewardCount, "—");

        /*
         * Profile status:
         * Do not mark the account as complete or verified without checking
         * the student's actual profile record.
         */
        setText(elements.profileStatus, "Not connected");

        if (!config.backendConnected && elements.dashboardNotice) {
            elements.dashboardNotice.innerHTML = `
                <i class="fa-solid fa-circle-info"></i>
                <p>
                    <strong>Preview mode:</strong>
                    Live token balances, reward points, profile status,
                    and database statistics have not been connected yet.
                </p>
            `;
        }
    }

    /*
    |--------------------------------------------------------------------------
    | MOBILE NAVIGATION
    |--------------------------------------------------------------------------
    */

    function initializeMobileNavigation() {
        if (elements.menuToggle) {
            elements.menuToggle.addEventListener("click", () => {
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

        document.querySelectorAll(".sidebar a").forEach((link) => {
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
        elements.sidebarOverlay?.classList.add("show");

        if (elements.menuToggle) {
            elements.menuToggle.setAttribute("aria-expanded", "true");
            elements.menuToggle.setAttribute("aria-label", "Close navigation");
        }

        document.body.style.overflow = "hidden";
    }

    function closeSidebar() {
        elements.sidebar?.classList.remove("open");
        elements.sidebarOverlay?.classList.remove("show");

        if (elements.menuToggle) {
            elements.menuToggle.setAttribute("aria-expanded", "false");
            elements.menuToggle.setAttribute("aria-label", "Open navigation");
        }

        document.body.style.overflow = "";
    }

    /*
    |--------------------------------------------------------------------------
    | SAVED PROPERTIES
    |--------------------------------------------------------------------------
    |
    | This is a compatibility renderer for simple localStorage favorites.
    |
    | It supports:
    | - Arrays of property IDs.
    | - Arrays of objects containing property details.
    |
    | It does not invent missing properties or claim that a listing is live.
    |
    */

    function getSavedProperties() {
        try {
            const stored = localStorage.getItem(config.favoritesStorageKey);

            if (!stored) {
                return [];
            }

            const parsed = JSON.parse(stored);

            if (Array.isArray(parsed)) {
                return parsed;
            }

            if (parsed && Array.isArray(parsed.properties)) {
                return parsed.properties;
            }

            if (parsed && Array.isArray(parsed.favorites)) {
                return parsed.favorites;
            }

            return [];
        } catch (error) {
            console.warn(
                "NEXUS: Unable to read the saved-property preview.",
                error
            );

            return [];
        }
    }

    function normalizeSavedProperty(item) {
        if (typeof item === "string" || typeof item === "number") {
            return {
                id: String(item),
                title: `Saved property ${String(item)}`,
                location: "Open your saved properties to view details",
                image: "",
                isPreview: true
            };
        }

        if (!item || typeof item !== "object") {
            return null;
        }

        const id = item.id ?? item.property_id ?? item.propertyId;

        if (id === undefined || id === null || String(id).trim() === "") {
            return null;
        }

        return {
            id: String(id),

            title:
                item.title ||
                item.name ||
                item.property_name ||
                "Saved property",

            location:
                item.location ||
                item.address ||
                item.area ||
                "Location not available",

            image:
                item.image ||
                item.image_url ||
                item.imageUrl ||
                item.cover_image ||
                "",

            isPreview: item.isPreview === true
        };
    }

    function renderSavedProperties() {
        if (!elements.savedProperties) {
            return;
        }

        const properties = getSavedProperties()
            .map(normalizeSavedProperty)
            .filter(Boolean)
            .slice(0, 4);

        setText(
            elements.savedCount,
            String(getSavedProperties().length)
        );

        if (properties.length === 0) {
            renderSavedEmptyState();
            return;
        }

        elements.savedProperties.replaceChildren();

        properties.forEach((property) => {
            const item = document.createElement("article");
            item.className = "saved-property-item";

            const imageWrapper = document.createElement("div");
            imageWrapper.className = "saved-property-image";

            if (property.image && isSafeImageURL(property.image)) {
                const image = document.createElement("img");

                image.src = property.image;
                image.alt = property.title;
                image.loading = "lazy";

                image.addEventListener("error", () => {
                    image.remove();
                    imageWrapper.textContent = "⌂";
                    imageWrapper.classList.add("image-placeholder");
                }, { once: true });

                imageWrapper.appendChild(image);
            } else {
                imageWrapper.textContent = "⌂";
                imageWrapper.classList.add("image-placeholder");
            }

            const copy = document.createElement("div");
            copy.className = "saved-property-copy";

            const title = document.createElement("h3");
            title.textContent = property.title;

            const location = document.createElement("p");
            location.textContent = property.location;

            copy.append(title, location);

            const link = document.createElement("a");
            link.className = "saved-property-link";
            link.href = `property.html?id=${encodeURIComponent(property.id)}`;
            link.setAttribute("aria-label", `View ${property.title}`);

            const arrow = document.createElement("i");
            arrow.className = "fa-solid fa-arrow-right";

            link.appendChild(arrow);
            item.append(imageWrapper, copy, link);

            elements.savedProperties.appendChild(item);
        });
    }

    function renderSavedEmptyState() {
        elements.savedProperties.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">
                    <i class="fa-regular fa-heart"></i>
                </span>

                <h3>No saved properties loaded</h3>

                <p>
                    Save properties while exploring the marketplace
                    to build your accommodation shortlist.
                </p>

                <a href="marketplace.html" class="btn btn-primary">
                    Browse Lodges
                </a>
            </div>
        `;
    }

    function isSafeImageURL(value) {
        try {
            const url = new URL(value, window.location.href);

            return (
                url.protocol === "https:" ||
                (
                    url.protocol === "http:" &&
                    (
                        url.hostname === "localhost" ||
                        url.hostname === "127.0.0.1"
                    )
                )
            );
        } catch {
            return false;
        }
    }

    /*
    |--------------------------------------------------------------------------
    | SIGN OUT
    |--------------------------------------------------------------------------
    |
    | If a Supabase client is configured by supabase-config.js, use its
    | authentication sign-out method. If it is not available, do not pretend
    | that a real account session has been terminated.
    |
    */

    function initializeSignOut() {
        if (!elements.logoutButton) {
            return;
        }

        elements.logoutButton.addEventListener("click", handleSignOut);
    }

    async function handleSignOut() {
        const confirmed = window.confirm("Are you sure you want to sign out?");

        if (!confirmed) {
            return;
        }

        elements.logoutButton.disabled = true;

        try {
            const client = getSupabaseClient();

            if (client?.auth?.signOut) {
                const { error } = await client.auth.signOut();

                if (error) {
                    throw error;
                }

                window.location.href = "auth.html";
                return;
            }

            showToast(
                "Authentication is not connected. No server session was signed out."
            );
        } catch (error) {
            console.error("NEXUS sign-out error:", error);

            showToast(
                "Sign-out could not be completed. Please try again."
            );
        } finally {
            elements.logoutButton.disabled = false;
        }
    }

    function getSupabaseClient() {
        /*
         * Support common existing client names without assuming a specific
         * variable name in the user's configuration file.
         */
        if (window.nexusSupabase) {
            return window.nexusSupabase;
        }

        if (window.supabaseClient) {
            return window.supabaseClient;
        }

        if (window.supabase?.auth?.signOut) {
            return window.supabase;
        }

        return null;
    }

    /*
    |--------------------------------------------------------------------------
    | TOAST
    |--------------------------------------------------------------------------
    */

    function showToast(message) {
        if (!elements.toast) {
            window.alert(message);
            return;
        }

        elements.toast.textContent = message;
        elements.toast.classList.add("show");

        if (toastTimer) {
            window.clearTimeout(toastTimer);
        }

        toastTimer = window.setTimeout(() => {
            elements.toast.classList.remove("show");
        }, 3800);
    }

    /*
    |--------------------------------------------------------------------------
    | START
    |--------------------------------------------------------------------------
    */

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initializeDashboard,
            { once: true }
        );
    } else {
        initializeDashboard();
    }
})();