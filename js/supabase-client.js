// Initializes the public Supabase client only when development config is present.
// Financial and administrative operations do not belong in this file.
(function () {
  var config = window.BUNDEAL_SUPABASE;

  function isConfigured(value) {
    return value &&
      value.url &&
      value.publishableKey &&
      value.url.indexOf("YOUR_DEV_PROJECT") === -1 &&
      value.publishableKey.indexOf("YOUR_DEV_PUBLISHABLE_KEY") === -1;
  }

  if (!isConfigured(config)) {
    window.bundealSupabase = null;
    return;
  }

  if (!window.supabase || !window.supabase.createClient) {
    window.bundealSupabase = null;
    return;
  }

  function staySignedIn() {
    try { return localStorage.getItem("bundeal-stay") !== "0"; }
    catch (error) { return true; }
  }

  var authStorage = {
    getItem: function (key) {
      try { return (staySignedIn() ? localStorage : sessionStorage).getItem(key); }
      catch (error) { return null; }
    },
    setItem: function (key, value) {
      try {
        var primary = staySignedIn() ? localStorage : sessionStorage;
        var other = staySignedIn() ? sessionStorage : localStorage;
        other.removeItem(key);
        primary.setItem(key, value);
      } catch (error) {}
    },
    removeItem: function (key) {
      try { localStorage.removeItem(key); } catch (error) {}
      try { sessionStorage.removeItem(key); } catch (error) {}
    }
  };

  window.bundealSupabase = window.supabase.createClient(
    config.url,
    config.publishableKey,
    {
      auth: {
        persistSession: true,
        storage: authStorage,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce"
      }
    }
  );
})();
