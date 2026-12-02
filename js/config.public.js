// Public browser config for https://bundeal.de.
// The publishable key belongs in the frontend. The service role never goes here.
// Local development loads js/config.js afterwards and replaces these values.
(function () {
  var current = window.BUNDEAL_SUPABASE;
  if (current && current.url && current.publishableKey &&
      current.url.indexOf("YOUR_DEV_PROJECT") === -1 &&
      current.publishableKey.indexOf("YOUR_DEV_PUBLISHABLE_KEY") === -1) {
    return;
  }
  window.BUNDEAL_SUPABASE = {
    url: "https://czxlgezjpzrxencmbxfl.supabase.co",
    publishableKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN6eGxnZXpqcHpyeGVuY21ieGZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMTQzNDYsImV4cCI6MjExMTc5MDM0Nn0.ycyJ7rox0mm7CP0U2pTm6cYWYAHny2ToyogUfVthDUY",
    environment: "production"
  };
})();
