"use strict";

/* =====================================================
   NEXUS WEBSITE
   Homepage JavaScript
   ===================================================== */


/* ================= DOM ELEMENTS ================= */

const menuToggle = document.getElementById("menuToggle");
const mainNavigation = document.getElementById("mainNavigation");

const heroSearchForm = document.getElementById("heroSearchForm");
const heroLocation = document.getElementById("heroLocation");

const siteNotice = document.getElementById("siteNotice");
const currentYear = document.getElementById("currentYear");


/* ================= NOTIFICATION SYSTEM ================= */

let noticeTimer = null;

function showNotice(message, duration = 3500) {

    if (!siteNotice) {
        return;
    }

    siteNotice.textContent = message;
    siteNotice.hidden = false;

    if (noticeTimer) {
        clearTimeout(noticeTimer);
    }

    noticeTimer = setTimeout(() => {

        siteNotice.hidden = true;

    }, duration);

}


/* ================= MOBILE NAVIGATION ================= */

function closeMobileMenu() {

    if (!menuToggle || !mainNavigation) {
        return;
    }

    menuToggle.setAttribute("aria-expanded", "false");

    menuToggle.setAttribute(
        "aria-label",
        "Open navigation menu"
    );

    mainNavigation.classList.remove("is-open");

}


function openMobileMenu() {

    if (!menuToggle || !mainNavigation) {
        return;
    }

    menuToggle.setAttribute("aria-expanded", "true");

    menuToggle.setAttribute(
        "aria-label",
        "Close navigation menu"
    );

    mainNavigation.classList.add("is-open");

}


if (menuToggle && mainNavigation) {

    menuToggle.addEventListener("click", () => {

        const isExpanded =
            menuToggle.getAttribute("aria-expanded") === "true";

        if (isExpanded) {

            closeMobileMenu();

        } else {

            openMobileMenu();

        }

    });


    /*
     * Close the mobile menu after a navigation link
     * is selected.
     */

    mainNavigation.querySelectorAll("a").forEach((link) => {

        link.addEventListener("click", () => {

            closeMobileMenu();

        });

    });


    /*
     * Close the menu when the user taps outside it.
     */

    document.addEventListener("click", (event) => {

        const clickedInsideNavigation =
            mainNavigation.contains(event.target);

        const clickedMenuButton =
            menuToggle.contains(event.target);

        if (
            !clickedInsideNavigation &&
            !clickedMenuButton
        ) {

            closeMobileMenu();

        }

    });


    /*
     * Close the mobile navigation when the screen
     * becomes wider than the mobile breakpoint.
     */

    window.addEventListener("resize", () => {

        if (window.innerWidth > 600) {

            closeMobileMenu();

        }

    });

}


/* ================= ACCOMMODATION SEARCH ================= */

/*
 * The search form sends the entered location to
 * marketplace.html using a URL query parameter.
 *
 * Example:
 * marketplace.html?location=Choba
 *
 * The marketplace page will use this parameter
 * when its search functionality is implemented.
 */

if (heroSearchForm && heroLocation) {

    heroSearchForm.addEventListener("submit", (event) => {

        event.preventDefault();

        const location = heroLocation.value.trim();

        const destination = new URL(
            "marketplace.html",
            window.location.href
        );

        if (location.length > 0) {

            destination.searchParams.set(
                "location",
                location
            );

        }

        window.location.href = destination.href;

    });

}


/* ================= COPYRIGHT YEAR ================= */

if (currentYear) {

    currentYear.textContent = new Date().getFullYear();

}


/* ================= LOCAL PAGE NAVIGATION ================= */

/*
 * If a user selects a link to a section on the current
 * page, close the mobile menu before navigating.
 */

document.querySelectorAll('a[href^="#"]').forEach((link) => {

    link.addEventListener("click", (event) => {

        const targetId = link.getAttribute("href");

        if (!targetId || targetId === "#") {
            return;
        }

        const target = document.querySelector(targetId);

        if (!target) {
            return;
        }

        closeMobileMenu();

    });

});


/* ================= IMAGE ERROR HANDLING ================= */

/*
 * Remote images require an internet connection.
 * If an image fails to load, the containing element
 * retains its background instead of breaking the layout.
 */

document.querySelectorAll("img").forEach((imageElement) => {

    imageElement.addEventListener("error", () => {

        imageElement.classList.add("image-load-error");

        imageElement.removeAttribute("src");

    });

});


/* ================= INITIALIZATION ================= */

document.addEventListener("DOMContentLoaded", () => {

    closeMobileMenu();

});