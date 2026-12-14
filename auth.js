"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("auth-form");
  const title = document.getElementById("form-title");
  const description = document.getElementById("form-description");
  const message = document.getElementById("form-message");
  const fullName = document.getElementById("full-name");
  const fullNameField = document.getElementById("full-name-field");
  const email = document.getElementById("email");
  const password = document.getElementById("password");
  const referralCode = document.getElementById("referralCode");
  const referralField = document.getElementById("referral-field");
  const passwordHint = document.getElementById("password-hint");
  const roleField = document.getElementById("role-field");
  const role = document.getElementById("role");
  const termsRow = document.getElementById("terms-row");
  const terms = document.getElementById("terms");
  const forgotLink = document.getElementById("forgot-link");
  const submitButton = document.getElementById("submit-button");
  const switchPrompt = document.getElementById("switch-prompt");
  const togglePassword = document.getElementById("toggle-password");
  const tabs = document.querySelectorAll(".tab");
  const modeButtons = document.querySelectorAll("[data-mode]");

  let mode = "signin";

  function showMessage(text, type = "error") {
    message.textContent = text;
    message.className = `form-message ${type}`;
    message.hidden = false;
  }

  function clearMessage() {
    message.textContent = "";
    message.hidden = true;
    message.className = "form-message";
  }

  function setMode(nextMode) {
    mode = nextMode === "signup" ? "signup" : "signin";
    const signingUp = mode === "signup";

    title.textContent = signingUp ? "Create your account" : "Welcome back";

    description.textContent = signingUp
      ? "Join Nexus to begin your accommodation journey."
      : "Sign in to continue to your account.";

    fullName.hidden = !signingUp;
    fullName.required = signingUp;
    if (referralField) referralField.hidden = !signingUp;

    roleField.hidden = !signingUp;
    role.required = signingUp;

    termsRow.hidden = !signingUp;
    terms.required = signingUp;

    passwordHint.hidden = !signingUp;
    password.autocomplete = signingUp ? "new-password" : "current-password";
    password.minLength = signingUp ? 8 : 1;

    forgotLink.hidden = signingUp;

    submitButton.textContent = signingUp ? "Create Account" : "Sign In";

    switchPrompt.innerHTML = signingUp
      ? "Already have an account? "
      : "New to Nexus? ";

    const switchButton = document.createElement("button");
    switchButton.type = "button";
    switchButton.className = "text-button";
    switchButton.dataset.mode = signingUp ? "signin" : "signup";
    switchButton.textContent = signingUp ? "Sign in" : "Create an account";
    switchPrompt.appendChild(switchButton);

    tabs.forEach((tab) => {
      const active = tab.dataset.mode === mode;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });

    clearMessage();
  }

  modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      setMode(button.dataset.mode);
    });
  });

  switchPrompt.addEventListener("click", (event) => {
    const button = event.target.closest("[data-mode]");
    if (button) setMode(button.dataset.mode);
  });

  togglePassword.addEventListener("click", () => {
    const showing = password.type === "text";
    password.type = showing ? "password" : "text";
    togglePassword.textContent = showing ? "Show" : "Hide";
    togglePassword.setAttribute(
      "aria-label",
      showing ? "Show password" : "Hide password"
    );
  });

  function getSupabaseClient() {
    if (!window.supabase || !window.NEXUS_SUPABASE_CONFIG) {
      return null;
    }

    const { url, anonKey } = window.NEXUS_SUPABASE_CONFIG;

    if (
      !url ||
      !anonKey ||
      url.includes("YOUR_SUPABASE") ||
      anonKey.includes("YOUR_SUPABASE")
    ) {
      return null;
    }

    if (!window.nexusSupabaseClient) {
      window.nexusSupabaseClient = window.supabase.createClient(
        url,
        anonKey
      );
    }

    return window.nexusSupabaseClient;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearMessage();

    if (!form.reportValidity()) return;

    const client = getSupabaseClient();

    if (!client) {
      showMessage(
        "Authentication is not connected yet. Configure your Supabase project in js/supabase-config.js before creating accounts or signing in."
      );
      return;
    }

    const emailValue = email.value.trim().toLowerCase();
    const passwordValue = password.value;

    submitButton.disabled = true;
    submitButton.textContent = mode === "signup"
      ? "Creating account..."
      : "Signing in...";

    try {
      if (mode === "signup") {
        if (!terms.checked) {
          showMessage("Please agree to the terms before creating an account.");
          return;
        }

      const { data, error } = await client.auth.signUp({
  email: emailValue,
  password: passwordValue,
  options: {
    data: {
      full_name: fullName.value.trim(),
      role: role.value,
      referral_code_used: referralCode ? referralCode.value.trim().toUpperCase() : ""
    },
            emailRedirectTo: `${window.location.origin}${window.location.pathname.replace(/auth\.html$/, "dashboard.html")}`
          }
        });

        if (error) throw error;

        if (data.session) {
          showMessage(
            "Your account has been created successfully. You can continue to your dashboard.",
            "success"
          );
          window.location.href = role.value === "landlord"
            ? "landlord-dashboard.html"
            : "dashboard.html";
          return;
        }

        showMessage(
          "Account created. Check your email for a verification link before signing in.",
          "success"
        );
      } else {
        const { data, error } = await client.auth.signInWithPassword({
          email: emailValue,
          password: passwordValue
        });

        if (error) throw error;

        const accountRole = data.user?.user_metadata?.role;

        showMessage("Sign-in successful. Redirecting...", "success");

        window.location.href = accountRole === "landlord"
          ? "landlord-dashboard.html"
          : "dashboard.html";

        return;
      }
    } catch (error) {
      showMessage(error.message || "Something went wrong. Please try again.");
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = mode === "signup"
        ? "Create Account"
        : "Sign In";
    }
  });

  const params = new URLSearchParams(window.location.search);
  const requestedRole = params.get("role");

  if (requestedRole === "landlord" || requestedRole === "student") {
    role.value = requestedRole;
    setMode("signup");
  } else {
    setMode("signin");
  }

  document.querySelectorAll("[data-current-year]").forEach((element) => {
    element.textContent = new Date().getFullYear();
  });
});