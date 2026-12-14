"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("reset-form");
  const emailField = document.getElementById("email-field");
  const email = document.getElementById("email");
  const passwordField = document.getElementById("password-field");
  const confirmField = document.getElementById("confirm-field");
  const newPassword = document.getElementById("new-password");
  const confirmPassword = document.getElementById("confirm-password");
  const title = document.getElementById("page-title");
  const description = document.getElementById("page-description");
  const submitButton = document.getElementById("submit-button");
  const message = document.getElementById("form-message");

  let recoveryMode = false;

  function showMessage(text, type = "error") {
    message.textContent = text;
    message.className = `message ${type}`;
    message.hidden = false;
  }

  function clearMessage() {
    message.textContent = "";
    message.hidden = true;
    message.className = "message";
  }

  function showRecoveryForm() {
    recoveryMode = true;

    emailField.hidden = true;
    email.required = false;

    passwordField.hidden = false;
    confirmField.hidden = false;

    newPassword.required = true;
    confirmPassword.required = true;

    title.textContent = "Choose a new password";
    description.textContent =
      "Create a new password for your Nexus account.";

    submitButton.textContent = "Update Password";
    clearMessage();
  }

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

  async function initializeRecovery() {
    const client = getSupabaseClient();

    if (!client) return;

    const { data, error } = await client.auth.getSession();

    if (!error && data.session) {
      showRecoveryForm();
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearMessage();

    if (!form.reportValidity()) return;

    const client = getSupabaseClient();

    if (!client) {
      showMessage(
        "Password recovery is not connected yet. Configure your Supabase project in js/supabase-config.js first."
      );
      return;
    }

    submitButton.disabled = true;

    try {
      if (!recoveryMode) {
        submitButton.textContent = "Sending instructions...";

        const { error } = await client.auth.resetPasswordForEmail(
          email.value.trim().toLowerCase(),
          {
            redirectTo: `${window.location.origin}${window.location.pathname}`
          }
        );

        if (error) throw error;

        showMessage(
          "If an account exists for that email, password reset instructions will be sent. Check your inbox and spam folder.",
          "success"
        );
      } else {
        if (newPassword.value !== confirmPassword.value) {
          showMessage("Your passwords do not match.");
          return;
        }

        if (newPassword.value.length < 8) {
          showMessage("Your password must contain at least 8 characters.");
          return;
        }

        submitButton.textContent = "Updating password...";

        const { error } = await client.auth.updateUser({
          password: newPassword.value
        });

        if (error) throw error;

        showMessage(
          "Your password has been updated. You can now sign in with your new password.",
          "success"
        );

        form.reset();
        submitButton.textContent = "Password Updated";

        setTimeout(() => {
          window.location.href = "auth.html";
        }, 1800);
      }
    } catch (error) {
      showMessage(
        error.message || "Something went wrong. Please try again."
      );
    } finally {
      submitButton.disabled = false;

      if (recoveryMode) {
        submitButton.textContent = "Update Password";
      } else {
        submitButton.textContent = "Send Reset Instructions";
      }
    }
  });

  document.querySelectorAll("[data-current-year]").forEach((element) => {
    element.textContent = new Date().getFullYear();
  });

  initializeRecovery();
});