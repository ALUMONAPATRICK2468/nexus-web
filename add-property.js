"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("propertyForm");
    const photoInput = document.getElementById("propertyPhotos");
    const choosePhotosButton = document.getElementById("choosePhotos");
    const photoPreview = document.getElementById("photoPreview");
    const photoStatus = document.getElementById("photoStatus");
    const uploadBox = document.getElementById("uploadBox");
    const formMessage = document.getElementById("formMessage");
    const saveDraftButton = document.getElementById("saveDraft");
    const clearDraftButton = document.getElementById("clearDraft");
    const description = document.getElementById("description");
    const descriptionCount = document.getElementById("descriptionCount");
    const annualRent = document.getElementById("annualRent");
    const extraFees = document.getElementById("extraFees");
    const rentFormatted = document.getElementById("rentFormatted");
    const availableDate = document.getElementById("availableDate");

    const DRAFT_KEY = "nexus_property_draft";
    const MAX_PHOTOS = 6;
    const MAX_FILE_SIZE = 5 * 1024 * 1024;
    const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

    let selectedPhotos = [];
    let objectUrls = [];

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

        const icon = menuToggle.querySelector("i");
        icon.className = isOpen
            ? "fa-solid fa-xmark"
            : "fa-solid fa-bars";
    });

    // Optional preview identity only. This does not authenticate the user.
    try {
        const savedUser = JSON.parse(localStorage.getItem("nexus_user") || "null");

        const signOutLink = document.getElementById("signOutLink");

        if (savedUser && (savedUser.email || savedUser.name)) {
            signOutLink.innerHTML =
                '<i class="fa-solid fa-right-from-bracket"></i> Sign out';

            signOutLink.addEventListener("click", (event) => {
                event.preventDefault();

                localStorage.removeItem("nexus_user");
                window.location.href = "auth.html";
            });
        }
    } catch (error) {
        console.warn("Preview identity could not be read.", error);
    }

    // Prevent choosing an availability date in the past.
    const today = new Date();
    const localToday = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");

    availableDate.min = localToday;

    // Character counter
    function updateDescriptionCount() {
        descriptionCount.textContent = description.value.length;
    }

    description.addEventListener("input", updateDescriptionCount);
    updateDescriptionCount();

    // Rent display
    function formatNaira(value) {
        return new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: "NGN",
            maximumFractionDigits: 0
        }).format(value);
    }

    function updateRentDisplay() {
        const rent = Number(annualRent.value);
        const fees = Number(extraFees.value || 0);

        if (annualRent.value !== "" && Number.isFinite(rent) && rent > 0) {
            const total = rent + (Number.isFinite(fees) ? fees : 0);

            rentFormatted.textContent =
                `Annual rent: ${formatNaira(rent)}. ` +
                `Rent plus stated additional fees: ${formatNaira(total)}.`;
        } else {
            rentFormatted.textContent = "Enter the yearly rent in naira.";
        }
    }

    annualRent.addEventListener("input", updateRentDisplay);
    extraFees.addEventListener("input", updateRentDisplay);

    // Form message helper
    function showMessage(message, type = "info") {
        formMessage.textContent = message;
        formMessage.className = `form-message show ${type}`;
    }

    function clearMessage() {
        formMessage.textContent = "";
        formMessage.className = "form-message";
    }

    // Photo preview helpers
    function releaseObjectUrls() {
        objectUrls.forEach((url) => URL.revokeObjectURL(url));
        objectUrls = [];
    }

    function setPhotoStatus(message, isError = false) {
        photoStatus.textContent = message;
        photoStatus.classList.toggle("error", isError);
    }

    function renderPhotos() {
        releaseObjectUrls();
        photoPreview.replaceChildren();

        selectedPhotos.forEach((file, index) => {
            const imageUrl = URL.createObjectURL(file);
            objectUrls.push(imageUrl);

            const card = document.createElement("div");
            card.className = "photo-card";

            const image = document.createElement("img");
            image.src = imageUrl;
            image.alt = `Selected property photo ${index + 1}`;

            const removeButton = document.createElement("button");
            removeButton.type = "button";
            removeButton.className = "photo-remove";
            removeButton.setAttribute("aria-label", `Remove photo ${index + 1}`);
            removeButton.innerHTML = '<i class="fa-solid fa-trash"></i>';

            removeButton.addEventListener("click", () => {
                selectedPhotos.splice(index, 1);
                renderPhotos();
                setPhotoStatus(
                    `${selectedPhotos.length} of ${MAX_PHOTOS} photos selected.`
                );
            });

            const info = document.createElement("div");
            info.className = "photo-card-info";
            info.textContent =
                `${file.name} · ${(file.size / (1024 * 1024)).toFixed(2)} MB`;

            card.append(image, removeButton, info);
            photoPreview.appendChild(card);
        });
    }

    function addPhotos(files) {
        clearMessage();

        const incomingFiles = Array.from(files);
        const errors = [];
        const validFiles = [];

        for (const file of incomingFiles) {
            if (!ALLOWED_TYPES.includes(file.type)) {
                errors.push(`${file.name}: use JPG, PNG or WEBP.`);
                continue;
            }

            if (file.size > MAX_FILE_SIZE) {
                errors.push(`${file.name}: exceeds the 5 MB limit.`);
                continue;
            }

            if (file.size === 0) {
                errors.push(`${file.name}: the file is empty.`);
                continue;
            }

            validFiles.push(file);
        }

        for (const file of validFiles) {
            if (selectedPhotos.length >= MAX_PHOTOS) {
                errors.push(`Only ${MAX_PHOTOS} photos can be selected.`);
                break;
            }

            const duplicate = selectedPhotos.some((existing) =>
                existing.name === file.name &&
                existing.size === file.size &&
                existing.lastModified === file.lastModified
            );

            if (duplicate) {
                continue;
            }

            selectedPhotos.push(file);
        }

        renderPhotos();

        const status =
            `${selectedPhotos.length} of ${MAX_PHOTOS} photos selected.`;

        setPhotoStatus(
            errors.length ? `${status} ${errors.join(" ")}` : status,
            errors.length > 0
        );

        // Allow the same file to be selected again after removal.
        photoInput.value = "";
    }

    choosePhotosButton.addEventListener("click", () => {
        photoInput.click();
    });

    photoInput.addEventListener("change", () => {
        addPhotos(photoInput.files);
    });

    // Drag-and-drop photo selection
    uploadBox.addEventListener("dragover", (event) => {
        event.preventDefault();
        uploadBox.classList.add("drag-over");
    });

    uploadBox.addEventListener("dragleave", () => {
        uploadBox.classList.remove("drag-over");
    });

    uploadBox.addEventListener("drop", (event) => {
        event.preventDefault();
        uploadBox.classList.remove("drag-over");

        if (event.dataTransfer && event.dataTransfer.files) {
            addPhotos(event.dataTransfer.files);
        }
    });

    // Read form values
    function getFormData() {
        const data = Object.fromEntries(new FormData(form).entries());

        data.amenities = Array.from(
            form.querySelectorAll('input[name="amenities"]:checked')
        ).map((checkbox) => checkbox.value);

        data.savedAt = new Date().toISOString();

        return data;
    }

    // Drafts contain text fields only.
    // Photos are not persisted because local drafts cannot safely store uploaded files.
    function saveDraft(showConfirmation = true) {
        const data = getFormData();

        try {
            localStorage.setItem(DRAFT_KEY, JSON.stringify(data));

            if (showConfirmation) {
                showMessage(
                    "Draft saved in this browser only. Your property and photos have not been uploaded to NEXUS.",
                    "success"
                );
            }

            return true;
        } catch (error) {
            console.error("Unable to save property draft.", error);

            showMessage(
                "The draft could not be saved. Your browser may have storage disabled or full.",
                "error"
            );

            return false;
        }
    }

    function restoreDraft() {
        try {
            const rawDraft = localStorage.getItem(DRAFT_KEY);

            if (!rawDraft) {
                return;
            }

            const draft = JSON.parse(rawDraft);

            Object.entries(draft).forEach(([key, value]) => {
                if (["amenities", "savedAt", "photos"].includes(key)) {
                    return;
                }

                const field = form.elements.namedItem(key);

                if (field && typeof value === "string") {
                    field.value = value;
                }
            });

            if (Array.isArray(draft.amenities)) {
                draft.amenities.forEach((amenity) => {
                    const checkbox = Array.from(
                        form.querySelectorAll('input[name="amenities"]')
                    ).find((item) => item.value === amenity);

                    if (checkbox) {
                        checkbox.checked = true;
                    }
                });
            }

            updateDescriptionCount();
            updateRentDisplay();

            showMessage(
                "Your locally saved draft was restored. Previously selected photos must be chosen again.",
                "info"
            );
        } catch (error) {
            console.warn("Could not restore the saved property draft.", error);
        }
    }

    saveDraftButton.addEventListener("click", () => {
        saveDraft(true);
    });

    // Clear the form and remove the saved draft.
    clearDraftButton.addEventListener("click", () => {
        const confirmed = window.confirm(
            "Clear all entered information, remove the saved draft and remove selected photos?"
        );

        if (!confirmed) {
            return;
        }

        form.reset();
        selectedPhotos = [];
        renderPhotos();
        setPhotoStatus("");
        clearMessage();

        try {
            localStorage.removeItem(DRAFT_KEY);
        } catch (error) {
            console.warn("Could not remove local draft.", error);
        }

        updateDescriptionCount();
        updateRentDisplay();

        window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // Validate the listing without falsely claiming online submission.
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        clearMessage();

        if (!form.checkValidity()) {
            form.reportValidity();

            showMessage(
                "Please complete all required fields and correct any invalid values.",
                "error"
            );

            return;
        }

        const rent = Number(annualRent.value);
        const fees = Number(extraFees.value || 0);

        if (!Number.isSafeInteger(rent) || rent <= 0) {
            annualRent.focus();

            showMessage(
                "Enter a valid annual rent as a whole number of naira.",
                "error"
            );

            return;
        }

        if (!Number.isSafeInteger(fees) || fees < 0) {
            extraFees.focus();

            showMessage(
                "Enter additional fees as a non-negative whole number of naira.",
                "error"
            );

            return;
        }

        if (description.value.trim().length < 30) {
            description.focus();

            showMessage(
                "Please provide a description of at least 30 characters.",
                "error"
            );

            return;
        }

        if (selectedPhotos.length > MAX_PHOTOS) {
            showMessage(
                `Select no more than ${MAX_PHOTOS} photos.`,
                "error"
            );

            return;
        }

        const draftSaved = saveDraft(false);

        if (draftSaved) {
            showMessage(
                "Validation successful! Your details passed the browser checks and a text draft was saved locally. This is NOT an online submission: the listing has not been sent to NEXUS, reviewed by an administrator or published. Online submission and photo uploads require the database and storage connection.",
                "success"
            );
        }
    });

    // Restore a draft, if available.
    restoreDraft();

    // Release temporary browser image URLs when leaving the page.
    window.addEventListener("pagehide", releaseObjectUrls);
});