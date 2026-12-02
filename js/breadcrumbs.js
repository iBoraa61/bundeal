(function () {
  var path = window.location.pathname.split("/").pop() || "index.html";
  var params = new URLSearchParams(window.location.search);
  var lang = document.documentElement.lang === "en" || params.get("lang") === "en" ? "en" : "de";
  var home = lang === "en" ? "index-en.html" : "index.html";
  var labels = lang === "en" ? {
    offers: "Offers",
    about: "What is BunDeal",
    suggest: "Suggest a deal",
    account: "Your account",
    login: "Sign in",
    register: "Create account",
    reset: "Reset password",
    admin: "Administration",
    legal: "Legal notice",
    privacy: "Privacy",
    example: "Calculation example",
    deal: "Deal"
  } : {
    offers: "Angebote",
    about: "Was ist BunDeal",
    suggest: "Deal vorschlagen",
    account: "Dein Konto",
    login: "Einloggen",
    register: "Konto anlegen",
    reset: "Passwort zurücksetzen",
    admin: "Verwaltung",
    legal: "Impressum",
    privacy: "Datenschutz",
    example: "Rechenbeispiel",
    deal: "Deal"
  };

  var currentByPath = {
    "was-ist-bundeal.html": labels.about,
    "about-en.html": labels.about,
    "submit-deal.html": labels.suggest,
    "dashboard.html": labels.account,
    "login.html": labels.login,
    "register.html": labels.register,
    "reset-password.html": labels.reset,
    "admin.html": labels.admin,
    "impressum.html": labels.legal,
    "legal-notice-en.html": labels.legal,
    "datenschutz.html": labels.privacy,
    "privacy-en.html": labels.privacy,
    "beispiel-take3.html": labels.example,
    "example-en.html": labels.example,
    "deal.html": labels.deal
  };

  var host = document.createElement("div");
  host.className = "breadcrumb-bar";
  var inner = document.createElement("nav");
  inner.className = "wrap breadcrumb";
  inner.setAttribute("aria-label", lang === "en" ? "Breadcrumb" : "Pfadnavigation");
  host.appendChild(inner);

  function render(items) {
    inner.replaceChildren();
    items.forEach(function (item, index) {
      if (index) {
        var separator = document.createElement("span");
        separator.className = "breadcrumb-separator";
        separator.setAttribute("aria-hidden", "true");
        separator.textContent = "›";
        inner.appendChild(separator);
      }
      if (item.href) {
        var link = document.createElement("a");
        link.href = item.href;
        link.textContent = item.label;
        inner.appendChild(link);
      } else {
        var current = document.createElement("span");
        current.className = "breadcrumb-current";
        current.setAttribute("aria-current", "page");
        current.textContent = item.label;
        inner.appendChild(current);
      }
    });
  }

  function offersItem() {
    return { label: labels.offers, href: home };
  }

  var shelf = document.querySelector(".market-shelf");
  var header = document.querySelector(".site-header");
  var anchor = shelf || header;
  if (anchor) anchor.insertAdjacentElement("afterend", host);

  var isCatalog = path === "index.html" || path === "index-en.html" || path === "";
  if (isCatalog) {
    render([{ label: labels.offers }]);
  } else {
    render([offersItem(), { label: currentByPath[path] || document.title.replace(/\s+[–-]\s+BunDeal.*$/, "") }]);
  }

  window.bundealBreadcrumb = {
    setCatalog: function (categoryLabel, categorySlug) {
      if (!categoryLabel || !categorySlug) {
        render([{ label: labels.offers }]);
        return;
      }
      render([offersItem(), { label: categoryLabel }]);
    },
    setDeal: function (title, categoryLabel, categorySlug) {
      var items = [offersItem()];
      if (categoryLabel && categorySlug) {
        items.push({ label: categoryLabel, href: home + "?category=" + encodeURIComponent(categorySlug) });
      }
      items.push({ label: title || labels.deal });
      render(items);
    }
  };
})();
