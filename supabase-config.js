/*
 * NEXUS — Supabase Configuration
 *
 * File: js/supabase-config.js
 *
 * This file prepares the website to connect to Supabase.
 * Your actual project credentials will be added during setup.
 *
 * NEVER place a Supabase service-role key or Squad secret key here.
 */

(function () {
    "use strict";

    const config = Object.freeze({
        url: "https://gtawgztsbtntjqzrhtwz.supabase.co",
        anonKey: "sb_publishable_0Wb9gY4Rh7i_aBTN9NM9Iw_f1I3VIpc"
    });

    window.NEXUS_SUPABASE_CONFIG = config;
window.NEXUS_CONFIG = config;

    function initializeSupabase() {
        if (!config.url || !config.anonKey) {
            console.info(
                "NEXUS: Supabase setup is pending. " +
                "Your project credentials have not been added yet."
            );
            return;
        }

        if (
            !window.supabase ||
            typeof window.supabase.createClient !== "function"
        ) {
            console.error(
                "NEXUS: The Supabase library has not been loaded."
            );
            return;
        }

        window.nexusSupabaseClient =
            window.supabase.createClient(
                config.url,
                config.anonKey
            );

        console.info("NEXUS: Supabase client initialized.");
    }

    initializeSupabase();
})();