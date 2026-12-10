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
      var menuOpen = document.querySelector(".site-nav.is-open, .category-panel:not([hidden]), .mode-panel:not([hidden])");
      if (!menuOpen && delta > 0 && y > 72) document.body.classList.add("is-header-hidden");
      else document.body.classList.remove("is-header-hidden");
      lastY = y;
    }, { passive: true });
  }

  var page = document.body.getAttribute("data-page");
  if (header && (page === "deals" || page === "deal" || page === "merchant" || page === "profile") && !header.querySelector("[data-link-note]")) {
    var linkNote = document.createElement("p");
    linkNote.className = "link-bar";
    linkNote.setAttribute("data-link-note", "");
    var linkLead = document.createTextNode(english
      ? "Links with * earn us a commission – "
      : "Links mit * bringen uns Provision – ");
    var linkMore = document.createElement("a");
    linkMore.href = english ? "about-en.html" : "was-ist-bundeal.html";
    linkMore.textContent = english
      ? "that is how saving together works."
      : "so wird gemeinsames sparen möglich.";
    linkNote.appendChild(linkLead);
    linkNote.appendChild(linkMore);
    header.insertBefore(linkNote, header.firstChild);
  }
  var siteFooter = document.querySelector(".site-footer");
  if (siteFooter && !document.querySelector("[data-scroll-jumps]")) {
    var jumps = document.createElement("div");
    jumps.className = "scroll-jumps";
    jumps.setAttribute("data-scroll-jumps", "");
    function jumpButton(label, aria, kind) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = kind;
      button.setAttribute("aria-label", aria);
      var icon = document.createElement("span");
      icon.className = "jump-icon";
      icon.setAttribute("aria-hidden", "true");
      var text = document.createElement("span");
      text.textContent = label;
      button.appendChild(icon);
      button.appendChild(text);
      return button;
    }
    var toTop = jumpButton(english ? "Top" : "Oben", english ? "Back to top" : "Zum Seitenanfang", "is-top");
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    var toFoot = jumpButton("Footer", english ? "Show footer" : "Footer zeigen", "is-foot");
    toFoot.addEventListener("click", function () {
      siteFooter.scrollIntoView({ behavior: "smooth", block: "end" });
    });
    jumps.appendChild(toTop);
    jumps.appendChild(toFoot);
    document.body.appendChild(jumps);
    function placeJumps() {
      var bottom = 16;
      var mobile = window.matchMedia("(max-width: 860px)").matches;
      var bar = document.querySelector(".app-tabbar");
      if (mobile && bar && getComputedStyle(bar).display !== "none") bottom += bar.offsetHeight;
      if (document.body.classList.contains("is-deal-dock")) {
        var dock = document.querySelector(".deal-scroll-dock");
        if (dock && getComputedStyle(dock).display !== "none") bottom += dock.offsetHeight;
      }
      jumps.style.bottom = bottom + "px";
      var cards = document.querySelectorAll(".deal-grid .deal-card:not(.is-loading)");
      var gate = cards.length >= 17 ? cards[16] : null;
      var reached = !!gate && gate.getBoundingClientRect().top < window.innerHeight - 8;
      jumps.classList.toggle("is-on", reached);
    }
    window.addEventListener("scroll", placeJumps, { passive: true });
    window.addEventListener("resize", placeJumps);
    var dealGrid = document.querySelector(".deal-grid");
    if (dealGrid) new MutationObserver(placeJumps).observe(dealGrid, { childList: true });
    placeJumps();
  }
  var footer = document.querySelector(".site-footer .footer-grid div, .site-footer .wrap");
  if (footer && !document.querySelector("[data-affiliate-foot]")) {
    var created = document.createElement("p");
    created.className = "fine";
    created.setAttribute("data-affiliate-foot", "");
    footer.appendChild(created);
  }
  var affiliateFoot = document.querySelector("[data-affiliate-foot]");
  if (affiliateFoot) {
    affiliateFoot.textContent = english
      ? "Links with * earn us a commission. The button names the deal type: Open DirektDeal, Open SparDeal, Open ShareDeal, Open ShareDeal+ or Open StarDeal. Each type has its own conditions. The link goes to the shop and the shop price stays the same. BunDeal can receive a commission and pays cashback and the other shares itself. Cookies of the partner network and the shop are set only after you consent. Cashback comes only from confirmed commission. A shown estimate is not a promise."
      : "Links mit * bringen uns Provision. Der Button nennt die Deal-Art: Zum DirektDeal, Zum SparDeal, Zum ShareDeal, Zum ShareDeal+ oder Zum StarDeal. Jede Art hat eigene Konditionen. Der Link führt zum Händler, der Preis im Shop bleibt gleich. BunDeal kann eine Provision erhalten und zahlt Cashback und die weiteren Anteile selbst aus. Cookies des Partnernetzwerks und des Shops werden nur nach deiner Einwilligung gesetzt. Cashback entsteht erst aus bestätigter Provision. Ein angezeigter Schätzwert ist kein Versprechen.";
  }
})();
