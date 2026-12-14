"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("studentProfileForm");
    const feedback = document.getElementById("formFeedback");
    const profilePhotoInput = document.getElementById("profilePhoto");
    const avatar = document.getElementById("avatarInitials");
    const fullName = document.getElementById("fullName");
    const displayName = document.getElementById("displayName");
    const email = document.getElementById("email");
    const bioCount = document.getElementById("bioCount");

    const PROFILE_KEY = "nexus_student_profile";
    const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
    const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

    let photoDataUrl = "";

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

    function readLocalJSON(key) {
        try {
            return JSON.parse(localStorage.getItem(key) || "null");
        } catch (error) {
            console.warn(`Could not read ${key}.`, error);
            return null;
        }
    }

    function getInitials(name) {
        const words = String(name || "").trim().split(/\s+/).filter(Boolean);

        if (!words.length) {
            return "S";
        }

        return words.slice(0, 2)
            .map((word) => word.charAt(0).toUpperCase())
            .join("");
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

    function updateCompletion() {
        const checks = [
            fullName.value.trim().length > 1,
            displayName.value.trim().length > 0,
            email.value.trim().length > 0 && email.validity.valid,
            document.getElementById("phone").value.trim().length > 0,
            document.getElementById("institution").value !== "",
            document.getElementById("studentLevel").value !== "",
            document.getElementById("faculty").value.trim().length > 0,
            document.getElementById("department").value.trim().length > 0,
            document.getElementById("preferredArea").value !== "",
            document.getElementById("preferredType").value !== "",
            document.getElementById("maxBudget").value !== ""
        ];

        const completed = checks.filter(Boolean).length;
        const percentage = Math.round((completed / checks.length) * 100);

        document.getElementById("completionPercent").textContent =
            `${percentage}%`;

        document.getElementById("completionBar").style.width =
            `${percentage}%`;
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
        updateCompletion();
    }

    function updateBioCount() {
        const facultyField = document.getElementById("faculty");
        const departmentField = document.getElementById("department");

        // Keep the page's profile preview current as the user edits fields.
        bioCount.textContent = document.getElementById("bio").value.length;

        // Avoid unused-field warnings in browsers with strict debugging.
        void facultyField;
        void departmentField;
    }

    function getFormData() {
        const data = {};

        Array.from(form.elements).forEach((field) => {
            if (!field.name || field.type === "file" ||
                field.type === "button" || field.type === "submit") {
                return;
            }

            if (field.type === "checkbox") {
                data[field.name] = field.checked;
            } else {
                data[field.name] = field.value.trim();
            }
        });

        data.preferredAmenities = Array.from(
            form.querySelectorAll(
                'input[name="preferredAmenities"]:checked'
            )
        ).map((checkbox) => checkbox.value);

        data.photoDataUrl = photoDataUrl;
        data.updatedAt = new Date().toISOString();

        return data;
    }

    function applyProfile(profile) {
        Object.entries(profile).forEach(([key, value]) => {
            if (["photoDataUrl", "updatedAt", "preferredAmenities"].includes(key)) {
                return;
            }

            const field = form.elements.namedItem(key);

            if (!field || value === undefined || value === null) {
                return;
            }

            if (field.type === "checkbox") {
                field.checked = Boolean(value);
            } else if (typeof value === "string") {
                field.value = value;
            }
        });

        if (Array.isArray(profile.preferredAmenities)) {
            form.querySelectorAll(
                'input[name="preferredAmenities"]'
            ).forEach((checkbox) => {
                checkbox.checked = profile.preferredAmenities.includes(
                    checkbox.value
                );
            });
        }

        photoDataUrl = profile.photoDataUrl || "";

        updateBioCount();
        updateOverview();
    }

    function getCurrentDateString() {
        const now = new Date();

        return [
            now.getFullYear(),
            String(now.getMonth() + 1).padStart(2, "0"),
            String(now.getDate()).padStart(2, "0")
        ].join("-");
    }

    document.getElementById("moveInDate").min = getCurrentDateString();

    // Load saved student profile and fill missing fields from preview identity.
    const savedProfile = readLocalJSON(PROFILE_KEY) || {};
    const previewIdentity = readLocalJSON("nexus_user") || {};

    const initialProfile = {
        fullName: savedProfile.fullName || previewIdentity.name || "",
        displayName: savedProfile.displayName || "",
        email: savedProfile.email || previewIdentity.email || "",
        phone: savedProfile.phone || "",
        institution: savedProfile.institution || "University of Port Harcourt",
        studentLevel: savedProfile.studentLevel || "",
        faculty: savedProfile.faculty || "",
        department: savedProfile.department || "",
        preferredArea: savedProfile.preferredArea || "",
        preferredType: savedProfile.preferredType || "",
        minBudget: savedProfile.minBudget || "",
        maxBudget: savedProfile.maxBudget || "",
        moveInDate: savedProfile.moveInDate || "",
        showDisplayName: savedProfile.showDisplayName !== false,
        accommodationUpdates: savedProfile.accommodationUpdates === true,
        productUpdates: savedProfile.productUpdates === true,
        preferredAmenities: Array.isArray(savedProfile.preferredAmenities)
            ? savedProfile.preferredAmenities
            : [],
        photoDataUrl: savedProfile.photoDataUrl || ""
    };

    applyProfile(initialProfile);

    // Keep the profile preview updated while the user edits.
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

    // Save profile to this browser only.
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        clearFeedback();

        if (!form.checkValidity()) {
            form.reportValidity();
            showFeedback("Please correct the required fields.", "error");
            return;
        }

        const minimumBudget = document.getElementById("minBudget").value;
        const maximumBudget = document.getElementById("maxBudget").value;

        if (minimumBudget !== "" && Number(minimumBudget) < 0) {
            showFeedback("Minimum budget cannot be negative.", "error");
            document.getElementById("minBudget").focus();
            return;
        }

        if (maximumBudget !== "" && Number(maximumBudget) < 0) {
            showFeedback("Maximum budget cannot be negative.", "error");
            document.getElementById("maxBudget").focus();
            return;
        }

        if (
            minimumBudget !== "" &&
            maximumBudget !== "" &&
            Number(minimumBudget) > Number(maximumBudget)
        ) {
            showFeedback(
                "Your minimum budget cannot exceed your maximum budget.",
                "error"
            );

            document.getElementById("minBudget").focus();
            return;
        }

        const profile = getFormData();

        try {
            localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));

            updateOverview();

            showFeedback(
                "Student profile saved in this browser. It has not been uploaded to NEXUS, and student status has not been verified.",
                "success"
            );
        } catch (error) {
            console.error("Could not save student profile.", error);

            showFeedback(
                "Could not save your profile. Try a smaller photo or free some browser storage.",
                "error"
            );
        }
    });

    // Reset to the last locally saved profile.
    document.getElementById("resetProfile").addEventListener("click", () => {
        const confirmed = window.confirm(
            "Discard unsaved changes and restore your last saved student profile?"
        );

        if (!confirmed) {
            return;
        }

        const saved = readLocalJSON(PROFILE_KEY) || {};
        const identity = readLocalJSON("nexus_user") || {};

        applyProfile({
            fullName: saved.fullName || identity.name || "",
            displayName: saved.displayName || "",
            email: saved.email || identity.email || "",
            phone: saved.phone || "",
            institution: saved.institution || "University of Port Harcourt",
            studentLevel: saved.studentLevel || "",
            faculty: saved.faculty || "",
            department: saved.department || "",
            preferredArea: saved.preferredArea || "",
            preferredType: saved.preferredType || "",
            minBudget: saved.minBudget || "",
            maxBudget: saved.maxBudget || "",
            moveInDate: saved.moveInDate || "",
            showDisplayName: saved.showDisplayName !== false,
            accommodationUpdates: saved.accommodationUpdates === true,
            productUpdates: saved.productUpdates === true,
            preferredAmenities: Array.isArray(saved.preferredAmenities)
                ? saved.preferredAmenities
                : [],
            photoDataUrl: saved.photoDataUrl || ""
        });

        profilePhotoInput.value = "";
        clearFeedback();

        showFeedback(
            "Your last locally saved student profile has been restored.",
            "info"
        );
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
});