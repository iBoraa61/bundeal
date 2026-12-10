(function () {
  var english = document.documentElement.lang === "en";
  var inviteParams = new URLSearchParams(window.location.search);
  var inviteCode = (inviteParams.get("einladung") || inviteParams.get("ref") || "").toLowerCase();
  if (/^[a-z0-9]{10}$/.test(inviteCode)) {
    try { sessionStorage.setItem("bundeal-invite", inviteCode); } catch (error) {}
  }
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".site-nav");

  if (toggle && nav) {
    var backdrop = document.createElement("div");
    backdrop.className = "nav-backdrop";
    document.body.appendChild(backdrop);
    document.body.appendChild(nav);
    function placeNav() {
      nav.style.top = "0px";
      backdrop.style.top = "0px";
    }
    function setNav(open) {
      placeNav();
      nav.classList.toggle("is-open", open);
      backdrop.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    }
    window.addEventListener("resize", placeNav);
    window.addEventListener("scroll", placeNav, { passive: true });
    toggle.addEventListener("click", function () {
      setNav(!nav.classList.contains("is-open"));
    });
    var appMenu = document.querySelector("[data-app-menu]");
    if (appMenu) {
      appMenu.addEventListener("click", function () {
        setNav(!nav.classList.contains("is-open"));
      });
    }
    backdrop.addEventListener("click", function () { setNav(false); });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a, [data-nav-close]")) setNav(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setNav(false);
    });
  }

  var copyButton = document.querySelector("[data-copy-link]");
  var status = document.querySelector("[data-copy-status]");

  if (copyButton) {
    copyButton.addEventListener("click", function () {
      var url = window.location.href;

      function show(message) {
        if (window.bundealHint) window.bundealHint(copyButton, message);
        else if (status) status.textContent = message;
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          show(english ? "Link copied. You can now share it." : "Link kopiert. Du kannst ihn teilen.");
        }).catch(function () {
          show(url);
        });
        return;
      }

      show(url);
    });
  }

  var suggestionForm = document.querySelector("[data-deal-suggestion]");
  var suggestionStatus = document.querySelector("[data-suggestion-status]");

  if (suggestionForm) {
    suggestionForm.addEventListener("submit", function (event) {
      event.preventDefault();

      if (!suggestionForm.reportValidity()) return;

      var data = new FormData(suggestionForm);
      var subject = english ? "Deal suggestion for BunDeal" : "Deal-Vorschlag für BunDeal";
      var body = english ? [
        "Link to the offer:",
        data.get("url"),
        "",
        "Why is this a good deal?",
        data.get("reason"),
        "",
        "Email for follow-up questions:",
        data.get("email") || "not provided"
      ].join("\n") : [
        "Link zum Angebot:",
        data.get("url"),
        "",
        "Warum ist es ein guter Deal?",
        data.get("reason"),
        "",
        "E-Mail für Rückfragen:",
        data.get("email") || "nicht angegeben"
      ].join("\n");

      if (suggestionStatus) {
        suggestionStatus.textContent = english
          ? "Your email application will open. BunDeal reviews every suggestion before publication."
          : "Dein E-Mail-Programm wird geöffnet. BunDeal prüft den Vorschlag vor einer Veröffentlichung.";
      }

      window.location.href = "mailto:info@bundeal.de?subject=" +
        encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    });
  }

  var header = document.querySelector(".site-header");
  if (header && document.body.getAttribute("data-page") === "deals") {
    var lastY = window.scrollY;
    window.addEventListener("scroll", function () {
      var y = window.scrollY;
      var delta = y - lastY;
      if (Math.abs(delta) < 8) return;
      var mobile = window.matchMedia("(max-width: 860px)").matches;
      var menuOpen = document.querySelector(".site-nav.is-open, .category-panel:not([hidden]), .mode-panel:not([hidden])");
      if (mobile && !menuOpen && delta > 0 && y > 72) document.body.classList.add("is-header-hidden");
      else document.body.classList.remove("is-header-hidden");
      lastY = y;
    }, { passive: true });
  }
})();
