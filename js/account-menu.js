// One header on every page. The account control stays in the same place.
(function () {
  var params = new URLSearchParams(window.location.search);
  var lang = document.documentElement.lang === "en" || params.get("lang") === "en" ? "en" : "de";
  var copy = lang === "en"
    ? {
      account: "Account", logout: "Log out", saved: "Saved", admin: "Admin", superadmin: "Superadmin", user: "User", creator: "Creator",
      menu: "Account menu", signIn: "Log in/Register", manage: "Admin",
      nav: "Main navigation", toGerman: "Zur deutschen Sprache", toEnglish: "Switch to English",
      openMenu: "Menu", create: "+ Create", search: "Search", searchPlaceholder: "Search deals",
      authTitle: "Log in or register", authLead: "Join the BunDeal community.",
      authLeadInvite: "Join the BunDeal community and invite your friends.",
      authLeadCreate: "Join the BunDeal community and create your own deals.",
      authIdentifier: "Username or email",
      authEmail: "Email", authPassword: "Password", authPasswordAgain: "Repeat password",
      authUsername: "Username", authUsernameHint: "Required. 3 to 30 letters, digits or underscore. This name appears on your deals.", authStay: "Stay signed in", authNext: "Continue",
      authRegister: "Create account", authSwitchRegister: "No account yet? Register",
      authSwitchLogin: "Already registered? Log in", authClose: "Close",
      authFailed: "Username, email or password is not correct.",
      authOffline: "Sign-in is not connected on this public preview yet.",
      authRegisterFailed: "The account could not be created.",
      authConfirm: "Check your inbox and confirm the email. Then you can sign in.",
      authPasswordShort: "The password needs at least 8 characters.",
      authMismatch: "The passwords do not match.",
      authUsernameInvalid: "The username is required: 3 to 30 letters, digits or underscores.",
      navCategories: "Categories", navDealType: "Deal type", navAllCategories: "All categories", navAllDeals: "All deals",
      inviteTitle: "Invite friends to BunDeal",
      inviteLead: "Your personal link. Someone who registers through it stays linked to you. On selected offers you receive 10% of your friend's cashback. Their cashback stays the same.",
      inviteNeed: "Sign in to get your personal invite link.",
      inviteCopy: "Copy link", inviteCopied: "Link copied",
      inviteMail: "With email", inviteWhatsapp: "With WhatsApp"
    }
    : {
      account: "Konto", logout: "Abmelden", saved: "Gespeichert", admin: "Admin", superadmin: "Superadmin", user: "Nutzer", creator: "Creator",
      menu: "Kontomenü", signIn: "Einloggen/Registrieren", manage: "Verwaltung",
      nav: "Hauptnavigation", toGerman: "Zur deutschen Sprache", toEnglish: "Switch to English",
      openMenu: "Menü", create: "+ Erstellen", search: "Suche", searchPlaceholder: "Deals suchen",
      authTitle: "Einloggen oder Registrieren", authLead: "Werde Teil der BunDeal-Community.",
      authLeadInvite: "Werde Teil der BunDeal-Community und lade deine Freunde ein.",
      authLeadCreate: "Werde Teil der BunDeal-Community und erstelle deine eigenen Deals.",
      authIdentifier: "Benutzername oder E-Mail",
      authEmail: "E-Mail", authPassword: "Passwort", authPasswordAgain: "Passwort wiederholen",
      authUsername: "Nutzername", authUsernameHint: "Pflicht. 3 bis 30 Zeichen: Buchstaben, Zahlen und Unterstrich. So erscheint der Name auf deinen Deals.", authStay: "Angemeldet bleiben", authNext: "Weiter",
      authRegister: "Konto anlegen", authSwitchRegister: "Noch kein Konto? Registrieren",
      authSwitchLogin: "Schon ein Konto? Einloggen", authClose: "Schließen",
      authFailed: "Benutzername, E-Mail oder Passwort ist nicht richtig.",
      authOffline: "Anmeldung ist in dieser öffentlichen Vorschau noch nicht angebunden.",
      authRegisterFailed: "Das Konto konnte nicht angelegt werden.",
      authConfirm: "Prüfe dein Postfach und bestätige die E-Mail. Danach kannst du dich anmelden.",
      authPasswordShort: "Das Passwort braucht mindestens 8 Zeichen.",
      authMismatch: "Die Passwörter stimmen nicht überein.",
      authUsernameInvalid: "Der Nutzername ist Pflicht: 3 bis 30 Zeichen aus Buchstaben, Zahlen und Unterstrich.",
      navCategories: "Kategorien", navDealType: "Deal-Art", navAllCategories: "Alle Kategorien", navAllDeals: "Alle Deals",
      inviteTitle: "Freunde zu BunDeal einladen",
      inviteLead: "Dein persönlicher Link. Wer sich darüber registriert, bleibt dir zugeordnet. Bei ausgewählten Angeboten erhältst du 10 % vom Cashback deines Freundes. Sein Cashback bleibt gleich.",
      inviteNeed: "Melde dich an, damit der Link dir gehört.",
      inviteCopy: "Link kopieren", inviteCopied: "Link kopiert",
      inviteMail: "Mit E-Mail", inviteWhatsapp: "Mit WhatsApp"
    };
  var items = lang === "en"
    ? [
      { key: "deals", href: "index-en.html", label: "Deals", icon: "deals", group: "shop" },
      { key: "about", href: "about-en.html", label: "What is BunDeal", icon: "about", group: "about" },
      { key: "privacy", href: "privacy-en.html", label: "Privacy", icon: "privacy", group: "legal" },
      { key: "legal", href: "legal-notice-en.html", label: "Legal notice", icon: "legal", group: "legal" }
    ]
    : [
      { key: "deals", href: "index.html", label: "Deals", icon: "deals", group: "shop" },
      { key: "about", href: "was-ist-bundeal.html", label: "Was ist BunDeal", icon: "about", group: "about" },
      { key: "privacy", href: "datenschutz.html", label: "Datenschutz", icon: "privacy", group: "legal" },
      { key: "legal", href: "impressum.html", label: "Impressum", icon: "legal", group: "legal" }
    ];
  var navIcons = {
    deals: '<path d="M12.2 4.5h6.3a1 1 0 0 1 1 1v6.3L12 19.3a1.6 1.6 0 0 1-2.3 0L4.7 14.3a1.6 1.6 0 0 1 0-2.3L12.2 4.5z"/><circle cx="15.4" cy="8.6" r="1.1"/>',
    about: '<circle cx="12" cy="12" r="8"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
    privacy: '<path d="M12 3.5 19 6.5v5.2c0 4.2-2.8 7.2-7 8.8-4.2-1.6-7-4.6-7-8.8V6.5L12 3.5z"/><path d="m8.8 12 2.1 2.1 4.3-4.4"/>',
    legal: '<path d="M7 3.5h7l4 4V20a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z"/><path d="M14 3.5V8h4.2"/><path d="M9 12h6M9 16h6"/>',
    language: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16"/><path d="M12 4c2.4 2.6 3.6 5.2 3.6 8s-1.2 5.4-3.6 8c-2.4-2.6-3.6-5.2-3.6-8s1.2-5.4 3.6-8z"/>'
  };

  function client() {
    return window.bundealSupabase || null;
  }

  function fileName() {
    return (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
  }

  function currentKey() {
    var file = fileName();
    if (file === "index.html" || file === "index-en.html" || file === "deals.html" || file === "deal.html" || file === "haendler.html") return "deals";
    if (file === "was-ist-bundeal.html" || file === "about-en.html" || file === "beispiel-take3.html" || file === "example-en.html") return "about";
    if (file === "submit-deal.html") return "suggest";
    if (file === "impressum.html" || file === "legal-notice-en.html") return "legal";
    if (file === "datenschutz.html" || file === "privacy-en.html") return "privacy";
    return "";
  }

  function pageUrl(name) {
    if (lang !== "en") return name;
    return name + (name.indexOf("?") === -1 ? "?lang=en" : "&lang=en");
  }

  function languageHref() {
    var file = fileName();
    var twins = {
      "index.html": "index-en.html",
      "index-en.html": "index.html",
      "was-ist-bundeal.html": "about-en.html",
      "about-en.html": "was-ist-bundeal.html",
      "beispiel-take3.html": "example-en.html",
      "example-en.html": "beispiel-take3.html",
      "impressum.html": "legal-notice-en.html",
      "legal-notice-en.html": "impressum.html",
      "datenschutz.html": "privacy-en.html",
      "privacy-en.html": "datenschutz.html"
    };
    if (twins[file]) return twins[file] + window.location.hash;
    var next = new URLSearchParams(window.location.search);
    if (lang === "en") next.delete("lang");
    else next.set("lang", "en");
    var query = next.toString();
    return file + (query ? "?" + query : "") + window.location.hash;
  }

  function accountName(profile, session) {
    var displayName = profile && typeof profile.display_name === "string" ? profile.display_name.trim() : "";
    var username = profile && typeof profile.username === "string" ? profile.username.trim() : "";
    if (displayName) return displayName;
    if (username) return username;
    var email = session && session.user && session.user.email ? session.user.email : "";
    return email.split("@")[0] || copy.account;
  }

  function accountAvatar(profile, nameText) {
    var avatarUrl = profile && typeof profile.avatar_url === "string" ? profile.avatar_url.trim() : "";
    if (avatarUrl && /^https:\/\//.test(avatarUrl)) {
      var image = document.createElement("img");
      image.className = "account-avatar";
      image.src = avatarUrl + (avatarUrl.indexOf("profile-avatars") !== -1 ? "?v=" + encodeURIComponent(profile.updated_at || Date.now()) : "");
      image.alt = "";
      image.addEventListener("error", function () {
        image.replaceWith(accountAvatar({}, nameText));
      }, { once: true });
      return image;
    }
    var fallback = document.createElement("span");
    fallback.className = "account-avatar is-letter";
    fallback.textContent = (nameText || "?").charAt(0).toUpperCase();
    fallback.setAttribute("aria-hidden", "true");
    return fallback;
  }

  function renderNav() {
    var nav = document.querySelector(".site-nav");
    if (!nav) return;
    nav.setAttribute("aria-label", copy.nav);
    nav.replaceChildren();
    var head = document.createElement("div");
    head.className = "nav-head";
    var title = document.createElement("p");
    title.className = "nav-title";
    title.textContent = copy.openMenu;
    var close = document.createElement("button");
    close.type = "button";
    close.className = "nav-close";
    close.setAttribute("data-nav-close", "");
    close.setAttribute("aria-label", copy.authClose);
    close.textContent = "×";
    head.appendChild(title);
    head.appendChild(close);
    nav.appendChild(head);
    var active = currentKey();
    function navLink(item) {
      var link = document.createElement("a");
      link.href = item.href;
      var icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("viewBox", "0 0 24 24");
      icon.setAttribute("class", "nav-icon");
      icon.setAttribute("aria-hidden", "true");
      icon.setAttribute("fill", "none");
      icon.setAttribute("stroke", "currentColor");
      icon.setAttribute("stroke-width", "1.8");
      icon.setAttribute("stroke-linecap", "round");
      icon.setAttribute("stroke-linejoin", "round");
      icon.innerHTML = navIcons[item.icon] || "";
      var label = document.createElement("span");
      label.textContent = item.label;
      link.appendChild(icon);
      link.appendChild(label);
      if (item.key === active) link.setAttribute("aria-current", "page");
      if (item.lang) {
        link.className = "language-switch";
        link.lang = item.lang;
        link.setAttribute("aria-label", item.aria);
      }
      return link;
    }
    var language = {
      key: "language",
      href: languageHref(),
      label: lang === "en" ? "DE" : "EN",
      icon: "language",
      group: "language",
      lang: lang === "en" ? "de" : "en",
      aria: lang === "en" ? copy.toGerman : copy.toEnglish
    };
    function appendItems(list, parent) {
      var seen = {};
      list.forEach(function (item) {
        if (!seen[item.group]) {
          seen[item.group] = true;
          var rule = document.createElement("hr");
          rule.className = "nav-rule";
          parent.appendChild(rule);
        }
        parent.appendChild(navLink(item));
      });
    }
    appendItems(items.filter(function (item) { return item.group !== "legal"; }), nav);
    addNavFold(nav, copy.navCategories, "category", categoryLinks());
    addNavFold(nav, copy.navDealType, "mode", modeLinks());
    var tail = document.createElement("div");
    tail.className = "nav-tail";
    var foot = document.createElement("div");
    foot.className = "nav-foot";
    var account = document.createElement("div");
    account.setAttribute("data-nav-account", "");
    foot.appendChild(account);
    foot.appendChild(navLink(language));
    tail.appendChild(foot);
    nav.appendChild(tail);
    renderNavAccount(false);
  }

  function listHref(kind, value) {
    var file = lang === "en" ? "index-en.html" : "index.html";
    if (!value) return file;
    return file + "?" + encodeURIComponent(kind) + "=" + encodeURIComponent(value);
  }

  function categoryLinks() {
    var groups = lang === "en"
      ? [
        ["Tech & Gaming", [["elektronik-technik", "Electronics & tech"], ["gaming-spiele", "Gaming & games"], ["software-streaming", "Software & streaming"], ["medien-unterhaltung", "Media & entertainment"]]],
        ["Lifestyle & Home", [["fashion-accessoires", "Fashion & accessories"], ["wohnen-haus-garten", "Home & garden"], ["drogerie-beauty", "Drugstore & beauty"], ["essen-trinken", "Food & drink"], ["baumarkt-werkzeug", "DIY & tools"]]],
        ["Family & leisure", [["baby-kind", "Baby & kids"], ["spielzeug-hobby", "Toys & hobby"], ["sport-outdoor", "Sport & outdoor"], ["reisen-urlaub", "Travel"], ["tierbedarf", "Pets"]]],
        ["Auto, finance & specials", [["auto-motorrad", "Car & motorcycle"], ["handy-internet", "Mobile & internet"], ["finanzen-versicherungen", "Finance & insurance"], ["vertraege-dienstleistungen", "Contracts & services"], ["tickets-events", "Tickets & events"], ["allgemein", "General"]]]
      ]
      : [
        ["Tech & Gaming", [["elektronik-technik", "Elektronik & Technik"], ["gaming-spiele", "Gaming & Spiele"], ["software-streaming", "Software & Streaming"], ["medien-unterhaltung", "Medien & Unterhaltung"]]],
        ["Lifestyle & Home", [["fashion-accessoires", "Fashion & Accessoires"], ["wohnen-haus-garten", "Wohnen, Haus & Garten"], ["drogerie-beauty", "Drogerie & Beauty"], ["essen-trinken", "Essen & Trinken"], ["baumarkt-werkzeug", "Baumarkt & Werkzeug"]]],
        ["Familie & Freizeit", [["baby-kind", "Baby & Kind"], ["spielzeug-hobby", "Spielzeug & Hobby"], ["sport-outdoor", "Sport & Outdoor"], ["reisen-urlaub", "Reisen & Urlaub"], ["tierbedarf", "Tierbedarf"]]],
        ["Auto, Finanzen & Specials", [["auto-motorrad", "Auto & Motorrad"], ["handy-internet", "Handy & Internet"], ["finanzen-versicherungen", "Finanzen & Versicherungen"], ["vertraege-dienstleistungen", "Verträge & Dienstleistungen"], ["tickets-events", "Tickets & Events"], ["allgemein", "Allgemein"]]]
      ];
    var links = [{ href: listHref("category", ""), label: copy.navAllCategories }];
    groups.forEach(function (group) {
      links.push({ heading: group[0] });
      group[1].forEach(function (item) {
        links.push({ href: listHref("category", item[0]), label: item[1] });
      });
    });
    return links;
  }

  function modeLinks() {
    return [
      { href: listHref("mode", ""), label: copy.navAllDeals },
      { href: listHref("mode", "listing"), label: "DirektDeal", mode: "listing" },
      { href: listHref("mode", "cashback"), label: "SparDeal", mode: "cashback" },
      { href: listHref("mode", "referral"), label: "ShareDeal", mode: "referral" },
      { href: listHref("mode", "shareplus"), label: "ShareDeal+", mode: "shareplus" },
      { href: listHref("mode", "creator"), label: "StarDeal", mode: "creator" }
    ];
  }

  function addNavFold(nav, title, kind, links) {
    var rule = document.createElement("hr");
    rule.className = "nav-rule";
    nav.appendChild(rule);
    var block = document.createElement("div");
    block.className = "nav-fold";
    var button = document.createElement("button");
    button.type = "button";
    button.className = "nav-fold-button";
    button.setAttribute("aria-expanded", "false");
    var icon = document.createElement("span");
    icon.className = kind === "category" ? "category-icon" : "offer-icon is-plain";
    icon.setAttribute("aria-hidden", "true");
    var label = document.createElement("span");
    label.textContent = title;
    var caret = document.createElement("span");
    caret.className = "shelf-caret";
    caret.setAttribute("aria-hidden", "true");
    button.appendChild(icon);
    button.appendChild(label);
    button.appendChild(caret);
    var list = document.createElement("div");
    list.className = "nav-fold-list";
    list.hidden = true;
    links.forEach(function (item) {
      if (item.heading) {
        var heading = document.createElement("p");
        heading.className = "nav-group";
        heading.textContent = item.heading;
        list.appendChild(heading);
        return;
      }
      var link = document.createElement("a");
      link.href = item.href;
      if (item.mode) {
        link.className = "is-" + item.mode;
        var mark = document.createElement("span");
        mark.className = "offer-icon is-" + (item.mode === "shareplus" ? "referral" : item.mode);
        mark.setAttribute("aria-hidden", "true");
        link.appendChild(mark);
      }
      if (item.mode === "shareplus") {
        link.appendChild(document.createTextNode("ShareDeal"));
        var plus = document.createElement("span");
        plus.className = "offer-plus";
        plus.textContent = "+";
        link.appendChild(plus);
      } else {
        link.appendChild(document.createTextNode(item.label));
      }
      list.appendChild(link);
    });
    button.addEventListener("click", function () {
      list.hidden = !list.hidden;
      button.setAttribute("aria-expanded", list.hidden ? "false" : "true");
    });
    block.appendChild(button);
    block.appendChild(list);
    nav.appendChild(block);
  }

  var menuIcons = {
    account: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="8" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 19.2c1.5-3.1 3.9-4.6 7-4.6s5.5 1.5 7 4.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    manage: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="8" cy="7" r="1.6" fill="currentColor"/><circle cx="15" cy="12" r="1.6" fill="currentColor"/><circle cx="10" cy="17" r="1.6" fill="currentColor"/></svg>',
    saved: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-3.5L6 20V5.5a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    logout: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M10 7H7.5A1.5 1.5 0 0 0 6 8.5v7A1.5 1.5 0 0 0 7.5 17H10M13 12h6M16.5 9.5 19 12l-2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  function menuItem(kind, label, href) {
    var item = href ? document.createElement("a") : document.createElement("button");
    if (href) item.href = href;
    else item.type = "button";
    item.className = "account-menu-item";
    item.setAttribute("role", "menuitem");
    item.innerHTML = menuIcons[kind] + "<span></span>";
    item.querySelector("span").textContent = label;
    return item;
  }

  function signOutNow(button) {
    var api = client();
    if (!api) return;
    if (button) button.disabled = true;
    api.auth.signOut().then(function () {
      window.location.assign(pageUrl("login.html"));
    });
  }

  function fillAccountPanel(panel, isAdmin, includeSaved) {
    panel.replaceChildren();
    panel.appendChild(menuItem("account", copy.account, pageUrl("dashboard.html")));
    if (isAdmin) panel.appendChild(menuItem("manage", copy.manage, "admin.html"));
    if (includeSaved) panel.appendChild(menuItem("saved", copy.saved, pageUrl("dashboard.html") + "#saved"));
    var logout = menuItem("logout", copy.logout);
    logout.addEventListener("click", function () { signOutNow(logout); });
    panel.appendChild(logout);
  }

  function renderNavAccount(signedIn, profile, session, isAdmin) {
    var foot = document.querySelector("[data-nav-account]");
    if (!foot) return;
    var nameText = signedIn ? accountName(profile, session) : "";
    foot.replaceChildren();
    if (signedIn) {
      var saved = document.createElement("a");
      saved.className = "nav-login";
      saved.href = pageUrl("dashboard.html") + "#saved";
      saved.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-3.5L6 20V5.5a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg><span></span>';
      saved.querySelector("span").textContent = lang === "en" ? "Saved" : "Gespeichert";
      foot.appendChild(saved);
    }
    var link = document.createElement("a");
    link.className = "nav-login";
    link.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="8" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 19.2c1.5-3.1 3.9-4.6 7-4.6s5.5 1.5 7 4.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span></span>';
    if (signedIn) {
      link.href = pageUrl("dashboard.html");
      link.querySelector("span").textContent = copy.account;
    } else {
      link.href = pageUrl("login.html");
      link.setAttribute("data-open-auth", "");
      link.querySelector("span").textContent = copy.signIn;
    }
    foot.appendChild(link);
    var menuFoot = foot.parentElement;
    var oldLogout = menuFoot ? menuFoot.querySelector("[data-nav-logout]") : null;
    if (oldLogout) oldLogout.remove();
    var shelf = document.querySelector("[data-shelf-account]");
    if (shelf) {
      shelf.replaceChildren();
      var shelfMenu = document.createElement("div");
      shelfMenu.className = "shelf-account";
      shelfMenu.setAttribute("data-account-menu", "");
      var shelfButton = document.createElement("button");
      shelfButton.type = "button";
      shelfButton.className = "shelf-avatar";
      shelfButton.setAttribute("aria-haspopup", "menu");
      shelfButton.setAttribute("aria-expanded", "false");
      if (signedIn) {
        shelfButton.setAttribute("aria-label", nameText);
        shelfButton.appendChild(accountAvatar(profile, nameText));
        var shelfPanel = document.createElement("div");
        shelfPanel.className = "account-menu-panel";
        shelfPanel.hidden = true;
        shelfPanel.setAttribute("role", "menu");
        fillAccountPanel(shelfPanel, !!isAdmin, true);
        shelfButton.addEventListener("click", function (event) {
          event.stopPropagation();
          var open = shelfPanel.hidden;
          shelfPanel.hidden = !open;
          shelfButton.setAttribute("aria-expanded", open ? "true" : "false");
        });
        shelfMenu.appendChild(shelfButton);
        shelfMenu.appendChild(shelfPanel);
      } else {
        shelfButton.setAttribute("data-open-auth", "");
        shelfButton.setAttribute("aria-label", lang === "en" ? "Log in" : "Einloggen");
        shelfButton.innerHTML = menuIcons.account;
        shelfMenu.appendChild(shelfButton);
      }
      shelf.appendChild(shelfMenu);
    }
    var headingAvatar = document.querySelector("[data-account-heading-avatar]");
    if (headingAvatar) {
      headingAvatar.replaceChildren();
      if (signedIn) {
        headingAvatar.hidden = false;
        headingAvatar.appendChild(accountAvatar(profile, nameText));
      } else {
        headingAvatar.hidden = true;
      }
    }
    var appLogin = document.querySelector("[data-app-login]");
    if (appLogin) {
      appLogin.href = signedIn ? pageUrl("dashboard.html") : pageUrl("login.html");
      if (signedIn) appLogin.removeAttribute("data-open-auth");
      else appLogin.setAttribute("data-open-auth", "");
      var caption = appLogin.querySelector("span");
      var oldAvatar = appLogin.querySelector(".account-avatar");
      if (oldAvatar) oldAvatar.remove();
      var icon = appLogin.querySelector("svg");
      if (icon) icon.hidden = false;
      if (caption) caption.textContent = signedIn ? nameText : (lang === "en" ? "Log in" : "Einloggen");
      if (signedIn) appLogin.setAttribute("aria-label", nameText);
      else appLogin.removeAttribute("aria-label");
    }
  }

  function layoutHeader() {
    var header = document.querySelector(".site-header");
    var bar = header && header.querySelector(".header-inner");
    if (!header || !bar) return;
    var toggle = header.querySelector(".nav-toggle");
    var brand = header.querySelector(".brand");
    var nav = header.querySelector(".site-nav");
    var search = header.querySelector(".header-search");
    var actions = header.querySelector(".header-actions");
    var account = header.querySelector("[data-account-slot]");

    if (!search) {
      search = document.createElement("form");
      search.className = "header-search";
      search.method = "get";
      search.action = lang === "en" ? "index-en.html" : "index.html";
      search.setAttribute("role", "search");
    }
    var input = search.querySelector("input") || document.querySelector("[data-deal-search]");
    if (!input) {
      input = document.createElement("input");
      input.type = "search";
      input.name = "q";
    }
    if (input.parentElement !== search) search.appendChild(input);
    input.setAttribute("aria-label", copy.search);
    if (!input.getAttribute("placeholder")) input.placeholder = copy.searchPlaceholder;
    if (document.body.getAttribute("data-page") === "deals") input.setAttribute("data-deal-search", "");

    if (!actions) {
      actions = document.createElement("div");
      actions.className = "header-actions";
    }
    if (account && account.parentElement !== actions) actions.insertBefore(account, actions.firstChild);
    if (!document.querySelector(".create-button")) {
      var create = document.createElement("a");
      create.className = "create-button";
      create.href = lang === "en" ? "submit-deal.html?lang=en" : "submit-deal.html";
      create.textContent = copy.create;
      actions.appendChild(create);
    }

    if (toggle && !toggle.querySelector(".burger-lines")) {
      toggle.textContent = "";
      var lines = document.createElement("span");
      lines.className = "burger-lines";
      lines.setAttribute("aria-hidden", "true");
      var hidden = document.createElement("span");
      hidden.className = "visually-hidden";
      hidden.textContent = copy.openMenu;
      toggle.appendChild(lines);
      toggle.appendChild(hidden);
    }
    if (toggle) toggle.setAttribute("aria-label", copy.openMenu);

    [toggle, brand, search, actions].forEach(function (node) {
      if (node && node.parentElement !== bar) bar.appendChild(node);
      else if (node) bar.appendChild(node);
    });
    if (nav && nav.parentElement !== document.body) document.body.appendChild(nav);
    header.querySelectorAll(".language-switch").forEach(function (link) {
      if (!nav || !nav.contains(link)) link.remove();
    });
    var controls = header.querySelector(".header-controls");
    if (controls && !controls.children.length) controls.remove();
  }

  function slot() {
    var existing = document.querySelector("[data-account-slot]");
    if (existing) return existing;
    var actions = document.querySelector(".header-actions");
    if (!actions) return null;
    var element = document.createElement("div");
    element.className = "account-slot";
    element.setAttribute("data-account-slot", "");
    actions.insertBefore(element, actions.querySelector(".create-button"));
    return element;
  }

  function renderSignedOut() {
    var target = slot();
    if (!target) return;
    target.replaceChildren();
    var link = document.createElement("a");
    link.className = "account-menu-button";
    link.href = pageUrl("login.html");
    link.setAttribute("data-open-auth", "");
    link.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="8" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 19.2c1.5-3.1 3.9-4.6 7-4.6s5.5 1.5 7 4.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span></span>';
    link.querySelector("span").textContent = copy.signIn;
    target.appendChild(link);
    renderNavAccount(false);
  }

  function renderSignedIn(session, profile, isAdmin, isCreator, isSuperadmin) {
    var target = slot();
    if (!target) return;
    target.replaceChildren();

    var nameText = accountName(profile, session);
    var roleText = isSuperadmin ? copy.superadmin : (isAdmin ? copy.admin : "");
    var root = document.createElement("div");
    root.className = "account-menu";
    root.setAttribute("data-account-menu", "");

    var button = document.createElement("button");
    button.type = "button";
    button.className = "account-menu-button";
    button.setAttribute("aria-haspopup", "menu");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", nameText + (roleText ? ", " + roleText : "") + ", " + copy.menu);

    button.appendChild(accountAvatar(profile, nameText));
    var identity = document.createElement("span");
    identity.className = "account-menu-identity";
    var name = document.createElement("span");
    name.className = "account-menu-name";
    name.textContent = nameText;
    identity.appendChild(name);
    if (roleText) {
      var role = document.createElement("span");
      role.className = "account-role is-admin";
      role.textContent = roleText;
      identity.appendChild(role);
    }
    button.appendChild(identity);

    var panel = document.createElement("div");
    panel.className = "account-menu-panel";
    panel.hidden = true;
    panel.setAttribute("role", "menu");

    fillAccountPanel(panel, isAdmin, false);
    renderNavAccount(true, profile, session, isAdmin);
    root.appendChild(button);
    root.appendChild(panel);
    target.appendChild(root);

    button.addEventListener("click", function (event) {
      event.stopPropagation();
      var open = panel.hidden;
      panel.hidden = !open;
      button.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  if (!window.bundealAccountMenuBound) {
    window.bundealAccountMenuBound = true;
    document.addEventListener("click", function (event) {
      document.querySelectorAll("[data-account-menu]").forEach(function (root) {
        if (root.contains(event.target)) return;
        var panel = root.querySelector(".account-menu-panel");
        var button = root.querySelector(".account-menu-button, .shelf-avatar");
        if (panel) panel.hidden = true;
        if (button) button.setAttribute("aria-expanded", "false");
      });
    });
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      var dialog = document.querySelector("[data-auth-dialog]");
      if (dialog && !dialog.hidden) {
        dialog.hidden = true;
        return;
      }
      document.querySelectorAll("[data-account-menu]").forEach(function (root) {
        var panel = root.querySelector(".account-menu-panel");
        var button = root.querySelector(".account-menu-button, .shelf-avatar");
        if (panel) panel.hidden = true;
        if (button) button.setAttribute("aria-expanded", "false");
      });
    });
    document.addEventListener("click", function (event) {
      var opener = event.target.closest && event.target.closest("[data-open-auth]");
      if (opener) {
        event.preventDefault();
        openAuth("");
        return;
      }
      var create = event.target.closest && event.target.closest(".create-button");
      if (!create) return;
      event.preventDefault();
      var href = create.getAttribute("href");
      var api = client();
      if (!api) {
        openAuth("create");
        return;
      }
      api.auth.getSession().then(function (result) {
        if (result.data && result.data.session) window.location.assign(href);
        else openAuth("create");
      }).catch(function () {
        openAuth("create");
      });
    });
  }

  var authIntent = "";
  var openInviteAfterRefresh = false;

  function fieldLabel(text, input) {
    var label = document.createElement("label");
    var span = document.createElement("span");
    span.textContent = text;
    label.appendChild(span);
    label.appendChild(input);
    return label;
  }

  function setAuthMode(form, mode) {
    form.setAttribute("data-mode", mode);
    var extra = form.querySelector("[data-register-fields]");
    var submit = form.querySelector("[data-auth-submit]");
    var toggle = form.querySelector("[data-auth-switch]");
    var idLabel = form.querySelector("[data-auth-id-label]");
    var idInput = form.querySelector("[name='email']");
    if (extra) extra.hidden = mode !== "register";
    var nameInput = form.querySelector("[name='username']");
    if (nameInput) nameInput.required = mode === "register";
    if (submit) submit.textContent = mode === "register" ? copy.authRegister : copy.authNext;
    if (toggle) toggle.textContent = mode === "register" ? copy.authSwitchLogin : copy.authSwitchRegister;
    if (idLabel) idLabel.textContent = mode === "register" ? copy.authEmail : copy.authIdentifier;
    if (idInput) {
      idInput.type = mode === "register" ? "email" : "text";
      idInput.autocomplete = mode === "register" ? "email" : "username";
    }
  }

  function ensureAuthDialog() {
    var existing = document.querySelector("[data-auth-dialog]");
    if (existing) return existing;
    var dialog = document.createElement("div");
    dialog.className = "auth-dialog";
    dialog.setAttribute("data-auth-dialog", "");
    dialog.hidden = true;
    var sheet = document.createElement("div");
    sheet.className = "auth-sheet";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.setAttribute("aria-labelledby", "auth-dialog-title");
    var brand = document.createElement("a");
    brand.className = "auth-brand";
    brand.href = lang === "en" ? "index-en.html" : "index.html";
    var logo = document.createElement("img");
    logo.src = "assets/logo.svg?v=4";
    logo.alt = "BunDeal";
    brand.appendChild(logo);
    var close = document.createElement("button");
    close.type = "button";
    close.className = "auth-close";
    close.setAttribute("aria-label", copy.authClose);
    close.textContent = "×";
    var title = document.createElement("h2");
    title.id = "auth-dialog-title";
    title.textContent = copy.authTitle;
    var lead = document.createElement("p");
    lead.className = "lead";
    lead.setAttribute("data-auth-lead", "");
    lead.textContent = copy.authLead;
    var form = document.createElement("form");
    var email = document.createElement("input");
    email.type = "text";
    email.name = "email";
    email.autocomplete = "username";
    email.required = true;
    email.placeholder = lang === "en" ? "name or name@email.com" : "name oder name@email.de";
    var password = document.createElement("input");
    password.type = "password";
    password.name = "password";
    password.autocomplete = "current-password";
    password.required = true;
    password.minLength = 8;
    var extra = document.createElement("div");
    extra.setAttribute("data-register-fields", "");
    extra.hidden = true;
    var password2 = document.createElement("input");
    password2.type = "password";
    password2.name = "password2";
    password2.autocomplete = "new-password";
    password2.minLength = 8;
    var username = document.createElement("input");
    username.type = "text";
    username.name = "username";
    username.autocomplete = "username";
    username.maxLength = 30;
    username.spellcheck = false;
    var usernameHint = document.createElement("small");
    usernameHint.textContent = copy.authUsernameHint;
    var usernameField = fieldLabel(copy.authUsername, username);
    usernameField.appendChild(usernameHint);
    extra.appendChild(fieldLabel(copy.authPasswordAgain, password2));
    extra.appendChild(usernameField);
    var stay = document.createElement("label");
    stay.className = "check-row";
    var stayBox = document.createElement("input");
    stayBox.type = "checkbox";
    stayBox.name = "stay";
    stayBox.checked = true;
    var stayText = document.createElement("span");
    stayText.textContent = copy.authStay;
    stay.appendChild(stayBox);
    stay.appendChild(stayText);
    var submit = document.createElement("button");
    submit.type = "submit";
    submit.className = "button button-primary";
    submit.setAttribute("data-auth-submit", "");
    submit.textContent = copy.authNext;
    var status = document.createElement("p");
    status.className = "status";
    status.setAttribute("data-auth-modal-status", "");
    status.setAttribute("role", "status");
    var toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "auth-switch";
    toggle.setAttribute("data-auth-switch", "");
    toggle.textContent = copy.authSwitchRegister;
    var idField = fieldLabel(copy.authIdentifier, email);
    idField.querySelector("span").setAttribute("data-auth-id-label", "");
    form.appendChild(idField);
    form.appendChild(fieldLabel(copy.authPassword, password));
    form.appendChild(extra);
    form.appendChild(stay);
    form.appendChild(submit);
    form.appendChild(status);
    form.appendChild(toggle);
    setAuthMode(form, "login");
    sheet.appendChild(close);
    sheet.appendChild(brand);
    sheet.appendChild(title);
    sheet.appendChild(lead);
    sheet.appendChild(form);
    dialog.appendChild(sheet);
    document.body.appendChild(dialog);
    close.addEventListener("click", function () { dialog.hidden = true; authIntent = ""; });
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) { dialog.hidden = true; authIntent = ""; }
    });
    toggle.addEventListener("click", function () {
      setAuthMode(form, form.getAttribute("data-mode") === "register" ? "login" : "register");
      status.textContent = "";
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var api = client();
      status.className = "form-error";
      if (!api) {
        status.textContent = copy.authOffline;
        return;
      }
      var mode = form.getAttribute("data-mode") === "register" ? "register" : "login";
      var passwordValue = password.value;
      if (passwordValue.length < 8) {
        status.textContent = copy.authPasswordShort;
        return;
      }
      if (mode === "register" && password2.value !== passwordValue) {
        status.textContent = copy.authMismatch;
        return;
      }
      var named = window.bundealUtils && window.bundealUtils.accountName
        ? window.bundealUtils.accountName(username.value)
        : null;
      if (mode === "register" && !named) {
        status.textContent = copy.authUsernameInvalid;
        return;
      }
      var previous = "1";
      try {
        previous = localStorage.getItem("bundeal-stay") || "1";
        localStorage.setItem("bundeal-stay", stayBox.checked ? "1" : "0");
      } catch (error) {}
      function restoreStay() {
        try { localStorage.setItem("bundeal-stay", previous); } catch (error) {}
      }
      submit.disabled = true;
      var identifier = email.value.trim();
      var resolveEmail = mode === "register"
        ? Promise.resolve(identifier)
        : (window.bundealUtils && window.bundealUtils.loginEmail
          ? window.bundealUtils.loginEmail(api, identifier)
          : Promise.resolve(identifier.indexOf("@") === -1 ? "" : identifier));
      resolveEmail.then(function (resolved) {
        if (!resolved) {
          submit.disabled = false;
          restoreStay();
          status.textContent = copy.authFailed;
          return null;
        }
        if (mode === "register") {
          var metadata = {
            username: named.username,
            display_name: named.display
          };
          return api.auth.signUp({
            email: resolved,
            password: passwordValue,
            options: Object.keys(metadata).length ? { data: metadata } : {}
          });
        }
        return api.auth.signInWithPassword({ email: resolved, password: passwordValue });
      }).then(function (result) {
        if (!result) return;
        submit.disabled = false;
        var session = result.data && result.data.session;
        if (result.error || (mode === "login" && !session)) {
          restoreStay();
          status.textContent = mode === "register" ? copy.authRegisterFailed : copy.authFailed;
          return;
        }
        if (!session) {
          status.className = "status";
          status.textContent = copy.authConfirm;
          return;
        }
        if (authIntent === "create") {
          window.location.assign(pageUrl("submit-deal.html"));
          return;
        }
        var intent = authIntent;
        dialog.hidden = true;
        authIntent = "";
        status.textContent = "";
        if (intent === "invite") openInviteAfterRefresh = true;
        refresh();
      }).catch(function () {
        submit.disabled = false;
        restoreStay();
        status.textContent = mode === "register" ? copy.authRegisterFailed : copy.authFailed;
      });
    });
    return dialog;
  }

  function openAuth(intent) {
    authIntent = intent || "";
    var dialog = ensureAuthDialog();
    var form = dialog.querySelector("form");
    var joining = authIntent === "invite" || authIntent === "create";
    if (form) setAuthMode(form, joining ? "register" : "login");
    var title = dialog.querySelector("#auth-dialog-title");
    var lead = dialog.querySelector("[data-auth-lead]");
    if (title) title.textContent = copy.authTitle;
    if (lead) {
      lead.textContent = authIntent === "invite" ? copy.authLeadInvite
        : authIntent === "create" ? copy.authLeadCreate
        : copy.authLead;
    }
    var status = dialog.querySelector("[data-auth-modal-status]");
    if (status) status.textContent = "";
    dialog.hidden = false;
    var stay = dialog.querySelector("[name='stay']");
    if (stay) {
      try { stay.checked = localStorage.getItem("bundeal-stay") !== "0"; }
      catch (error) { stay.checked = true; }
    }
    var email = dialog.querySelector("[name='email']");
    if (email) email.focus();
  }

  function settleInvite(api) {
    var code = "";
    try { code = sessionStorage.getItem("bundeal-invite") || ""; } catch (error) {}
    if (!/^[a-z0-9]{10}$/.test(code)) {
      api.rpc("close_invite_window");
      return;
    }
    api.rpc("record_account_referral", { p_referral_code: code }).then(function (result) {
      var message = result && result.error && result.error.message ? result.error.message : "";
      if (!result.error || message.indexOf("already recorded") !== -1 || message.indexOf("invite closed") !== -1 || message.indexOf("not usable") !== -1) {
        try { sessionStorage.removeItem("bundeal-invite"); } catch (error) {}
      }
      if (!result.error) api.rpc("close_invite_window");
    });
  }

  var inviteCode = "";

  function inviteLink() {
    if (!inviteCode) return "";
    return window.location.origin + "/register.html?einladung=" + inviteCode;
  }

  function openInvite() {
    var dialog = document.querySelector("[data-invite-dialog]");
    if (!dialog) {
      dialog = document.createElement("div");
      dialog.className = "auth-dialog";
      dialog.setAttribute("data-invite-dialog", "");
      dialog.hidden = true;
      dialog.innerHTML = '<div class="auth-sheet invite-sheet" role="dialog" aria-modal="true"><button type="button" class="auth-close" data-invite-close aria-label="' + copy.authClose + '">×</button><a class="auth-brand" href="' + (lang === "en" ? "index-en.html" : "index.html") + '"><img src="assets/logo.svg?v=4" alt="BunDeal"></a><h2 data-invite-title></h2><p data-invite-lead></p><input data-invite-url readonly><div class="invite-actions" data-invite-actions></div><p data-invite-note></p></div>';
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog || event.target.closest("[data-invite-close]")) dialog.hidden = true;
      });
      document.body.appendChild(dialog);
    }
    dialog.querySelector("[data-invite-title]").textContent = copy.inviteTitle;
    var lead = dialog.querySelector("[data-invite-lead]");
    var input = dialog.querySelector("[data-invite-url]");
    var actions = dialog.querySelector("[data-invite-actions]");
    var note = dialog.querySelector("[data-invite-note]");
    actions.replaceChildren();
    var link = inviteLink();
    if (!link) {
      lead.textContent = copy.inviteLead;
      input.hidden = true;
      note.textContent = "";
    } else {
      lead.textContent = copy.inviteLead;
      input.hidden = false;
      input.value = link;
      note.textContent = "";
      var copyButton = document.createElement("button");
      copyButton.type = "button";
      copyButton.className = "button button-primary";
      copyButton.textContent = copy.inviteCopy;
      copyButton.addEventListener("click", function () {
        var done = function () {
          if (window.bundealHint) window.bundealHint(copyButton, copy.inviteCopied);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(link).then(done).catch(function () {
            input.focus();
            input.select();
          });
        } else {
          input.focus();
          input.select();
        }
      });
      var channels = document.createElement("div");
      channels.className = "invite-channels";
      var mail = document.createElement("a");
      mail.className = "invite-channel";
      mail.href = "mailto:?subject=" + encodeURIComponent(copy.inviteTitle) + "&body=" + encodeURIComponent(link);
      mail.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#1a73e8"/><rect x="7" y="10" width="18" height="12" rx="1.5" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M8 11.2 16 17l8-5.8" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg><span></span>';
      mail.querySelector("span").textContent = copy.inviteMail;
      var whatsapp = document.createElement("a");
      whatsapp.className = "invite-channel";
      whatsapp.href = "https://wa.me/?text=" + encodeURIComponent(copy.inviteTitle + " " + link);
      whatsapp.target = "_blank";
      whatsapp.rel = "noopener";
      whatsapp.innerHTML = '<svg viewBox="12.5 12.5 150 150" aria-hidden="true"><defs><linearGradient id="waGrad" x1="85.915" x2="86.535" y1="32.567" y2="137.092" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#57d163"/><stop offset="1" stop-color="#23b33a"/></linearGradient></defs><path fill="#fff" d="m12.966 161.238 10.439-38.114a73.42 73.42 0 0 1-9.821-36.772c.017-40.556 33.021-73.55 73.578-73.55 19.681.01 38.154 7.669 52.047 21.572s21.537 32.383 21.53 52.037c-.018 40.553-33.027 73.553-73.578 73.553h-.032c-12.313-.005-24.412-3.094-35.159-8.954z"/><path fill="url(#waGrad)" d="M87.184 25.227c-33.733 0-61.166 27.423-61.178 61.13a60.98 60.98 0 0 0 9.349 32.535l1.455 2.313-6.179 22.558 23.146-6.069 2.235 1.324c9.387 5.571 20.15 8.517 31.126 8.523h.023c33.707 0 61.14-27.426 61.153-61.135a60.75 60.75 0 0 0-17.895-43.251 60.75 60.75 0 0 0-43.235-17.928z"/><path fill="#fff" fill-rule="evenodd" d="M68.772 55.603c-1.378-3.061-2.828-3.123-4.137-3.176l-3.524-.043c-1.226 0-3.218.46-4.902 2.3s-6.435 6.287-6.435 15.332 6.588 17.785 7.506 19.013 12.718 20.381 31.405 27.75c15.529 6.124 18.689 4.906 22.061 4.6s10.877-4.447 12.408-8.74 1.532-7.971 1.073-8.74-1.685-1.226-3.525-2.146-10.877-5.367-12.562-5.981-2.91-.919-4.137.921-4.746 5.979-5.819 7.206-2.144 1.381-3.984.462-7.76-2.861-14.784-9.124c-5.465-4.873-9.154-10.891-10.228-12.73s-.114-2.835.808-3.751c.825-.824 1.838-2.147 2.759-3.22s1.224-1.84 1.836-3.065.307-2.301-.153-3.22-4.032-10.011-5.666-13.647"/></svg><span></span>';
      whatsapp.querySelector("span").textContent = copy.inviteWhatsapp;
      channels.appendChild(mail);
      channels.appendChild(whatsapp);
      actions.appendChild(copyButton);
      actions.appendChild(channels);
    }
    dialog.hidden = false;
  }

  document.addEventListener("click", function (event) {
    var button = event.target.closest("[data-invite-open]");
    if (!button) return;
    event.preventDefault();
    var api = client();
    if (!api) {
      openAuth("invite");
      return;
    }
    api.auth.getSession().then(function (result) {
      var session = result.data && result.data.session;
      if (!session) {
        openAuth("invite");
        return;
      }
      if (inviteCode) {
        openInvite();
        return;
      }
      api.from("profiles").select("referral_code").eq("id", session.user.id).maybeSingle().then(function (profile) {
        inviteCode = profile.data && profile.data.referral_code || "";
        openInvite();
      }).catch(function () {
        openInvite();
      });
    }).catch(function () {
      openAuth("invite");
    });
  });

  function refresh() {
    layoutHeader();
    renderNav();
    var api = client();
    if (!api) {
      renderSignedOut();
      return;
    }
    api.auth.getSession().then(function (result) {
      var session = result.data && result.data.session;
      if (!session) {
        openInviteAfterRefresh = false;
        renderSignedOut();
        return null;
      }
      settleInvite(api);
      return Promise.all([
        api.from("profiles").select("username, display_name, referral_code, avatar_url, updated_at").eq("id", session.user.id).maybeSingle(),
        api.from("user_roles").select("role").eq("user_id", session.user.id)
      ]).then(function (results) {
        var profile = results[0] && !results[0].error ? results[0].data || {} : {};
        inviteCode = profile.referral_code || "";
        if (openInviteAfterRefresh) {
          openInviteAfterRefresh = false;
          openInvite();
        }
        var roles = results[1] && !results[1].error ? results[1].data || [] : [];
        var isSuperadmin = roles.some(function (entry) { return entry.role === "superadmin"; });
        var isAdmin = isSuperadmin || roles.some(function (entry) { return entry.role === "admin"; });
        var isCreator = roles.some(function (entry) { return entry.role === "creator"; });
        renderSignedIn(session, profile, isAdmin, isCreator, isSuperadmin);
      });
    }).catch(function () {
      openInviteAfterRefresh = false;
      renderSignedOut();
    });
  }

  window.bundealRefreshAccountMenu = refresh;
  refresh();
})();
