// Public deal list, deal detail and suggestion form.
// A tracking link is opened only by begin_affiliate_click. The deal row never includes that URL.
(function () {
  var utils = window.bundealUtils || {};
  var params = new URLSearchParams(window.location.search);
  var lang = params.get("lang") === "en" || document.documentElement.lang === "en" ? "en" : "de";
  var page = document.body.getAttribute("data-page");
  var copy = {
    de: {
      proto: "Kauf noch nicht möglich. Die Angebote sind Beispiele, eine Auszahlung ist nicht freigeschaltet.",
      listTitle: "Angebote",
      listLead: "Der Händlerpreis ist der Preis im Shop. Cashback ist eine spätere Zahlung von BunDeal aus bestätigter Provision.",
      emptyTitle: "Die ersten Angebote folgen.",
      emptyBody: "Jedes Angebot zeigt, was dazu gehört: ein Deal ohne Cashback, nur Cashback, Cashback mit Empfehlung, oder zusätzlich eine Creator-Kampagne.",
      noHitsTitle: "Keine Treffer",
      noHitsBody: "Suchbegriff, Kategorie, Art oder Händler ändern.",
      merchantEmptyTitle: "Keine Angebote",
      merchantEmptyBody: "Für diesen Händler ist noch kein veröffentlichter Deal online.",
      memberEmptyTitle: "Noch keine Deals",
      memberEmptyBody: "Dieser Nutzer hat noch kein veröffentlichtes Angebot.",
      merchantTitle: "Händler",
      createLabel: "+ Erstellen",
      footerAbout: "Was ist BunDeal",
      footerPrivacy: "Datenschutz",
      footerLegal: "Impressum",
      searchPlaceholder: "Deals suchen",
      tagline: "Gemeinsam mehr sparen.",
      skip: "Zum Inhalt",
      inviteFriends: "Freunde einladen",
      filterSearch: "Suche",
      filterAll: "Alle",
      filterCategory: "Kategorien",
      filterMode: "Deal-Art",
      allModes: "Alle Deals",
      tagCashback: "35 % der Provision",
      tagReferral: "15 % der Provision",
      likeReco: "Empfehlen",
      likedReco: "Empfohlen",
      likeNeed: "Zum Empfehlen einloggen.",
      filterMerchant: "Händler",
      wasPrice: "Vorheriger Shop-Preis",
      shopCut: "im Shop",
      temperature: "Empfehlungsanzahl",
      comments: "Kommentare",
      share: "Teilen",
      shared: "Link kopiert.",
      like: "Speichern",
      liked: "Gespeichert",
      unsaved: "Entfernt",
      likeSignIn: "Zum Speichern anmelden.",
      openDeal: "Zum Deal*",
      allCategories: "Alle Kategorien",
      postedMin: "vor {n} Min.",
      postedHour: "vor {n} Std.",
      postedDay: "vor {n} Tagen",
      postedDayOne: "vor 1 Tag",
      postedOn: "Gepostet",
      modeListing: "DirektDeal",
      modeCashback: "SparDeal",
      modeReferral: "ShareDeal",
      modeSharePlus: "ShareDeal+",
      modeCreator: "StarDeal",
      benefitListing: "",
      benefitCashback: "Zusätzlich sparen über Cashback",
      benefitReferral: "Zusätzlich sparen über Cashback und Weiterempfehlung",
      benefitCreator: "Zusätzlich sparen über Cashback, Weiterempfehlung und Creator",
      estimateShort: "Schätzwert, kein Versprechen",
      noteListing: "Nur der Angebotspreis. Kein Cashback und kein Empfehlungslink.",
      noteCashback: "Cashback auf deinen bestätigten Kauf.",
      noteReferral: "Cashback für den Käufer. Nach dem eigenen Kauf kann ein persönlicher Link geteilt werden.",
      noteCreator: "Cashback, Empfehlung und eine Creator-Kampagne sind möglich.",
      navSuggest: "Vorschlag",
      navLogin: "Anmelden",
      submitEyebrow: "Aus der Community",
      submitLead: "BunDeal prüft den Vorschlag. Er wird nicht automatisch veröffentlicht.",
      submitStepOne: "Du sendest den Fund",
      submitStepOneBody: "Titel, Link und eine kurze Beschreibung reichen aus.",
      submitStepTwo: "BunDeal prüft ihn",
      submitStepTwoBody: "Preis, Händler und Bedingungen werden kontrolliert.",
      submitStepThree: "Der Deal kann online gehen",
      submitStepThreeBody: "Veröffentlicht wird erst nach der Prüfung.",
      submitNoteTitle: "Du brauchst noch keinen perfekten Text.",
      submitNoteBody: "Wichtig sind ein funktionierender https-Link und genug Informationen, um das Angebot zu prüfen.",
      submitFormTitle: "Dein Vorschlag",
      submitFormLead: "Fülle die wichtigsten Angaben aus.",
      submitButton: "Vorschlag speichern",
      fieldTitle: "Titel",
      fieldTitleHint: "Kurz und eindeutig",
      fieldDescription: "Beschreibung",
      fieldDescriptionHint: "Was ist das Angebot und warum lohnt es sich?",
      fieldUrl: "https-Link",
      fieldUrlHint: "Direkter Link zum Angebot beim Händler",
      fieldPrice: "Preis in Cent, optional",
      fieldPriceHint: "Beispiel: 2499 für 24,99 €",
      missing: "Die Deal-Liste ist in dieser öffentlichen Vorschau noch nicht angebunden.",
      empty: "Es ist noch kein freigeschalteter Deal vorhanden.",
      loading: "Angebote werden geladen.",
      loadFailed: "Die Deals konnten nicht geladen werden.",
      priceLabel: "Du zahlst beim Händler",
      availableAt: "Verfügbar bei",
      descriptionTitle: "Beschreibung",
      shippingIncluded: "zzgl. Versandkosten",
      shippingFree: "Kostenlos",
      shippingIncl: "zzgl. Versandkosten",
      publishedBy: "Veröffentlicht von",
      team: "BunDeal-Team",
      member: "Mitglied",
      modeInfo: "so läuft dieser Deal",
      infoListing: "Hier zahlst du nur den Angebotspreis. Es gibt kein Cashback und keinen Empfehlungslink.",
      infoCashback: "Cashback auf deinen bestätigten Kauf.",
      infoReferral: "Der Käufer erhält Cashback. Nach dem eigenen Kauf kann ein persönlicher Link weitere Käufer zuordnen. Der Bonus gilt jeweils für einen direkten Empfehler, der diesen Deal über den Empfehlungslink kauft. Weitere Ebenen gibt es nicht.",
      infoSharePlus: "Ablauf wie beim ShareDeal. Die Person, die das Konto eingeladen hat, erhält von BunDeal 10 % vom Cashback des Käufers. Das Cashback des Käufers bleibt gleich. Auf demselben Kauf gibt es entweder den persönlichen Deal-Link oder diese 10 %.",
      noteSharePlus: "Cashback und persönlicher Link wie beim ShareDeal. Die Einladung gibt von BunDeal 10 % vom Käufer-Cashback.*",
      infoCreator: "Ablauf wie beim ShareDeal, plus eine Creator-Kampagne. Ein Creator-Anteil wird derzeit nicht ausgezahlt.",
      coinTitleCashback: "Käufer-Cashback",
      coinTitleReferral: "Empfehlungsbonus",
      coinTitleInvite: "Einladungsbonus",
      coinOfPrice: "vom angezeigten Preis",
      coinEstimate: "Schätzung aus den hinterlegten Händlerkonditionen. Gezahlt wird nur der Anteil einer bestätigten Provision",
      coinNet: "Der Händler rechnet die Provision auf den Nettowarenwert. Der angezeigte Preis wird dafür nicht umgerechnet",
      coinCashback: "Das Käufer-Cashback ist ein Anteil der bestätigten Affiliate-Provision. Ohne hinterlegte Konditionen und ohne Freigabe steht hier kein Betrag.",
      coinReferral: "Der Deal-Empfehlungsbonus ist ein eigener Anteil der bestätigten Affiliate-Provision. Er gilt nur, wenn der Händler ihn freigegeben hat und der Kauf über den Empfehlungslink zugeordnet ist.",
      coinInvite: "Der Einladungsbonus ist 10 % vom Käufer-Cashback. Er kommt aus dem BunDeal-Anteil. Das Cashback des Käufers bleibt gleich. Auf demselben Kauf gibt es entweder den persönlichen Deal-Link oder diesen Bonus.",
      shareOverview: "Vorteile im Überblick",
      shareOverviewOpen: "Vorteile anzeigen",
      shareBuyer: "35 % der Provision als Käufer-Cashback",
      shareReferrer: "15 % der Provision als Empfehlungsbonus",
      shareReserve: "Ohne Empfehler bleibt der 15 %-Anteil der Provision in der Gemeinschaftsrücklage.",
      shareConcept: "Anteil der bestätigten Provision, nicht des Händlerpreises. Konzeptbeispiel, kein Versprechen.",
      infoNone: "Kein Cashback und kein Empfehlungsbonus.",
      infoExample: "Rechenbeispiel ansehen",
      clearMerchant: "Alle Händler",
      estimateNote: "Cashback entsteht erst aus bestätigter Provision. Ein angezeigter Schätzwert ist kein Versprechen.",
      affiliateNote: "Anzeige. „Zum Deal“ führt über einen Affiliate-Link zum Händler. BunDeal kann dafür eine Provision erhalten. Der Preis im Shop steigt dadurch nicht. Cookies des Partnernetzwerks und des Shops werden nur nach deiner Einwilligung gesetzt.",
      similarTitle: "Ähnliche Deals",
      tabMenu: "Menü",
      tabInvite: "Einladen",
      tabCreate: "Erstellen",
      tabLogin: "Einloggen",
      loginToBuy: "Einloggen und zum Händler",
      buy: "Zum Händler",
      suggest: "Deal vorschlagen",
      saved: "Der Vorschlag ist gespeichert und wird geprüft.",
      saveFailed: "Der Vorschlag konnte nicht gespeichert werden.",
      invalid: "Bitte Titel, Beschreibung und eine https-Adresse prüfen.",
      ownPending: "Deine offenen Vorschläge",
      noPending: "Du hast keinen offenen Vorschlag."
    },
    en: {
      proto: "Purchase is not possible yet. The offers are examples, and no payout is enabled.",
      listTitle: "Offers",
      listLead: "The merchant price is the shop price. Cashback is a later BunDeal payment from confirmed commission.",
      emptyTitle: "The first offers are on the way.",
      emptyBody: "Each offer shows what it includes: a deal without cashback, cashback only, cashback with a referral, or a creator campaign as well.",
      noHitsTitle: "No matches",
      noHitsBody: "Change the search, category, type or merchant.",
      merchantEmptyTitle: "No offers",
      merchantEmptyBody: "This merchant has no published deal yet.",
      memberEmptyTitle: "No deals yet",
      memberEmptyBody: "This member has not published an offer yet.",
      merchantTitle: "Merchant",
      createLabel: "+ Create",
      footerAbout: "What is BunDeal",
      footerPrivacy: "Privacy",
      footerLegal: "Legal notice",
      searchPlaceholder: "Search deals",
      tagline: "Save more together.",
      skip: "Skip to content",
      inviteFriends: "Invite friends",
      filterSearch: "Search",
      filterAll: "All",
      filterCategory: "Categories",
      filterMode: "Deal type",
      allModes: "All deals",
      tagCashback: "35% of the commission",
      tagReferral: "15% of the commission",
      likeReco: "Recommend",
      likedReco: "Recommended",
      likeNeed: "Sign in to recommend.",
      filterMerchant: "Merchant",
      wasPrice: "Previous shop price",
      shopCut: "in the shop",
      temperature: "Recommendations",
      comments: "Comments",
      share: "Share",
      shared: "Link copied.",
      like: "Save",
      liked: "Saved",
      unsaved: "Removed",
      likeSignIn: "Sign in to save this deal.",
      openDeal: "Open deal*",
      allCategories: "All categories",
      postedMin: "{n} min ago",
      postedHour: "{n} h ago",
      postedDay: "{n} d ago",
      postedDayOne: "1 d ago",
      postedOn: "Posted",
      modeListing: "DirektDeal",
      modeCashback: "SparDeal",
      modeReferral: "ShareDeal",
      modeSharePlus: "ShareDeal+",
      modeCreator: "StarDeal",
      benefitListing: "",
      benefitCashback: "Additionally save through cashback",
      benefitReferral: "Additionally save through cashback and a referral",
      benefitCreator: "Additionally save through cashback, a referral and a creator campaign",
      estimateShort: "Estimate, not a promise",
      noteListing: "Offer price only. No cashback and no referral link.",
      noteCashback: "Cashback on your confirmed purchase.",
      noteReferral: "Cashback for the buyer. After your own purchase you can share a personal link.",
      noteCreator: "Cashback, a referral and a creator campaign are possible.",
      navSuggest: "Suggest",
      navLogin: "Sign in",
      submitEyebrow: "From the community",
      submitLead: "BunDeal reviews the suggestion. It is not published automatically.",
      submitStepOne: "You send the find",
      submitStepOneBody: "A title, link and short description are enough.",
      submitStepTwo: "BunDeal reviews it",
      submitStepTwoBody: "We check the price, merchant and conditions.",
      submitStepThree: "The deal can go online",
      submitStepThreeBody: "It is published only after the review.",
      submitNoteTitle: "Your text does not need to be perfect.",
      submitNoteBody: "A working https link and enough information to review the offer are what matter.",
      submitFormTitle: "Your suggestion",
      submitFormLead: "Add the most important details.",
      submitButton: "Save suggestion",
      fieldTitle: "Title",
      fieldTitleHint: "Short and clear",
      fieldDescription: "Description",
      fieldDescriptionHint: "What is the offer and why is it worthwhile?",
      fieldUrl: "https link",
      fieldUrlHint: "Direct link to the merchant offer",
      fieldPrice: "Price in cents, optional",
      fieldPriceHint: "Example: 2499 for €24.99",
      missing: "The deal list is not connected in this public preview yet.",
      empty: "No published deal is available yet.",
      loading: "Loading offers.",
      loadFailed: "The deals could not be loaded.",
      priceLabel: "You pay the merchant",
      availableAt: "Available at",
      descriptionTitle: "Description",
      shippingIncluded: "plus shipping",
      shippingFree: "Free",
      shippingIncl: "plus shipping",
      publishedBy: "Published by",
      team: "BunDeal team",
      member: "Member",
      modeInfo: "how this deal works",
      infoListing: "Here you pay only the offer price. There is no cashback and no referral link.",
      infoCashback: "Cashback on your confirmed purchase.",
      infoReferral: "The buyer receives cashback. After your own purchase a personal link can match further buyers. The bonus applies to each direct referrer who buys this deal through the referral link. There are no further levels.",
      infoSharePlus: "Same path as a ShareDeal. The person who invited the account receives 10% of the buyer's cashback from BunDeal. The buyer's cashback stays the same. On the same purchase, either the personal deal link or this 10% applies.",
      noteSharePlus: "Cashback and a personal link, as with a ShareDeal. The invite gives 10% of the buyer cashback from BunDeal.*",
      infoCreator: "Same path as a ShareDeal, plus a creator campaign. A creator share is not paid out yet.",
      coinTitleCashback: "Buyer cashback",
      coinTitleReferral: "Referral bonus",
      coinTitleInvite: "Invite bonus",
      coinOfPrice: "of the shown price",
      coinEstimate: "Estimate from the saved shop terms. Only a share of confirmed commission is paid",
      coinNet: "This shop calculates commission on the net goods value. The shown price is not converted",
      coinCashback: "Buyer cashback is a share of the confirmed affiliate commission. Without saved terms and permission, no amount is shown.",
      coinReferral: "The deal referral bonus is a separate share of the confirmed affiliate commission. It applies only when the shop allows it and the purchase is attributed through the referral link.",
      coinInvite: "The invite bonus is 10% of the buyer cashback. It comes from BunDeal's share. The buyer's cashback stays the same. On the same purchase, either the personal deal link or this bonus applies.",
      shareOverview: "Benefits at a glance",
      shareOverviewOpen: "Show benefits",
      shareBuyer: "35% of the commission as buyer cashback",
      shareReferrer: "15% of the commission as a referral bonus",
      shareReserve: "Without a referrer the 15% share of the commission stays in the community reserve.",
      shareConcept: "A share of confirmed commission, not of the shop price. Concept example, not a promise.",
      infoNone: "No cashback and no referral bonus.",
      infoExample: "See the worked example",
      clearMerchant: "All merchants",
      estimateNote: "Cashback comes only from confirmed commission. A shown estimate is not a promise.",
      affiliateNote: "Advertisement. “To the deal” continues through an affiliate link. BunDeal can receive a commission. The shop price does not increase. Cookies of the partner network and the shop are set only after you consent.",
      similarTitle: "Similar deals",
      tabMenu: "Menu",
      tabInvite: "Invite",
      tabCreate: "Create",
      tabLogin: "Log in",
      loginToBuy: "Sign in and continue to the merchant",
      buy: "Continue to the merchant",
      suggest: "Suggest a deal",
      saved: "The suggestion is saved and will be reviewed.",
      saveFailed: "The suggestion could not be saved.",
      invalid: "Check the title, description and an https address.",
      ownPending: "Your open suggestions",
      noPending: "You have no open suggestion."
    }
  };

  function t(key) {
    return (copy[lang] && copy[lang][key]) || key;
  }

  function applyI18n() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(function (element) {
      element.textContent = t(element.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-href-de]").forEach(function (element) {
      var href = lang === "en" ? element.getAttribute("data-href-en") : element.getAttribute("data-href-de");
      if (href) element.setAttribute("href", href);
    });
    var searchBox = document.querySelector("[data-deal-search]");
    if (searchBox) {
      searchBox.placeholder = t("searchPlaceholder");
      searchBox.setAttribute("aria-label", t("filterSearch"));
    }
    var languageSwitch = document.querySelector("[data-language-switch]");
    var current = window.location.pathname.split("/").pop() || "deals.html";
    var slug = utils.safeSlug ? utils.safeSlug(params.get("slug")) : "";
    var ref = params.get("ref") || "";
    var campaign = params.get("c") || "";
    if (!/^[a-z0-9]{10}$/.test(ref)) ref = "";
    if (!/^[a-z0-9]{10}$/.test(campaign)) campaign = "";
    var query = "";
    if (slug) query += "slug=" + encodeURIComponent(slug) + "&";
    if (ref) query += "ref=" + encodeURIComponent(ref) + "&";
    if (campaign) query += "c=" + encodeURIComponent(campaign) + "&";
    if (languageSwitch) {
      if (lang === "en") {
        languageSwitch.textContent = "DE";
        languageSwitch.href = current + (query ? "?" + query.slice(0, -1) : "");
        languageSwitch.lang = "de";
      } else {
        languageSwitch.textContent = "EN";
        languageSwitch.href = current + "?" + query + "lang=en";
        languageSwitch.lang = "en";
      }
    }
  }

  function client() {
    return window.bundealSupabase || null;
  }

  function setStatus(message, isError) {
    var element = document.querySelector("[data-deal-status]");
    if (!element) return;
    element.textContent = message || "";
    element.className = isError ? "form-error" : "status";
  }

  function formatMoney(cents, currency) {
    var amount = Number(cents);
    if (!Number.isFinite(amount)) return "";
    var negative = amount < 0;
    var absolute = Math.abs(Math.trunc(amount));
    var major = Math.floor(absolute / 100);
    var minor = absolute % 100;
    var text = (negative ? "-" : "") + major + "," + (minor < 10 ? "0" : "") + minor;
    return currency === "EUR" ? text + " €" : text + " " + currency;
  }

  function safeImage(url) {
    if (typeof url !== "string" || url.length > 1000) return false;
    if (/^assets\/examples\/[a-z0-9-]+\.svg$/.test(url)) return true;
    return /^https:\/\/[^\s<>"'@#]+$/.test(url);
  }

  function offerMode(value) {
    if (value === "listing" || value === "cashback" || value === "creator") return value;
    return "referral";
  }

  function offerLabel(value) {
    var mode = offerMode(value);
    if (mode === "listing") return t("modeListing");
    if (mode === "cashback") return t("modeCashback");
    if (mode === "creator") return t("modeCreator");
    return t("modeReferral");
  }

  function offerNote(value) {
    var mode = offerMode(value);
    if (mode === "listing") return t("noteListing");
    if (mode === "cashback") return t("noteCashback");
    if (mode === "creator") return t("noteCreator");
    return t("noteReferral");
  }

  function sharePlus(mode, deal) {
    return offerMode(mode) === "referral" && !!(deal && deal.general_referral_allowed);
  }

  function paintDealAction(button, mode, deal) {
    if (!button) return;
    var kind = offerMode(mode);
    var plus = sharePlus(kind, deal);
    var label = document.createElement("span");
    label.appendChild(document.createTextNode((lang === "en" ? "Open " : "Zum ") + (plus ? "ShareDeal" : offerLabel(kind))));
    if (plus) {
      var mark = document.createElement("span");
      mark.className = "deal-plus";
      mark.textContent = "+";
      label.appendChild(mark);
    }
    label.appendChild(document.createTextNode("*"));
    button.className = "button zum-deal is-" + kind + (plus ? " is-plus" : "");
    button.replaceChildren(label);
    button.removeAttribute("data-i18n");
  }

  function copyDealAction(from, to) {
    if (!from || !to) return;
    to.className = from.className;
    to.replaceChildren();
    Array.prototype.forEach.call(from.childNodes, function (node) {
      to.appendChild(node.cloneNode(true));
    });
  }

  function fillOfferPill(node, mode, plus) {
    node.className = "offer-pill is-" + offerMode(mode) + (plus ? " is-plus" : "");
    node.replaceChildren(offerIcon(mode));
    node.appendChild(document.createTextNode(plus ? "ShareDeal" : offerLabel(mode)));
    if (!plus) return;
    var mark = document.createElement("span");
    mark.className = "offer-plus";
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = "+";
    node.appendChild(mark);
  }

  function offerIcon(mode) {
    var icon = document.createElement("span");
    icon.className = "offer-icon is-" + offerMode(mode);
    icon.setAttribute("aria-hidden", "true");
    return icon;
  }

  function offerBadge(value, deal) {
    var mode = offerMode(value);
    var badge = document.createElement(deal ? "button" : "span");
    if (deal) badge.type = "button";
    var plus = sharePlus(mode, deal);
    fillOfferPill(badge, mode, plus);
    if (deal) {
      var star = document.createElement("span");
      star.className = "mode-star";
      star.setAttribute("aria-hidden", "true");
      star.textContent = "*";
      badge.appendChild(star);
      badge.setAttribute("aria-label", (plus ? t("modeSharePlus") : offerLabel(mode)) + ", " + t("modeInfo"));
      badge.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        openModeInfo(mode, deal, badge);
      });
    }
    return badge;
  }

  function coinAmount(cents) {
    var amount = Number(cents);
    if (!isFinite(amount) || amount <= 0) return "";
    var whole = Math.floor(amount / 100);
    var rest = amount % 100;
    var text = String(whole);
    if (rest !== 0 || whole < 100) {
      text += "," + (rest < 10 ? "0" : "") + rest;
    }
    return text + "€";
  }

  function coinFace(bps) {
    var points = Number(bps);
    if (!isFinite(points) || points <= 0) return "";
    var tenths = Math.round(points / 10);
    var whole = Math.floor(tenths / 10);
    var frac = tenths % 10;
    if (frac === 0) return whole + "%";
    return whole + "," + frac + "%";
  }
  function coinPercent(bps) {
    var points = Number(bps);
    if (!isFinite(points) || points <= 0) return "";
    var whole = Math.floor(points / 100);
    var frac = points % 100;
    if (frac === 0) return whole + " %";
    if (frac % 10 === 0) return whole + "," + (frac / 10) + " %";
    return whole + "," + (frac < 10 ? "0" : "") + frac + " %";
  }

  function inviteCents(buyerCents) {
    var buyer = Math.floor(Number(buyerCents));
    if (!isFinite(buyer) || buyer <= 0) return 0;
    return Math.floor(buyer / 10);
  }

  function invitePriceBps(buyerCents, buyerBps) {
    var buyer = Math.floor(Number(buyerCents));
    var points = Math.floor(Number(buyerBps));
    var invite = inviteCents(buyer);
    if (invite <= 0 || buyer <= 0 || !isFinite(points) || points <= 0) return 0;
    return Math.floor((invite * points) / buyer);
  }

  function priceFace(bps) {
    var points = Math.floor(Number(bps));
    if (!isFinite(points) || points <= 0) return "";
    if (points >= 100) return coinFace(points);
    return coinPercent(points).replace(" %", "%");
  }

  function coinSummary(cents, bps) {
    var money = coinAmount(cents).replace("€", " €");
    var percent = coinPercent(bps);
    if (percent && money) return percent + " " + t("coinOfPrice") + ": " + money + ".";
    if (money) return money + ".";
    if (percent) return percent + " " + t("coinOfPrice") + ".";
    return "";
  }

  function fillCoinBody(node, detail) {
    node.replaceChildren();
    var text = detail || "";
    var match = text.match(/(\d[\d.]*(?:,\d+)?\s€)/);
    if (!match) {
      node.textContent = text;
      return;
    }
    var at = match.index;
    node.appendChild(document.createTextNode(text.slice(0, at)));
    var strong = document.createElement("strong");
    strong.textContent = match[1];
    node.appendChild(strong);
    if (at + match[1].length < text.length) node.appendChild(document.createTextNode(text.slice(at + match[1].length)));
  }

  function coinFine(basis) {
    return basis === "net" ? t("coinEstimate") + ". " + t("coinNet") + "." : t("coinEstimate") + ".";
  }

  var coinCopy = {
    cashback: { title: "coinTitleCashback", description: "coinCashback" },
    referral: { title: "coinTitleReferral", description: "coinReferral" },
    invite: { title: "coinTitleInvite", description: "coinInvite" }
  };

  function shareCoin(coin) {
    var badge = document.createElement("span");
    badge.className = "share-coin is-" + coin.kind;
    badge.setAttribute("aria-hidden", "true");
    var figure = document.createElement("span");
    figure.className = "share-coin-face";
    figure.textContent = coin.face.replace(/%$/, "");
    figure.style.setProperty("--coin-face-length", figure.textContent.length);
    badge.appendChild(figure);
    return badge;
  }

  function priceBpsFromCents(cents, priceCents) {
    var amount = Math.floor(Number(cents));
    var price = Math.floor(Number(priceCents));
    if (!isFinite(amount) || amount <= 0 || !isFinite(price) || price <= 0) return 0;
    return Math.floor((amount * 10000) / price);
  }

  function shareTags(mode, deal) {
    var kind = offerMode(mode);
    if (kind === "listing" || !deal) return null;
    var coins = [];
    var buyer = Number(deal.estimate_buyer_cents);
    var referral = Number(deal.estimate_referral_cents);
    var buyerBps = Number(deal.estimate_buyer_bps);
    if (!isFinite(buyerBps) || buyerBps <= 0) buyerBps = priceBpsFromCents(buyer, deal.current_price_cents);
    var buyerFace = coinFace(buyerBps);
    if (buyerFace && buyer > 0) {
      coins.push({ kind: "cashback", face: buyerFace, detail: coinSummary(buyer, buyerBps) });
    } else if (kind === "cashback") {
      coins.push({ kind: "cashback", face: "€", detail: "" });
    }
    if ((kind === "referral" || kind === "creator") && referral > 0) {
      coins.push({
        kind: "referral",
        face: coinFace(deal.estimate_referral_bps) || coinAmount(referral),
        detail: coinSummary(referral, deal.estimate_referral_bps)
      });
    }
    var invite = sharePlus(kind, deal) ? inviteCents(buyer) : 0;
    if (invite > 0) {
      var inviteBps = invitePriceBps(buyer, deal.estimate_buyer_bps);
      coins.push({
        kind: "invite",
        face: priceFace(inviteBps) || coinAmount(invite),
        detail: coinSummary(invite, inviteBps)
      });
    }
    if (!coins.length) return null;
    var button = document.createElement("button");
    button.type = "button";
    button.className = "share-tags";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-label", t("shareOverviewOpen") + ": " + coins.map(function (coin) {
      return t(coinCopy[coin.kind].title);
    }).join(", "));
    button.title = t("shareOverviewOpen");
    coins.forEach(function (coin) { button.appendChild(shareCoin(coin)); });
    button.addEventListener("click", function () { openShareOverview(kind, deal, coins, button); });
    return button;
  }

  function ensureModeInfo() {
    var dialog = document.querySelector("[data-mode-info]");
    if (dialog) return dialog;
    dialog = document.createElement("div");
    dialog.className = "auth-dialog";
    dialog.setAttribute("data-mode-info", "");
    dialog.hidden = true;
    var sheet = document.createElement("div");
    sheet.className = "auth-sheet mode-info";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.setAttribute("aria-labelledby", "deal-mode-info-title");
    var close = document.createElement("button");
    close.type = "button";
    close.className = "auth-close";
    close.setAttribute("data-mode-info-close", "");
    close.setAttribute("aria-label", lang === "en" ? "Close" : "Schließen");
    close.textContent = "×";
    var pill = document.createElement("p");
    pill.className = "offer-pill";
    pill.setAttribute("data-mode-info-pill", "");
    var title = document.createElement("h2");
    title.id = "deal-mode-info-title";
    title.setAttribute("data-mode-info-title", "");
    var body = document.createElement("p");
    body.setAttribute("data-mode-info-body", "");
    var shares = document.createElement("ul");
    shares.className = "mode-shares";
    shares.setAttribute("data-mode-info-shares", "");
    var note = document.createElement("p");
    note.className = "fine";
    note.setAttribute("data-mode-info-note", "");
    var example = document.createElement("a");
    example.className = "mode-example";
    example.setAttribute("data-mode-info-example", "");
    sheet.appendChild(close);
    sheet.appendChild(pill);
    sheet.appendChild(title);
    sheet.appendChild(body);
    sheet.appendChild(shares);
    sheet.appendChild(note);
    sheet.appendChild(example);
    dialog.appendChild(sheet);
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog || event.target.closest("[data-mode-info-close]")) closeModeInfo();
    });
    document.addEventListener("keydown", function (event) {
      if (dialog.hidden) return;
      if (event.key === "Escape") closeModeInfo();
      if (event.key === "Tab" && example.hidden) {
        event.preventDefault();
        close.focus();
      }
    });
    document.body.appendChild(dialog);
    return dialog;
  }

  var modeInfoTrigger = null;

  function closeModeInfo() {
    var dialog = document.querySelector("[data-mode-info]");
    if (dialog) dialog.hidden = true;
    if (modeInfoTrigger) modeInfoTrigger.focus();
    modeInfoTrigger = null;
  }

  function openModeInfo(mode, deal, trigger) {
    var dialog = ensureModeInfo();
    modeInfoTrigger = trigger;
    var kind = offerMode(mode);
    var plus = sharePlus(kind, deal);
    var pill = dialog.querySelector("[data-mode-info-pill]");
    fillOfferPill(pill, kind, plus);
    dialog.querySelector("[data-mode-info-title]").textContent = plus ? t("modeSharePlus") : offerLabel(kind);
    var bodyKey = plus ? "infoSharePlus" : kind === "listing" ? "infoListing" : kind === "cashback" ? "infoCashback" : kind === "creator" ? "infoCreator" : "infoReferral";
    var body = dialog.querySelector("[data-mode-info-body]");
    body.textContent = t(bodyKey);
    body.hidden = false;
    var shares = dialog.querySelector("[data-mode-info-shares]");
    shares.replaceChildren();
    if (kind === "listing") {
      var none = document.createElement("li");
      none.textContent = t("infoNone");
      shares.appendChild(none);
    }
    shares.hidden = false;
    var note = dialog.querySelector("[data-mode-info-note]");
    note.classList.remove("is-coin-note");
    var estimate = deal ? estimateLabel(deal.cashback_estimate_label) : "";
    note.hidden = !estimate;
    note.textContent = estimate ? t("estimateShort") + ": " + estimate : "";
    var example = dialog.querySelector("[data-mode-info-example]");
    example.hidden = true;
    dialog.hidden = false;
    var close = dialog.querySelector("[data-mode-info-close]");
    if (close) close.focus();
  }

  function openShareOverview(kind, deal, coins, trigger) {
    var dialog = ensureModeInfo();
    modeInfoTrigger = trigger;
    fillOfferPill(dialog.querySelector("[data-mode-info-pill]"), kind, sharePlus(kind, deal));
    dialog.querySelector("[data-mode-info-title]").textContent = t("shareOverview");
    dialog.querySelector("[data-mode-info-body]").hidden = true;
    var shares = dialog.querySelector("[data-mode-info-shares]");
    shares.replaceChildren();
    coins.forEach(function (coin) {
      var copy = coinCopy[coin.kind];
      var item = document.createElement("li");
      item.className = "mode-share is-" + coin.kind;
      var name = document.createElement("h3");
      name.textContent = t(copy.title);
      item.appendChild(name);
      if (coin.detail) {
        var amount = document.createElement("p");
        amount.className = "mode-share-amount";
        fillCoinBody(amount, coin.detail);
        item.appendChild(amount);
      }
      var rule = document.createElement("p");
      rule.textContent = t(copy.description);
      item.appendChild(rule);
      shares.appendChild(item);
    });
    shares.hidden = false;
    var note = dialog.querySelector("[data-mode-info-note]");
    note.classList.add("is-coin-note");
    var hasEstimate = coins.some(function (coin) { return !!coin.detail; });
    note.textContent = hasEstimate ? coinFine(deal.estimate_basis) : "";
    note.hidden = !hasEstimate;
    var example = dialog.querySelector("[data-mode-info-example]");
    example.hidden = true;
    dialog.hidden = false;
    var close = dialog.querySelector("[data-mode-info-close]");
    if (close) close.focus();
  }

  function offerBenefit(value) {
    var mode = offerMode(value);
    if (mode === "listing") return "";
    if (mode === "cashback") return t("benefitCashback");
    if (mode === "creator") return t("benefitCreator");
    return t("benefitReferral");
  }

  function excerpt(value) {
    var formatted = window.bundealUtils && window.bundealUtils.formatDescription
      ? window.bundealUtils.formatDescription(value)
      : null;
    var text = "";
    if (formatted && formatted.points && formatted.points.length > 1) text = formatted.points.join(" · ");
    else if (formatted) text = formatted.text;
    else text = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
    if (text.length <= 160) return text;
    return text.slice(0, 157).replace(/[\s·.…]+$/g, "").trim() + "…";
  }

  function estimateLabel(value) {
    var text = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
    if (!text || text.length > 80) return "";
    return text;
  }

  function shopCut(deal) {
    var original = Number(deal.original_price_cents);
    var current = Number(deal.current_price_cents);
    if (!Number.isFinite(original) || !Number.isFinite(current)) return null;
    original = Math.trunc(original);
    current = Math.trunc(current);
    if (original <= current || original <= 0) return null;
    return { original: original, percent: Math.floor((original - current) * 100 / original) };
  }

  function publisherText(deal) {
    if (deal.publisher_kind === "team") return t("team");
    if (deal.publisher_kind === "member") return deal.publisher_name || t("member");
    return "";
  }

  function publisherNameNode(deal) {
    var label = publisherText(deal);
    var href = window.bundealUtils && window.bundealUtils.memberProfileHref
      ? window.bundealUtils.memberProfileHref(deal.publisher_username, lang)
      : "";
    if (!href) {
      var strong = document.createElement("strong");
      strong.textContent = label;
      return strong;
    }
    var link = document.createElement("a");
    link.className = "profile-link";
    link.href = href;
    link.textContent = label;
    link.addEventListener("click", function (event) {
      window.bundealUtils.openMemberProfile(event, href);
    });
    return link;
  }

  function merchantHref(slug) {
    var safe = utils.safeSlug ? utils.safeSlug(slug) : "";
    if (!safe) return "";
    var href = "haendler.html?slug=" + encodeURIComponent(safe);
    if (lang === "en") href += "&lang=en";
    return href;
  }

  function safeHttps(url) {
    return typeof url === "string"
      && url.length >= 12
      && url.length <= 1000
      && url.indexOf("https://") === 0
      && !/[\s<>"'\\@#]/.test(url);
  }

  function publisherAvatar(deal) {
    if (deal.publisher_kind === "team") {
      var logo = document.createElement("img");
      logo.className = "publisher-avatar";
      logo.src = "assets/logo-icon.png";
      logo.alt = "";
      return logo;
    }
    if (safeImage(deal.publisher_avatar)) {
      var photo = document.createElement("img");
      photo.className = "publisher-avatar";
      photo.src = deal.publisher_avatar;
      photo.alt = "";
      return photo;
    }
    var letter = document.createElement("span");
    letter.className = "publisher-avatar is-letter";
    letter.textContent = (publisherText(deal) || "?").charAt(0).toUpperCase();
    return letter;
  }

  function merchantLine(deal) {
    var name = deal.merchant_name || (lang === "en" ? "the shop" : "den Händler");
    var href = merchantHref(deal.merchant_slug);
    var line = document.createElement("span");
    line.className = "merchant-line";
    line.appendChild(document.createTextNode(t("availableAt") + " "));
    if (href) {
      var link = document.createElement("a");
      link.className = "merchant-link";
      link.href = href;
      link.textContent = name;
      line.appendChild(link);
    } else {
      var strong = document.createElement("strong");
      strong.textContent = name;
      line.appendChild(strong);
    }
    return line;
  }

  function galleryUrls(deal) {
    var source = deal && Array.isArray(deal.gallery_urls) && deal.gallery_urls.length
      ? deal.gallery_urls
      : (deal && deal.product_image_url ? [deal.product_image_url] : []);
    return source.filter(function (url) { return safeImage(url); });
  }

  function shippingCents(deal) {
    if (!deal || deal.shipping_cents === null || deal.shipping_cents === undefined || deal.shipping_cents === "") return null;
    var cents = Number(deal.shipping_cents);
    if (!Number.isFinite(cents) || cents < 0) return null;
    return Math.floor(cents);
  }

  function shipIcon() {
    var icon = document.createElement("span");
    icon.className = "ship-icon";
    icon.setAttribute("aria-hidden", "true");
    return icon;
  }

  function fillShipping(line, deal) {
    var cents = shippingCents(deal);
    line.className = "deal-shipping" + (cents === 0 ? " is-free" : "");
    line.replaceChildren();
    if (cents === null) return false;
    if (cents === 0) {
      line.appendChild(shipIcon());
      var free = document.createElement("span");
      free.textContent = t("shippingFree");
      line.appendChild(free);
      return true;
    }
    var prefix = document.createElement("span");
    prefix.textContent = t("shippingIncl");
    var price = document.createElement("span");
    price.textContent = formatMoney(cents, deal.currency);
    line.appendChild(prefix);
    line.appendChild(shipIcon());
    line.appendChild(price);
    return true;
  }

  function shippingLine(deal) {
    var line = document.createElement("p");
    fillShipping(line, deal);
    return line;
  }

  function metaDot() {
    var dot = document.createElement("span");
    dot.className = "deal-dot";
    dot.setAttribute("aria-hidden", "true");
    dot.textContent = "·";
    return dot;
  }

  function priceStack(deal) {
    var block = document.createElement("div");
    block.className = "deal-price-row";
    var price = document.createElement("p");
    price.className = "deal-price";
    price.textContent = formatMoney(deal.current_price_cents, deal.currency);
    block.appendChild(price);
    var cut = shopCut(deal);
    if (cut) {
      var was = document.createElement("p");
      was.className = "deal-cut";
      var old = document.createElement("s");
      old.textContent = formatMoney(cut.original, deal.currency);
      var off = document.createElement("span");
      off.className = "deal-off";
      off.textContent = "−" + cut.percent + "%";
      was.appendChild(old);
      was.appendChild(off);
      block.appendChild(was);
    }
    if (shippingCents(deal) !== null) {
      block.appendChild(shippingLine(deal));
      block.appendChild(metaDot());
    }
    var shop = document.createElement("p");
    shop.className = "deal-shop";
    shop.appendChild(merchantLine(deal));
    block.appendChild(shop);
    return block;
  }

  function dealMedia(deal, mode) {
    var media = document.createElement("div");
    media.className = "deal-media is-" + mode;
    if (safeImage(deal.product_image_url)) {
      var image = document.createElement("img");
      image.src = deal.product_image_url;
      image.alt = "";
      media.appendChild(image);
    } else {
      media.classList.add("is-empty");
    }
    return media;
  }

  function recommendationCount(deal) {
    if (deal.recommendation_count !== undefined && deal.recommendation_count !== null) return Number(deal.recommendation_count);
    return Math.max(0, Number(deal.temperature_score) || 0);
  }

  function copyLink(url) {
    function legacy() {
      var field = document.createElement("textarea");
      field.value = url;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.left = "-999px";
      document.body.appendChild(field);
      field.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (error) { ok = false; }
      field.remove();
      return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(url).then(function () { return true; }).catch(function () { return legacy(); });
    }
    return Promise.resolve(legacy());
  }

  function storedOfferUrl(slug) {
    var api = client();
    if (!api || !slug) return Promise.resolve("");
    return api.from("public_deals").select("merchant_website_url").eq("slug", slug).maybeSingle().then(function (result) {
      var url = result && !result.error && result.data ? result.data.merchant_website_url : "";
      return safeHttps(url) ? url : "";
    }).catch(function () { return ""; });
  }

  function leaveForOffer(url, popup) {
    if (!safeHttps(url)) {
      if (popup && !popup.closed) popup.close();
      return false;
    }
    if (popup && !popup.closed) {
      popup.location.href = url;
      return true;
    }
    var opened = window.open(url, "_blank", "noopener,noreferrer");
    return !!opened;
  }

  function offerFailed(button) {
    if (button) button.disabled = false;
    setStatus(lang === "en" ? "The merchant link could not be opened." : "Der Händler-Link konnte nicht geöffnet werden.", true);
  }

  function openMerchant(slug, button) {
    var api = client();
    if (!slug || !api) return;
    if (!window.bundealConsent || !window.bundealConsent.allowsAffiliate()) {
      setStatus(window.bundealConsent ? window.bundealConsent.message() : (lang === "en" ? "The shop link needs your consent to affiliate cookies." : "Für den Händler-Link brauchst du die Einwilligung zu Affiliate-Cookies."), true);
      if (window.bundealConsent && window.bundealConsent.continueWith) {
        window.bundealConsent.continueWith(function () { openMerchant(slug, button); });
      } else if (window.bundealConsent) {
        window.bundealConsent.open();
      }
      return;
    }
    var query = new URLSearchParams(window.location.search);
    var referrer = query.get("ref") || "";
    var campaign = query.get("c") || "";
    if (!/^[a-z0-9]{10}$/.test(referrer)) referrer = "";
    if (!/^[a-z0-9]{10}$/.test(campaign)) campaign = "";
    if (button) button.disabled = true;
    var popup = window.open("", "_blank");
    function release() {
      if (button) button.disabled = false;
    }
    function guestUrl() {
      return api.rpc("guest_affiliate_url", { p_deal_slug: slug }).then(function (result) {
        var url = result && !result.error && typeof result.data === "string" ? result.data : "";
        return safeHttps(url) ? url : "";
      }).catch(function () { return ""; });
    }
    function finish(url) {
      if (safeHttps(url) && leaveForOffer(url, popup)) {
        release();
        return;
      }
      storedOfferUrl(slug).then(function (fallback) {
        if (!leaveForOffer(fallback, popup)) offerFailed(button);
        else release();
      });
    }
    api.auth.getSession().then(function (result) {
      if (!result.data || !result.data.session) return guestUrl();
      return api.rpc("begin_affiliate_click", {
        p_deal_slug: slug,
        p_referrer_code: referrer || null,
        p_campaign_code: campaign || null
      }).then(function (click) {
        var tracked = click && !click.error && click.data && click.data.outbound_url;
        if (safeHttps(tracked)) return tracked;
        return guestUrl();
      });
    }).then(finish).catch(function () {
      guestUrl().then(finish);
    });
  }

  function dealPageUrl(href) {
    try { return new URL(href, window.location.href).href; }
    catch (error) { return href; }
  }

  function dealShareUrl(href) {
    var slug = "";
    try { slug = new URL(href, window.location.href).searchParams.get("slug") || ""; }
    catch (error) { return dealPageUrl(href); }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return dealPageUrl(href);
    return "https://bundeal.de/angebot/" + slug + "/";
  }
  window.bundealDealShareUrl = dealShareUrl;

  function shareDeal(href, button) {
    var url = dealShareUrl(href);
    var card = button && button.closest(".deal-card");
    var heading = card ? card.querySelector("h3") : document.querySelector("[data-deal-title]");
    var title = heading && heading.textContent ? heading.textContent.trim() : document.title;
    if (window.matchMedia("(max-width: 860px)").matches && navigator.share) {
      navigator.share({ title: title, url: url }).catch(function () {});
      return;
    }
    copyLink(url).then(function (ok) {
      if (ok && button && window.bundealHint) window.bundealHint(button, t("shared"));
      else if (!ok && navigator.share) navigator.share({ url: url }).catch(function () {});
    });
  }

  function postedLabel(iso) {
    if (!iso) return "";
    var then = new Date(iso).getTime();
    if (!Number.isFinite(then)) return "";
    var minutes = Math.max(0, Math.round((Date.now() - then) / 60000));
    if (minutes < 60) return t("postedMin").replace("{n}", String(Math.max(1, minutes)));
    var hours = Math.round(minutes / 60);
    if (hours < 24) return t("postedHour").replace("{n}", String(Math.max(1, hours)));
    var days = Math.round(hours / 24);
    if (days === 1) return t("postedDayOne");
    if (days < 14) return t("postedDay").replace("{n}", String(days));
    return t("postedOn") + " " + new Date(iso).toLocaleDateString(lang === "en" ? "en-GB" : "de-DE");
  }

  var iconMarkup = {
    comment: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 17.5 4 20V6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8A2.5 2.5 0 0 1 17.5 17H6Z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    share: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 15V4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M8.5 7.5 12 4l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 11H6.5A1.5 1.5 0 0 0 5 12.5v6A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 17.5 11H16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    save: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-3.5L6 20V5.5a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'
  };

  function renderList(rows, kind) {
    var target = document.querySelector("[data-deal-list]");
    if (!target) return;
    target.replaceChildren();
    target.removeAttribute("aria-busy");
    if (!rows.length) {
      var empty = document.createElement("article");
      empty.className = "empty-market";
      var title = document.createElement("h2");
      var body = document.createElement("p");
      if (kind === "filter") {
        title.textContent = t("noHitsTitle");
        body.textContent = t("noHitsBody");
      } else if (kind === "offline") {
        title.textContent = t("emptyTitle");
        body.textContent = t("missing");
      } else if (kind === "error") {
        title.textContent = t("loadFailed");
        body.textContent = t("empty");
      } else if (kind === "merchant") {
        title.textContent = t("merchantEmptyTitle");
        body.textContent = t("merchantEmptyBody");
      } else if (kind === "member") {
        title.textContent = t("memberEmptyTitle");
        body.textContent = t("memberEmptyBody");
      } else {
        title.textContent = t("emptyTitle");
        body.textContent = t("emptyBody");
      }
      empty.appendChild(title);
      empty.appendChild(body);
      target.appendChild(empty);
      return;
    }
    rows.forEach(function (deal) {
      var mode = offerMode(deal.offer_mode);
      var article = document.createElement("article");
      article.className = "deal-card is-" + mode + (sharePlus(mode, deal) ? " is-plus" : "");
      var href = "deal.html?slug=" + encodeURIComponent(deal.slug);
      if (lang === "en") href += "&lang=en";
      var mediaLink = document.createElement("a");
      mediaLink.className = "deal-media-link";
      mediaLink.href = href;
      mediaLink.setAttribute("aria-hidden", "true");
      mediaLink.tabIndex = -1;
      var media = dealMedia(deal, mode);
      mediaLink.appendChild(media);
      var body = document.createElement("div");
      body.className = "deal-main";
      body.addEventListener("click", function (event) {
        if (event.target.closest("a, button")) return;
        window.location.href = href;
      });
      var top = document.createElement("div");
      top.className = "deal-top";
      var reco = document.createElement("button");
      reco.type = "button";
      reco.className = "reco-count";
      var recoIcon = document.createElement("span");
      recoIcon.className = "reco-icon";
      recoIcon.setAttribute("aria-hidden", "true");
      var recoValue = document.createElement("span");
      recoValue.textContent = String(recommendationCount(deal));
      reco.appendChild(recoIcon);
      reco.appendChild(recoValue);
      reco.setAttribute("aria-pressed", "false");
      function recoLabel(on) {
        reco.setAttribute("aria-label", (on ? t("likedReco") : t("likeReco")) + " " + recoValue.textContent);
      }
      recoLabel(false);
      reco.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        var api = client();
        if (!api) return;
        var on = reco.getAttribute("aria-pressed") === "true";
        api.rpc("cast_deal_vote", { p_slug: deal.slug, p_direction: on ? 0 : 1 }).then(function (result) {
          if (result.error) {
            var message = result.error.message || "";
            if (window.bundealHint) window.bundealHint(reco, message.indexOf("sign in required") !== -1 ? t("likeNeed") : t("saveFailed"));
            return;
          }
          var count = Number(recoValue.textContent) || 0;
          count = on ? Math.max(0, count - 1) : count + 1;
          recoValue.textContent = String(count);
          reco.classList.toggle("is-on", !on);
          reco.setAttribute("aria-pressed", on ? "false" : "true");
          recoLabel(!on);
        });
      });
      var posted = postedLabel(deal.published_at);
      if (posted) {
        var when = document.createElement("p");
        when.className = "deal-when";
        when.textContent = posted;
        top.appendChild(when);
      }
      var merchant = document.createElement("p");
      merchant.className = "deal-merchant";
      merchant.textContent = deal.category_name || "";
      var title = document.createElement("h3");
      var titleLink = document.createElement("a");
      titleLink.href = href;
      titleLink.textContent = deal.title;
      title.appendChild(titleLink);
      var summary = document.createElement("p");
      summary.className = "deal-excerpt";
      summary.textContent = excerpt(deal.description);
      var shownEstimate = estimateLabel(deal.cashback_estimate_label);
      var benefit = offerBenefit(mode);
      if (posted) body.appendChild(top);
      body.appendChild(merchant);
      body.appendChild(title);
      if (summary.textContent) body.appendChild(summary);
      body.appendChild(priceStack(deal));
      if (benefit) {
        var saving = document.createElement("p");
        saving.className = "deal-benefit";
        saving.textContent = shownEstimate ? benefit + " · " + t("estimateShort") + ": " + shownEstimate : benefit;
        body.appendChild(saving);
      }
      var tools = document.createElement("div");
      tools.className = "deal-tools";
      var comments = document.createElement("a");
      comments.className = "icon-button";
      comments.href = href + "#kommentare";
      comments.innerHTML = iconMarkup.comment + "<span>" + (deal.comment_count || 0) + "</span>";
      comments.setAttribute("aria-label", t("comments") + " " + (deal.comment_count || 0));
      var share = document.createElement("button");
      share.type = "button";
      share.className = "icon-button";
      share.innerHTML = iconMarkup.share + '<span class="tool-label">' + t("share") + "</span>";
      share.setAttribute("aria-label", t("share"));
      share.addEventListener("click", function () { shareDeal(href, share); });
      var like = document.createElement("button");
      like.type = "button";
      like.className = "icon-button";
      like.innerHTML = iconMarkup.save + '<span class="tool-label">' + t("like") + "</span>";
      like.setAttribute("aria-label", t("like"));
      like.setAttribute("aria-pressed", "false");
      like.addEventListener("click", function () {
        var api = client();
        if (!api) return;
        var next = like.getAttribute("aria-pressed") !== "true";
        api.rpc("set_deal_favorite", { p_slug: deal.slug, p_saved: next }).then(function (result) {
          if (result.error) {
            if (window.bundealHint) window.bundealHint(like, result.error.message === "sign in required" ? t("likeSignIn") : t("saveFailed"));
            return;
          }
          like.classList.toggle("is-on", next);
          like.setAttribute("aria-pressed", next ? "true" : "false");
          like.setAttribute("aria-label", next ? t("liked") : t("like"));
          if (window.bundealHint) window.bundealHint(like, next ? t("liked") : t("unsaved"));
        });
      });
      var open = document.createElement("button");
      open.type = "button";
      paintDealAction(open, mode, deal);
      open.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        openMerchant(deal.slug, open);
      });
      var buy = document.createElement("div");
      buy.className = "deal-buy";
      var percents = shareTags(mode, deal);
      if (percents) {
        article.classList.add("has-share-tags");
        buy.appendChild(percents);
      }
      buy.appendChild(open);
      tools.appendChild(comments);
      tools.appendChild(like);
      tools.appendChild(share);
      tools.appendChild(buy);
      var frame = document.createElement("div");
      frame.className = "deal-frame";
      frame.appendChild(mediaLink);
      var visual = document.createElement("div");
      visual.className = "deal-visual";
      visual.appendChild(frame);
      article.appendChild(visual);
      article.appendChild(reco);
      article.appendChild(body);
      article.appendChild(tools);
      target.appendChild(article);
      var api = client();
      if (api) {
        api.rpc("deal_community", { p_slug: deal.slug }).then(function (result) {
          if (!result.data) return;
          if (result.data.favorite) {
            like.classList.add("is-on");
            like.setAttribute("aria-pressed", "true");
            like.setAttribute("aria-label", t("liked"));
          }
          if (Number(result.data.my_vote) === 1) {
            reco.classList.add("is-on");
            reco.setAttribute("aria-pressed", "true");
            recoLabel(true);
          }
        });
      }
    });
  }

  var catalog = [];
  var filters = { q: "", category: "", mode: "", merchant: "", member: "" };

  function renderLoading() {
    var target = document.querySelector("[data-deal-list]");
    if (!target) return;
    target.replaceChildren();
    target.setAttribute("aria-busy", "true");
    [0, 1].forEach(function () {
      var card = document.createElement("article");
      card.className = "deal-card is-loading";
      var media = document.createElement("div");
      media.className = "deal-media";
      var body = document.createElement("div");
      body.className = "deal-body";
      var line = document.createElement("p");
      line.className = "skeleton";
      var short = document.createElement("p");
      short.className = "skeleton short";
      body.appendChild(line);
      body.appendChild(short);
      card.appendChild(media);
      card.appendChild(body);
      target.appendChild(card);
    });
  }

  function filteredRows() {
    var query = filters.q.trim().toLowerCase();
    return catalog.filter(function (deal) {
      if (page === "merchant" && !filters.merchant) return false;
      if (page === "profile" && (!filters.member || deal.publisher_username !== filters.member)) return false;
      if (filters.category && deal.category_slug !== filters.category) return false;
      if (filters.mode === "shareplus") {
        if (!sharePlus(deal.offer_mode, deal)) return false;
      } else if (filters.mode === "referral") {
        if (offerMode(deal.offer_mode) !== "referral" || sharePlus(deal.offer_mode, deal)) return false;
      } else if (filters.mode && offerMode(deal.offer_mode) !== filters.mode) return false;
      if (filters.merchant && deal.merchant_slug !== filters.merchant) return false;
      if (!query) return true;
      var descriptionText = window.bundealUtils && window.bundealUtils.formatDescription
        ? window.bundealUtils.formatDescription(deal.description).text
        : (deal.description || "");
      var haystack = [deal.title, descriptionText, deal.merchant_name, deal.category_name].join(" ").toLowerCase();
      return haystack.indexOf(query) !== -1;
    });
  }

  function fillSelect(select, rows, placeholder) {
    if (!select) return;
    var current = select.value;
    select.replaceChildren();
    var all = document.createElement("option");
    all.value = "";
    all.textContent = placeholder;
    select.appendChild(all);
    rows.forEach(function (row) {
      var option = document.createElement("option");
      option.value = row.value;
      option.textContent = row.label;
      select.appendChild(option);
    });
    if (Array.prototype.some.call(select.options, function (option) { return option.value === current; })) {
      select.value = current;
    }
  }

  var categoryGroups = {
    de: [
      { title: "Tech & Gaming", items: [["elektronik-technik", "Elektronik & Technik"], ["gaming-spiele", "Gaming & Spiele"], ["software-streaming", "Software & Streaming"], ["medien-unterhaltung", "Medien & Unterhaltung"]] },
      { title: "Lifestyle & Home", items: [["fashion-accessoires", "Fashion & Accessoires"], ["wohnen-haus-garten", "Wohnen, Haus & Garten"], ["drogerie-beauty", "Drogerie & Beauty"], ["essen-trinken", "Essen & Trinken"], ["baumarkt-werkzeug", "Baumarkt & Werkzeug"]] },
      { title: "Familie & Freizeit", items: [["baby-kind", "Baby & Kind"], ["spielzeug-hobby", "Spielzeug & Hobby"], ["sport-outdoor", "Sport & Outdoor"], ["reisen-urlaub", "Reisen & Urlaub"], ["tierbedarf", "Tierbedarf"]] },
      { title: "Auto, Finanzen & Specials", items: [["auto-motorrad", "Auto & Motorrad"], ["handy-internet", "Handy & Internet"], ["finanzen-versicherungen", "Finanzen & Versicherungen"], ["vertraege-dienstleistungen", "Verträge & Dienstleistungen"], ["tickets-events", "Tickets & Events"], ["allgemein", "Allgemein"]] }
    ],
    en: [
      { title: "Tech & Gaming", items: [["elektronik-technik", "Electronics & tech"], ["gaming-spiele", "Gaming & games"], ["software-streaming", "Software & streaming"], ["medien-unterhaltung", "Media & entertainment"]] },
      { title: "Lifestyle & Home", items: [["fashion-accessoires", "Fashion & accessories"], ["wohnen-haus-garten", "Home & garden"], ["drogerie-beauty", "Drugstore & beauty"], ["essen-trinken", "Food & drink"], ["baumarkt-werkzeug", "DIY & tools"]] },
      { title: "Family & leisure", items: [["baby-kind", "Baby & kids"], ["spielzeug-hobby", "Toys & hobby"], ["sport-outdoor", "Sport & outdoor"], ["reisen-urlaub", "Travel"], ["tierbedarf", "Pets"]] },
      { title: "Auto, finance & specials", items: [["auto-motorrad", "Car & motorcycle"], ["handy-internet", "Mobile & internet"], ["finanzen-versicherungen", "Finance & insurance"], ["vertraege-dienstleistungen", "Contracts & services"], ["tickets-events", "Tickets & events"], ["allgemein", "General"]] }
    ]
  };

  function categoryLabel(slug) {
    var found = "";
    (categoryGroups[lang] || categoryGroups.de).forEach(function (group) {
      group.items.forEach(function (item) {
        if (item[0] === slug) found = item[1];
      });
    });
    if (found) return found;
    var match = catalog.filter(function (deal) { return deal.category_slug === slug; })[0];
    return (match && match.category_name) || slug;
  }

  function closeCategoryPanel() {
    var panel = document.querySelector("[data-category-panel]");
    var opener = document.querySelector("[data-category-open]");
    if (panel) panel.hidden = true;
    if (opener) opener.setAttribute("aria-expanded", "false");
  }

  function goToList(kind, value) {
    var target = lang === "en" ? "index-en.html" : "index.html";
    var url = new URL(target, window.location.href);
    if (value) url.searchParams.set(kind, value);
    window.location.assign(url.href);
  }

  function chooseCategory(slug) {
    if (page === "deal") {
      goToList("category", slug);
      return;
    }
    filters.category = slug;
    closeCategoryPanel();
    showFiltered();
  }

  function renderCategoryPanel() {
    var panel = document.querySelector("[data-category-panel]");
    var label = document.querySelector("[data-category-label]");
    if (label) label.textContent = filters.category ? categoryLabel(filters.category) : t("filterCategory");
    if (!panel) return;
    var open = !panel.hidden;
    panel.replaceChildren();
    var all = document.createElement("button");
    all.type = "button";
    all.className = "category-all";
    all.textContent = t("allCategories");
    all.addEventListener("click", function () { chooseCategory(""); });
    panel.appendChild(all);
    var grid = document.createElement("div");
    grid.className = "category-columns";
    (categoryGroups[lang] || categoryGroups.de).forEach(function (group) {
      var column = document.createElement("section");
      var heading = document.createElement("h3");
      heading.textContent = group.title;
      column.appendChild(heading);
      group.items.forEach(function (item) {
        var button = document.createElement("button");
        button.type = "button";
        button.textContent = item[1];
        if (filters.category === item[0]) button.className = "is-on";
        button.addEventListener("click", function () { chooseCategory(item[0]); });
        column.appendChild(button);
      });
      grid.appendChild(column);
    });
    panel.appendChild(grid);
    panel.hidden = !open;
  }

  function closeModePanel() {
    var panel = document.querySelector("[data-mode-panel]");
    var opener = document.querySelector("[data-mode-open]");
    if (panel) panel.hidden = true;
    if (opener) opener.setAttribute("aria-expanded", "false");
  }

  function renderModePanel() {
    var panel = document.querySelector("[data-mode-panel]");
    var label = document.querySelector("[data-mode-label]");
    var icon = document.querySelector("[data-mode-icon]");
    if (label) {
      label.replaceChildren();
      if (filters.mode === "shareplus") {
        label.appendChild(document.createTextNode("ShareDeal"));
        var plus = document.createElement("span");
        plus.className = "offer-plus";
        plus.textContent = "+";
        label.appendChild(plus);
      } else {
        label.textContent = filters.mode ? offerLabel(filters.mode) : t("filterMode");
      }
    }
    if (icon) icon.className = "offer-icon " + (filters.mode ? "is-" + (filters.mode === "shareplus" ? "referral" : filters.mode) : "is-plain");
    if (!panel) return;
    var open = !panel.hidden;
    panel.replaceChildren();
    [["", t("allModes")], ["listing", t("modeListing")], ["cashback", t("modeCashback")], ["referral", t("modeReferral")], ["shareplus", "ShareDeal"], ["creator", t("modeCreator")]].forEach(function (item) {
      var button = document.createElement("button");
      button.type = "button";
      if (item[0]) {
        button.classList.add("is-" + item[0]);
        button.appendChild(offerIcon(item[0] === "shareplus" ? "referral" : item[0]));
      }
      button.appendChild(document.createTextNode(item[1]));
      if (item[0] === "shareplus") {
        var mark = document.createElement("span");
        mark.className = "offer-plus";
        mark.textContent = "+";
        button.appendChild(mark);
      }
      if (filters.mode === item[0]) button.classList.add("is-on");
      button.addEventListener("click", function () {
        if (page === "deal") {
          closeModePanel();
          goToList("mode", item[0]);
          return;
        }
        filters.mode = item[0];
        closeModePanel();
        showFiltered();
      });
      panel.appendChild(button);
    });
    panel.hidden = !open;
  }

  function merchantName(slug) {
    var match = catalog.filter(function (deal) { return deal.merchant_slug === slug; })[0];
    return (match && match.merchant_name) || slug;
  }

  function chooseMerchant(slug) {
    filters.merchant = slug || "";
    var url = new URL(window.location.href);
    if (filters.merchant) url.searchParams.set("merchant", filters.merchant);
    else url.searchParams.delete("merchant");
    history.replaceState(null, "", url);
    showFiltered();
  }

  function renderMerchantChip() {
    if (page === "merchant") {
      var locked = document.querySelector("[data-merchant-chip]");
      if (locked) locked.remove();
      return;
    }
    var row = document.querySelector("[data-deal-filters]");
    if (!row) return;
    var chip = row.querySelector("[data-merchant-chip]");
    if (!filters.merchant) {
      if (chip) chip.remove();
      return;
    }
    if (!chip) {
      chip = document.createElement("button");
      chip.type = "button";
      chip.className = "shelf-chip is-merchant";
      chip.setAttribute("data-merchant-chip", "");
      chip.addEventListener("click", function () { chooseMerchant(""); });
      row.appendChild(chip);
    }
    var name = merchantName(filters.merchant);
    chip.textContent = name + " ×";
    chip.setAttribute("aria-label", t("clearMerchant") + ": " + name);
  }

  function renderFilters() {
    renderCategoryPanel();
    renderModePanel();
    renderMerchantChip();
  }

  function paintMerchantTitle() {
    if (page !== "merchant") return;
    var heading = document.querySelector("[data-merchant-title]");
    var rows = catalog.filter(function (deal) { return deal.merchant_slug === filters.merchant; });
    var match = rows[0];
    var name = match && match.merchant_name;
    var title = name || t("merchantTitle");
    if (heading) heading.textContent = title;
    document.title = title + " – BunDeal";
    var count = document.querySelector("[data-merchant-count]");
    if (count) count.textContent = rows.length + (lang === "en" ? (rows.length === 1 ? " offer" : " offers") : (rows.length === 1 ? " Angebot" : " Angebote"));
    var logo = document.querySelector("[data-merchant-logo]");
    var mark = document.querySelector("[data-merchant-mark]");
    var src = match && safeImage(match.merchant_logo_url) ? match.merchant_logo_url : "";
    if (logo) {
      logo.hidden = !src;
      if (src) {
        logo.src = src;
        logo.alt = title;
      }
    }
    if (mark) {
      mark.hidden = !!src;
      mark.textContent = (name || title || "?").charAt(0).toUpperCase();
    }
  }

  function showFiltered() {
    renderFilters();
    paintMerchantTitle();
    if (window.bundealBreadcrumb && window.bundealBreadcrumb.setCatalog) {
      window.bundealBreadcrumb.setCatalog(
        filters.category ? categoryLabel(filters.category) : "",
        filters.category
      );
    }
    var rows = filteredRows();
    var extra = !!(filters.q.trim() || filters.category || filters.mode);
    var kind = rows.length ? "" : (extra ? "filter" : (page === "merchant" ? "merchant" : (page === "profile" ? "member" : "catalog")));
    renderList(rows, kind);
  }

  function bindFilters() {
    if (page === "merchant") filters.merchant = utils.safeSlug ? utils.safeSlug(params.get("slug")) : "";
    else if (page === "profile") {
      var memberName = (params.get("name") || "").trim().toLowerCase();
      filters.member = /^[a-z0-9_]{3,30}$/.test(memberName) ? memberName : "";
    } else filters.merchant = utils.safeSlug ? utils.safeSlug(params.get("merchant")) : "";
    var search = document.querySelector("[data-deal-search]");
    var opener = document.querySelector("[data-category-open]");
    var modeOpener = document.querySelector("[data-mode-open]");
    if (search) {
      if (params.get("q")) search.value = params.get("q");
      filters.q = search.value;
      filters.category = utils.safeSlug ? utils.safeSlug(params.get("category")) : "";
      var mode = utils.safeSlug ? utils.safeSlug(params.get("mode")) : "";
      filters.mode = mode === "listing" || mode === "cashback" || mode === "referral" || mode === "shareplus" || mode === "creator" ? mode : "";
      if (search.form) search.form.addEventListener("submit", function (event) { event.preventDefault(); });
      search.addEventListener("input", function () {
        filters.q = search.value;
        showFiltered();
      });
    }
    if (opener && !opener.getAttribute("data-bound")) {
      opener.setAttribute("data-bound", "1");
      opener.addEventListener("click", function (event) {
        event.stopPropagation();
        closeModePanel();
        var panel = document.querySelector("[data-category-panel]");
        if (!panel) return;
        panel.hidden = !panel.hidden;
        opener.setAttribute("aria-expanded", panel.hidden ? "false" : "true");
      });
      document.addEventListener("click", function (event) {
        var menu = document.querySelector(".category-menu");
        if (menu && !menu.contains(event.target)) closeCategoryPanel();
        var modeMenu = document.querySelector(".mode-menu");
        if (modeMenu && !modeMenu.contains(event.target)) closeModePanel();
      });
      document.addEventListener("keydown", function (event) {
        if (event.key !== "Escape") return;
        closeCategoryPanel();
        closeModePanel();
      });
    }
    if (modeOpener && !modeOpener.getAttribute("data-bound")) {
      modeOpener.setAttribute("data-bound", "1");
      modeOpener.addEventListener("click", function (event) {
        event.stopPropagation();
        closeCategoryPanel();
        var panel = document.querySelector("[data-mode-panel]");
        if (!panel) return;
        panel.hidden = !panel.hidden;
        modeOpener.setAttribute("aria-expanded", panel.hidden ? "false" : "true");
      });
    }
    renderCategoryPanel();
    renderModePanel();
  }

  function loadList() {
    if (!client()) {
      setStatus(t("missing"), false);
      renderList([], "offline");
      return;
    }
    setStatus(t("loading"), false);
    renderLoading();
    var columns = "slug,title,description,merchant_name,category_name,current_price_cents,currency,product_image_url,cashback_estimate_label";
    var extra = ",offer_mode,general_referral_allowed,original_price_cents,category_slug,merchant_slug,temperature_score,comment_count,recommendation_count,published_at,publisher_kind,publisher_name,publisher_username,publisher_avatar,estimate_buyer_cents,estimate_referral_cents,estimate_buyer_bps,estimate_referral_bps,estimate_basis,shipping_cents";
    var visual = ",merchant_logo_url,gallery_urls";
    client().from("public_deals").select(columns + extra + visual).order("published_at", { ascending: false }).then(function (result) {
      if (result.error) return client().from("public_deals").select(columns + extra).order("published_at", { ascending: false });
      return result;
    }).then(function (result) {
      if (result.error) {
        return client().from("public_deals").select(columns + ",offer_mode").order("published_at", { ascending: false });
      }
      return result;
    }).then(function (result) {
      if (!result || result.error) {
        setStatus(t("loadFailed"), true);
        renderList([], "error");
        return;
      }
      setStatus("", false);
      catalog = result.data || [];
      showFiltered();
    }).catch(function () {
      setStatus(t("loadFailed"), true);
      renderList([], "error");
    });
  }

  function renderDetail(deal) {
    document.querySelector("[data-deal-title]").textContent = deal.title;
    if (window.bundealBreadcrumb && window.bundealBreadcrumb.setDeal) {
      window.bundealBreadcrumb.setDeal(deal.title, deal.category_name, deal.category_slug);
    }
    var eyebrow = document.querySelector("[data-deal-merchant]");
    if (eyebrow) eyebrow.hidden = true;
    var description = document.querySelector("[data-deal-description]");
    var formatted = window.bundealUtils && window.bundealUtils.formatDescription
      ? window.bundealUtils.formatDescription(deal.description)
      : { html: "", text: deal.description || "" };
    description.replaceChildren();
    if (formatted.html) description.innerHTML = formatted.html;
    else description.textContent = formatted.text;
    document.querySelector("[data-deal-price]").textContent = formatMoney(deal.current_price_cents, deal.currency);
    var shipping = document.querySelector("[data-deal-shipping]");
    var shippingDot = document.querySelector("[data-deal-dot]");
    var showShipping = shipping ? fillShipping(shipping, deal) : false;
    if (shipping) shipping.hidden = !showShipping;
    if (shippingDot) shippingDot.hidden = !showShipping;
    var pay = document.querySelector("[data-deal-pay]");
    if (pay) pay.replaceChildren(merchantLine(deal));
    var who = document.querySelector("[data-deal-publisher]");
    var publisher = publisherText(deal);
    if (who) {
      who.hidden = !publisher;
      who.className = "deal-byline";
      who.replaceChildren();
      if (publisher) {
        who.appendChild(publisherAvatar(deal));
        var text = document.createElement("span");
        text.appendChild(document.createTextNode(t("publishedBy") + " "));
        text.appendChild(publisherNameNode(deal));
        who.appendChild(text);
      }
    }
    var was = document.querySelector("[data-deal-was]");
    var cut = shopCut(deal);
    if (was) {
      was.hidden = !cut;
      was.className = "deal-cut";
      was.replaceChildren();
      if (cut) {
        var old = document.createElement("s");
        old.textContent = formatMoney(cut.original, deal.currency);
        var off = document.createElement("span");
        off.className = "deal-off";
        off.textContent = "−" + cut.percent + "%";
        was.appendChild(old);
        was.appendChild(off);
      }
    }
    var badge = document.querySelector("[data-deal-mode]");
    if (badge) badge.hidden = true;
    document.querySelectorAll("[data-share-tags]").forEach(function (node) { node.remove(); });
    var percents = shareTags(deal.offer_mode, deal);
    var dealButton = document.querySelector("[data-merchant-click]");
    paintDealAction(dealButton, deal.offer_mode, deal);
    if (percents && dealButton) {
      percents.setAttribute("data-share-tags", "");
      dealButton.before(percents);
    }
    var dockButton = document.querySelector(".deal-scroll-dock .zum-deal");
    copyDealAction(dealButton, dockButton);
    var benefitLine = document.querySelector("[data-deal-benefit]");
    var benefitText = offerBenefit(deal.offer_mode);
    var shownEstimate = estimateLabel(deal.cashback_estimate_label);
    if (benefitLine) {
      benefitLine.hidden = !benefitText;
      benefitLine.textContent = benefitText
        ? (shownEstimate ? benefitText + " · " + t("estimateShort") + ": " + shownEstimate : benefitText)
        : "";
    }
    var estimate = document.querySelector("[data-deal-estimate]");
    if (offerMode(deal.offer_mode) === "listing") {
      estimate.hidden = true;
    } else {
      estimate.hidden = false;
      estimate.textContent = sharePlus(deal.offer_mode, deal) ? t("noteSharePlus") : offerNote(deal.offer_mode);
    }
    var photos = galleryUrls(deal);
    var selected = 0;
    var media = document.querySelector("[data-deal-media]");
    var image = document.querySelector("[data-deal-image]");
    var thumbs = document.querySelector("[data-deal-thumbs]");
    function showPhoto(index) {
      if (!photos.length) return;
      selected = (index + photos.length) % photos.length;
      if (image) {
        image.src = photos[selected];
        image.alt = deal.title;
        image.hidden = false;
      }
      if (thumbs) {
        thumbs.querySelectorAll("button").forEach(function (node, thumbIndex) {
          node.classList.toggle("is-on", thumbIndex === selected);
        });
      }
    }
    if (media) {
      media.className = "product-art deal-media is-" + offerMode(deal.offer_mode);
      media.classList.toggle("is-empty", !photos.length);
      var posted = postedLabel(deal.published_at);
      var when = media.querySelector(".deal-when");
      if (posted) {
        if (!when) {
          when = document.createElement("span");
          when.className = "deal-when";
          when.addEventListener("click", function (event) {
            event.preventDefault();
            event.stopPropagation();
          });
          media.appendChild(when);
        }
        when.textContent = posted;
      } else if (when) {
        when.remove();
      }
      media.onclick = function () {
        if (media.dataset.swiped === "1") return;
        if (photos.length) openGallery(photos, selected, deal.title, showPhoto);
      };
      media._bundealSwipe = function (direction) {
        if (photos.length < 2 || !window.matchMedia("(max-width: 860px)").matches) return;
        showPhoto(selected + direction);
      };
      bindPhotoSwipe(media);
    }
    if (image && photos.length) {
      image.src = photos[selected];
      image.alt = deal.title;
      image.hidden = false;
    } else if (image) {
      image.hidden = true;
    }
    if (thumbs) {
      thumbs.replaceChildren();
      thumbs.hidden = photos.length < 2;
      photos.forEach(function (url, index) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = index === selected ? "is-on" : "";
        var thumb = document.createElement("img");
        thumb.src = url;
        thumb.alt = "";
        button.appendChild(thumb);
        button.addEventListener("click", function () {
          showPhoto(index);
        });
        thumbs.appendChild(button);
      });
    }
    focusComments();
  }

  function focusComments() {
    if ((window.location.hash || "") !== "#kommentare") return;
    var panel = document.getElementById("kommentare");
    if (!panel) return;
    window.setTimeout(function () {
      var top = panel.getBoundingClientRect().top + window.pageYOffset - 16;
      window.scrollTo(0, Math.max(0, top));
    }, 0);
  }

  function bindPhotoSwipe(node) {
    if (!node || node.dataset.swipeBound) return;
    node.dataset.swipeBound = "1";
    var startX = 0;
    var startY = 0;
    var active = false;
    node.addEventListener("touchstart", function (event) {
      if (!window.matchMedia("(max-width: 860px)").matches || event.touches.length !== 1) return;
      active = true;
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
    }, { passive: true });
    node.addEventListener("touchend", function (event) {
      if (!active) return;
      active = false;
      var touch = event.changedTouches[0];
      var dx = touch.clientX - startX;
      var dy = touch.clientY - startY;
      if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy) * 1.15) return;
      node.dataset.swiped = "1";
      if (typeof node._bundealSwipe === "function") node._bundealSwipe(dx < 0 ? 1 : -1);
      window.setTimeout(function () { node.dataset.swiped = ""; }, 400);
    }, { passive: true });
  }

  function openGallery(urls, index, title, onChange) {
    var dialog = document.querySelector("[data-gallery]");
    var picture = document.querySelector("[data-gallery-image]");
    if (!dialog || !picture || !urls.length) return;
    var cursor = index || 0;
    function show() {
      picture.src = urls[cursor];
      picture.alt = title || "";
      if (onChange) onChange(cursor);
    }
    dialog.querySelector("[data-gallery-prev]").onclick = function () {
      cursor = (cursor + urls.length - 1) % urls.length;
      show();
    };
    dialog.querySelector("[data-gallery-next]").onclick = function () {
      cursor = (cursor + 1) % urls.length;
      show();
    };
    show();
    var single = urls.length < 2;
    dialog.querySelector("[data-gallery-prev]").hidden = single;
    dialog.querySelector("[data-gallery-next]").hidden = single;
    if (typeof dialog.showModal === "function" && !dialog.open) dialog.showModal();
  }

  function bindGallery() {
    var dialog = document.querySelector("[data-gallery]");
    if (!dialog || dialog.dataset.bound) return;
    dialog.dataset.bound = "1";
    dialog._bundealSwipe = function (direction) {
      if (!window.matchMedia("(max-width: 860px)").matches) return;
      var control = dialog.querySelector(direction < 0 ? "[data-gallery-prev]" : "[data-gallery-next]");
      if (!control || control.hidden) return;
      dialog.dataset.swiped = "1";
      control.click();
      window.setTimeout(function () { dialog.dataset.swiped = ""; }, 400);
    };
    bindPhotoSwipe(dialog);
    dialog.addEventListener("click", function (event) {
      if (dialog.dataset.swiped === "1") return;
      if (event.target.closest("[data-gallery-image], [data-gallery-prev], [data-gallery-next], .gallery-close")) return;
      dialog.close();
    });
  }

  function loadDetail() {
    var slug = utils.safeSlug ? utils.safeSlug(params.get("slug")) : "";
    if (!slug) {
      setStatus(t("loadFailed"), true);
      return;
    }
    if (!client()) {
      setStatus(t("missing"), true);
      return;
    }
    var detailColumns = "slug,title,description,merchant_name,merchant_slug,category_name,category_slug,current_price_cents,original_price_cents,currency,cashback_estimate_label,product_image_url,offer_mode,general_referral_allowed,publisher_kind,publisher_name,publisher_username,publisher_avatar,estimate_buyer_cents,estimate_referral_cents,estimate_buyer_bps,estimate_referral_bps,estimate_basis,shipping_cents,merchant_logo_url,gallery_urls,published_at";
    client().from("public_deals").select(detailColumns).eq("slug", slug).maybeSingle().then(function (result) {
      if (result.error) {
        return client().from("public_deals").select(detailColumns.replace(",merchant_logo_url,gallery_urls", "")).eq("slug", slug).maybeSingle();
      }
      return result;
    }).then(function (result) {
      if (result && result.error) {
        return client().from("public_deals").select("slug,title,description,merchant_name,category_name,current_price_cents,currency,cashback_estimate_label,product_image_url,published_at").eq("slug", slug).maybeSingle();
      }
      return result;
    }).then(function (result) {
      if (!result || result.error || !result.data) {
        setStatus(t("loadFailed"), true);
        return;
      }
      renderDetail(result.data);
      loadSimilar(result.data);
    });
  }

  function similarCard(deal) {
    var href = "deal.html?slug=" + encodeURIComponent(deal.slug);
    if (lang === "en") href += "&lang=en";
    var link = document.createElement("a");
    link.className = "similar-card";
    link.href = href;
    if (safeImage(deal.product_image_url)) {
      var image = document.createElement("img");
      image.src = deal.product_image_url;
      image.alt = "";
      link.appendChild(image);
    }
    var title = document.createElement("strong");
    title.textContent = deal.title;
    var price = document.createElement("span");
    price.textContent = formatMoney(deal.current_price_cents, deal.currency);
    link.appendChild(title);
    link.appendChild(price);
    return link;
  }

  function loadSimilar(deal) {
    var section = document.querySelector("[data-similar]");
    var list = document.querySelector("[data-similar-list]");
    if (!section || !list || !client()) return;
    var columns = "slug,title,current_price_cents,currency,product_image_url,category_slug";
    function show(rows) {
      var picks = (rows || []).filter(function (row) { return row.slug !== deal.slug; }).slice(0, 4);
      list.replaceChildren();
      if (!picks.length) {
        section.hidden = true;
        return;
      }
      section.hidden = false;
      picks.forEach(function (row) { list.appendChild(similarCard(row)); });
    }
    var first = client().from("public_deals").select(columns).limit(8);
    if (deal.category_slug) first = first.eq("category_slug", deal.category_slug);
    first.then(function (result) {
      var rows = result && result.data || [];
      if (rows.some(function (row) { return row.slug !== deal.slug; })) {
        show(rows);
        return null;
      }
      return client().from("public_deals").select(columns).limit(8);
    }).then(function (result) {
      if (!result) return;
      show(result.data || []);
    }).catch(function () {
      section.hidden = true;
    });
  }

  function loadOwnSubmissions() {
    var list = document.querySelector("[data-own-submissions]");
    if (!list || !client()) return;
    client().auth.getSession().then(function (sessionResult) {
      var session = sessionResult.data.session;
      if (!session) return;
      return client().from("deal_submissions").select("proposed_title,submission_status").eq("submitted_by", session.user.id).eq("submission_status", "pending");
    }).then(function (result) {
      if (!result || result.error) return;
      list.replaceChildren();
      var heading = document.createElement("h2");
      heading.textContent = t("ownPending");
      list.appendChild(heading);
      if (!result.data.length) {
        var empty = document.createElement("p");
        empty.textContent = t("noPending");
        list.appendChild(empty);
        return;
      }
      result.data.forEach(function (row) {
        var item = document.createElement("p");
        item.textContent = row.proposed_title;
        list.appendChild(item);
      });
    });
  }

  function bindSubmit() {
    var form = document.querySelector("[data-suggestion-form]");
    if (!form) return;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!client()) {
        setStatus(t("missing"), true);
        return;
      }
      var title = form.title.value.trim();
      var description = form.description.value.trim();
      var url = form.url.value.trim();
      var priceText = form.price.value.trim();
      var price = priceText ? Number(priceText) : null;
      if (title.length < 3 || description.length < 10 || !/^https:\/\/[^\s<>"'@#]+$/.test(url) || (priceText && (!Number.isInteger(price) || price < 0))) {
        setStatus(t("invalid"), true);
        return;
      }
      client().auth.getSession().then(function (sessionResult) {
        if (!sessionResult.data.session) {
          window.location.assign("login.html?next=submit-deal.html" + (lang === "en" ? "&lang=en" : ""));
          return null;
        }
        return client().from("deal_submissions").insert({
          proposed_title: title,
          proposed_description: description,
          proposed_url: url,
          proposed_price_cents: price,
          currency: "EUR"
        });
      }).then(function (result) {
        if (!result) return;
        if (result.error) {
          var submit = form.querySelector("button[type=submit]");
          if (submit && window.bundealHint) window.bundealHint(submit, t("saveFailed"));
          return;
        }
        form.reset();
        setStatus(t("saved"), false);
        loadOwnSubmissions();
      });
    });
  }

  function bindDealDock() {
    var source = document.querySelector(".actions [data-merchant-click]");
    if (!source) return;
    var title = document.querySelector("[data-deal-title]");
    var dock = document.createElement("div");
    dock.className = "deal-scroll-dock";
    var cluster = document.createElement("div");
    cluster.className = "deal-scroll-cluster";
    var tagSlot = document.createElement("span");
    tagSlot.className = "deal-scroll-tag";
    var label = document.createElement("p");
    label.className = "deal-scroll-title";
    var action = document.createElement("button");
    action.type = "button";
    action.className = "button button-primary zum-deal";
    action.textContent = source.textContent;
    action.addEventListener("click", function () { source.click(); });
    cluster.appendChild(tagSlot);
    cluster.appendChild(label);
    cluster.appendChild(action);
    dock.appendChild(cluster);
    document.body.appendChild(dock);
    function sync() {
      label.textContent = title && title.textContent ? title.textContent.trim() : "";
      copyDealAction(source, action);
      tagSlot.replaceChildren();
    }
    sync();
    var headline = document.querySelector(".deal-headline");
    if (headline) new MutationObserver(sync).observe(headline, { childList: true, subtree: true, characterData: true });
    var observer = null;
    function place() {
      var mobile = window.matchMedia("(max-width: 860px)").matches;
      if (mobile) {
        var bar = document.querySelector(".app-tabbar");
        dock.style.top = "auto";
        dock.style.bottom = (bar ? bar.offsetHeight : 76) + "px";
      } else {
        var header = document.querySelector(".site-header");
        dock.style.bottom = "auto";
        dock.style.top = (header ? header.offsetHeight : 0) + "px";
      }
    }
    function watch() {
      if (observer) observer.disconnect();
      var mobile = window.matchMedia("(max-width: 860px)").matches;
      var bar = document.querySelector(".app-tabbar");
      var header = document.querySelector(".site-header");
      var topCover = !mobile && header ? header.offsetHeight : 0;
      var bottomCover = mobile && bar ? bar.offsetHeight : 0;
      observer = new IntersectionObserver(function (entries) {
        document.body.classList.toggle("is-deal-dock", !entries[0].isIntersecting);
        place();
      }, { rootMargin: "-" + topCover + "px 0px -" + bottomCover + "px 0px", threshold: 0 });
      observer.observe(source);
    }
    watch();
    window.addEventListener("resize", function () { place(); watch(); });
  }

  window.addEventListener("pageshow", function () {
    document.querySelectorAll(".zum-deal").forEach(function (button) { button.disabled = false; });
  });
  applyI18n();
  window.bundealOpenMerchant = openMerchant;
  if (page === "deals" || page === "merchant" || page === "profile") {
    bindFilters();
    loadList();
  }
  if (page === "deal") {
    bindFilters();
    bindGallery();
    bindDealDock();
    loadDetail();
  }
  if (page === "submit") {
    bindSubmit();
    loadOwnSubmissions();
  }
})();
