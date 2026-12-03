// Shared browser helpers for authentication pages.
(function () {
  var ALLOWED_NEXT = {
    "dashboard.html": true,
    "login.html": true,
    "register.html": true,
    "reset-password.html": true,
    "index.html": true,
    "index-en.html": true,
    "deals.html": true,
    "deal.html": true,
    "submit-deal.html": true,
    "admin.html": true
  };

  var ALLOWED_ORIGINS = {
    "http://127.0.0.1:4173": true,
    "http://localhost:4173": true,
    "https://bundeal.de": true,
    "https://www.bundeal.de": true
  };

  var ALLOWED_CALLBACKS = {
    "login.html": true,
    "reset-password.html": true
  };

  function safeNext(value) {
    if (!value || typeof value !== "string") return "dashboard.html";
    if (value.indexOf("://") !== -1) return "dashboard.html";
    if (value.indexOf("//") === 0) return "dashboard.html";
    if (value.indexOf("\\") !== -1) return "dashboard.html";
    if (value.charAt(0) === "/") return "dashboard.html";
    if (value.indexOf("?") !== -1 || value.indexOf("#") !== -1) return "dashboard.html";
    if (!ALLOWED_NEXT[value]) return "dashboard.html";
    return value;
  }

  function callbackUrl(origin, page) {
    if (!ALLOWED_ORIGINS[origin] || !ALLOWED_CALLBACKS[page]) return "";
    return origin + "/" + page;
  }

  function safeSlug(value) {
    if (!value || typeof value !== "string") return "";
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) return "";
    return value;
  }

  function isAllowedOrigin(origin) {
    return !!ALLOWED_ORIGINS[origin];
  }

  function usernameError(value) {
    if (!value) return "";
    if (!/^[a-z0-9_]{3,30}$/.test(value)) return "format";
    return "";
  }

  function displayNameError(value) {
    if (!value) return "";
    if (value.length > 80) return "length";
    return "";
  }

  function accountName(value) {
    var display = typeof value === "string" ? value.trim() : "";
    if (!/^[A-Za-z0-9_]{3,30}$/.test(display)) return null;
    return { display: display, username: display.toLowerCase() };
  }

  function loginEmail(api, identifier) {
    var value = typeof identifier === "string" ? identifier.trim() : "";
    if (!api || !value) return Promise.resolve("");
    if (value.indexOf("@") !== -1) return Promise.resolve(value);
    var username = value.toLowerCase();
    if (usernameError(username)) return Promise.resolve("");
    return api.rpc("login_email_for_username", { p_username: username }).then(function (result) {
      var email = result && typeof result.data === "string" ? result.data.trim() : "";
      if (result.error || email.indexOf("@") === -1) return "";
      return email;
    }).catch(function () { return ""; });
  }

  window.bundealHint = function (anchor, message) {
    if (!anchor || !message) return;
    var previous = document.querySelector("[data-hint-pop]");
    if (previous) previous.remove();
    var pop = document.createElement("span");
    pop.className = "hint-pop";
    pop.setAttribute("data-hint-pop", "");
    pop.setAttribute("role", "status");
    pop.textContent = message;
    document.body.appendChild(pop);
    var rect = anchor.getBoundingClientRect();
    var below = rect.top < 48;
    pop.style.left = Math.round(rect.left + rect.width / 2) + "px";
    pop.style.top = Math.round(below ? rect.bottom + 8 : rect.top - 8) + "px";
    pop.style.transform = below ? "translate(-50%, 0)" : "translate(-50%, -100%)";
    window.setTimeout(function () {
      if (pop.parentElement) pop.remove();
    }, 1800);
  };

  window.bundealUtils = {
    safeNext: safeNext,
    safeSlug: safeSlug,
    isAllowedOrigin: isAllowedOrigin,
    callbackUrl: callbackUrl,
    usernameError: usernameError,
    displayNameError: displayNameError,
    accountName: accountName,
    loginEmail: loginEmail
  };
})();
