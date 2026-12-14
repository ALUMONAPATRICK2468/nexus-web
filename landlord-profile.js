"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("landlordProfileForm");
    const feedback = document.getElementById("formFeedback");
    const profilePhotoInput = document.getElementById("profilePhoto");
    const avatar = document.getElementById("avatarInitials");
    const fullName = document.getElementById("fullName");
    const displayName = document.getElementById("displayName");
    const email = document.getElementById("email");
    const bio = document.getElementById("bio");
    const bioCount = document.getElementById("bioCount");

    const PROFILE_KEY = "nexus_landlord_profile";
    const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
    const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

    let originalProfile = {};
    let photoDataUrl = "";
    let currentObjectUrl = null;

    document.getElementById("currentYear").textContent =
        new Date().getFullYear();

    // Mobile navigation
    const menuToggle = document.getElementById("menuToggle");
    const topNav = document.getElementById("topNav");
    const sidebar = document.getElementById("sidebar");

    menuToggle.addEventListener("click", () => {
        const isOpen = topNav.classList.toggle("open");
        sidebar.classList.toggle("open", isOpen);
        menuToggle.setAttribute("aria-expanded", String(isOpen));

        menuToggle.querySelector("i").className = isOpen
            ? "fa-solid fa-xmark"
            : "fa-solid fa-bars";
    });

    function showFeedback(message, type = "info") {
        feedback.textContent = message;
        feedback.className = `form-feedback show ${type}`;
    }

    function clearFeedback() {
        feedback.textContent = "";
        feedback.className = "form-feedback";
    }

    function getSavedProfile() {
        try {
            const raw = localStorage.getItem(PROFILE_KEY);
            return raw ? JSON.parse(raw) : {};
        } catch (error) {
            console.warn("Could not read saved profile.", error);
            return {};
        }
    }

    function getPreviewIdentity() {
        try {
            return JSON.parse(localStorage.getItem("nexus_user") || "null") || {};
        } catch {
            return {};
        }
    }

    function setField(name, value) {
        const field = form.elements.namedItem(name);

        if (!field || value === undefined || value === null) {
            return;
        }

        if (field.type === "checkbox") {
            field.checked = Boolean(value);
        } else if (typeof value === "string") {
            field.value = value;
        }
    }

    function getProfileData() {
        const data = {};

        Array.from(form.elements).forEach((field) => {
            if (!field.name || field.type === "file" || field.type === "button" ||
                field.type === "submit") {
                return;
            }

            if (field.type === "checkbox") {
                data[field.name] = field.checked;
            } else {
                data[field.name] = field.value.trim();
            }
        });

        data.updatedAt = new Date().toISOString();

        return data;
    }

    function getInitials(name) {
        const words = String(name || "").trim().split(/\s+/).filter(Boolean);

        if (!words.length) {
            return "L";
        }

        return words.slice(0, 2).map((word) => word[0].toUpperCase()).join("");
    }

    function updateAvatar(name) {
        if (photoDataUrl) {
            avatar.style.backgroundImage = `url("${photoDataUrl}")`;
            avatar.classList.add("has-photo");
            avatar.textContent = "";
            return;
        }

        avatar.style.backgroundImage = "";
        avatar.classList.remove("has-photo");
        avatar.textContent = getInitials(name);
    }

    function updateOverview() {
        const name = fullName.value.trim();
        const shownName = document.getElementById("showDisplayName").checked
            ? (displayName.value.trim() || name)
            : name;

        document.getElementById("overviewName").textContent =
            shownName || "Your name";

        document.getElementById("overviewEmail").textContent =
            email.value.trim() || "Add your email address";

        updateAvatar(shownName || name);

        const verificationBadge = document.getElementById("verificationBadge");

        verificationBadge.innerHTML =
            '<i class="fa-solid fa-circle-exclamation"></i> Not verified';

        verificationBadge.className = "badge badge-unverified";

        updateCompletion();
    }

    function updateCompletion() {
        const checks = [
            fullName.value.trim().length > 1,
            displayName.value.trim().length > 0,
            email.validity.valid && email.value.trim().length > 0,
            document.getElementById("phone").value.trim().length > 0,
            document.getElementById("businessName").value.trim().length > 0,
            document.getElementById("serviceArea").value !== "",
            document.getElementById("yearsExperience").value !== "",
            bio.value.trim().length >= 30
        ];

        const completed = checks.filter(Boolean).length;
        const percentage = Math.round((completed / checks.length) * 100);

        document.getElementById("completionPercent").textContent =
            `${percentage}%`;

        document.getElementById("completionBar").style.width =
            `${percentage}%`;
    }

    function updateBioCount() {
        bioCount.textContent = bio.value.length;
    }

    function applyProfile(profile) {
        Object.entries(profile).forEach(([key, value]) => {
            if (key === "updatedAt" || key === "photoDataUrl") {
                return;
            }

            setField(key, value);
        });

        photoDataUrl = profile.photoDataUrl || "";

        updateBioCount();
        updateOverview();
    }

    // Load the saved profile first, then use the preview identity
    // for missing name/email fields when available.
    const savedProfile = getSavedProfile();
    const previewIdentity = getPreviewIdentity();

    originalProfile = { ...savedProfile };

    const initialProfile = {
        fullName: savedProfile.fullName || previewIdentity.name || "",
        displayName: savedProfile.displayName || "",
        email: savedProfile.email || previewIdentity.email || "",
        phone: savedProfile.phone || "",
        businessName: savedProfile.businessName || "",
        landlordType: savedProfile.landlordType || "property-owner",
        serviceArea: savedProfile.serviceArea || "",
        yearsExperience: savedProfile.yearsExperience || "",
        bio: savedProfile.bio || "",
        showDisplayName: savedProfile.showDisplayName !== false,
        showPhone: savedProfile.showPhone === true,
        productUpdates: savedProfile.productUpdates === true,
        photoDataUrl: savedProfile.photoDataUrl || ""
    };

    applyProfile(initialProfile);

    // Refresh the preview and completion meter as fields change.
    form.addEventListener("input", () => {
        updateBioCount();
        updateOverview();
        clearFeedback();
    });

    form.addEventListener("change", () => {
        updateOverview();
        clearFeedback();
    });

    // Profile photo preview.
    profilePhotoInput.addEventListener("change", () => {
        const file = profilePhotoInput.files && profilePhotoInput.files[0];

        if (!file) {
            return;
        }

        if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
            showFeedback("Choose a JPG, PNG or WEBP image.", "error");
            profilePhotoInput.value = "";
            return;
        }

        if (file.size > MAX_PHOTO_SIZE) {
            showFeedback("Your profile photo must be 5 MB or smaller.", "error");
            profilePhotoInput.value = "";
            return;
        }

        if (currentObjectUrl) {
            URL.revokeObjectURL(currentObjectUrl);
            currentObjectUrl = null;
        }

        const reader = new FileReader();

        reader.onload = () => {
            if (typeof reader.result !== "string") {
                showFeedback("The selected image could not be read.", "error");
                return;
            }

            photoDataUrl = reader.result;
            updateOverview();
            showFeedback(
                "Photo preview updated. Save your profile to store it in this browser.",
                "info"
            );
        };

        reader.onerror = () => {
            showFeedback("The selected image could not be read.", "error");
        };

        reader.readAsDataURL(file);
    });

    // Save profile details locally.
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        clearFeedback();

        if (!form.checkValidity()) {
            form.reportValidity();
            showFeedback("Please correct the required fields.", "error");
            return;
        }

        if (fullName.value.trim().length < 2) {
            fullName.focus();
            showFeedback("Enter your full name.", "error");
            return;
        }

        const profile = getProfileData();
        profile.photoDataUrl = photoDataUrl;

        try {
            localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
            originalProfile = { ...profile };

            updateOverview();

            showFeedback(
                "Profile saved in this browser. These changes have not been sent to a NEXUS server, and your identity is not verified.",
                "success"
            );
        } catch (error) {
            console.error("Could not save profile.", error);

            showFeedback(
                "The profile could not be saved. The image may be too large for browser storage. Try a smaller photo.",
                "error"
            );
        }
    });

    // Restore the last saved version.
    document.getElementById("resetProfile").addEventListener("click", () => {
        const confirmed = window.confirm(
            "Discard your unsaved changes and restore the last locally saved profile?"
        );

        if (!confirmed) {
            return;
        }

        const saved = getSavedProfile();
        const identity = getPreviewIdentity();

        const profileToRestore = {
            fullName: saved.fullName || identity.name || "",
            displayName: saved.displayName || "",
            email: saved.email || identity.email || "",
            phone: saved.phone || "",
            businessName: saved.businessName || "",
            landlordType: saved.landlordType || "property-owner",
            serviceArea: saved.serviceArea || "",
            yearsExperience: saved.yearsExperience || "",
            bio: saved.bio || "",
            showDisplayName: saved.showDisplayName !== false,
            showPhone: saved.showPhone === true,
            productUpdates: saved.productUpdates === true,
            photoDataUrl: saved.photoDataUrl || ""
        };

        applyProfile(profileToRestore);
        profilePhotoInput.value = "";
        clearFeedback();

        showFeedback("Your last locally saved profile has been restored.", "info");
    });

    // Preview-only sign-out handler.
    const signOutLink = document.getElementById("signOutLink");

    if (previewIdentity && (previewIdentity.email || previewIdentity.name)) {
        signOutLink.innerHTML =
            '<i class="fa-solid fa-right-from-bracket"></i> Sign out';

        signOutLink.addEventListener("click", (event) => {
            event.preventDefault();
            localStorage.removeItem("nexus_user");
            window.location.href = "auth.html";
        });
    }

    window.addEventListener("pagehide", () => {
        if (currentObjectUrl) {
            URL.revokeObjectURL(currentObjectUrl);
        }
    });
});