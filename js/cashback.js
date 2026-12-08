// The account page reads only the signed-in user's snapshot.
(function () {
  var root = document.querySelector("[data-dashboard]");
  if (!root || !window.bundealSupabase) return;
  var params = new URLSearchParams(window.location.search);
  var lang = params.get("lang") === "en" ? "en" : "de";
  var text = lang === "en"
    ? {
      empty: "Nothing here yet.",
      failed: "The overview could not be loaded.",
      open: "Open. The network has not confirmed a commission, so this is not cashback.",
      pending: "Pending. Confirmed, and not released yet.",
      available: "Available. Released, and not paid out.",
      reversed: "Reversed. The amount stays in the history.",
      rejected: "Rejected. No cashback.",
      none: "No cashback.",
      purchase: "Purchase",
      referral: "Referral",
      creator: "Creator",
      simulation: "Simulation",
      live: "Live",
      payoutEmpty: "No payout recorded. Nothing is transferred from here.",
      pendingLabel: "Pending",
      availableLabel: "Available",
      referrals: "Active referrals",
      buyer: "Buyer cashback",
      referralShare: "Referral bonus",
      creatorShare: "Creator share",
      apply: "Request creator review",
      channel: "Channel",
      channelHint: "For example a channel name. The role starts only after review. Do not put an email here.",
      requested: "The request is with the admin.",
      pendingNote: "Your creator request is being reviewed.",
      approvedNote: "The creator role is active. Campaigns are in the Creator section.",
      rejectedNote: "The last request was not approved. You can send a new one.",
      applyFailed: "The request was not saved.",
      pendingStatus: "Pending",
      approvedStatus: "Approved",
      rejectedStatus: "Rejected",
      savedTab: "Saved",
      savedEmpty: "No saved deal yet."
    }
    : {
      empty: "Noch kein Eintrag.",
      failed: "Die Übersicht konnte nicht geladen werden.",
      open: "Offen. Die Provision ist nicht bestätigt, das ist kein Cashback.",
      pending: "Ausstehend. Bestätigt und noch nicht freigegeben.",
      available: "Verfügbar. Freigegeben und noch nicht ausgezahlt.",
      reversed: "Storniert. Der Betrag bleibt in der Übersicht.",
      rejected: "Abgelehnt. Kein Cashback.",
      none: "Kein Cashback.",
      purchase: "Kauf",
      referral: "Empfehlung",
      creator: "Creator",
      simulation: "Simulation",
      live: "Live",
      payoutEmpty: "Keine Auszahlung erfasst. Von hier wird nichts überwiesen.",
      pendingLabel: "Ausstehend",
      availableLabel: "Verfügbar",
      referrals: "Aktive Empfehlungen",
      buyer: "Käufer-Cashback",
      referralShare: "Empfehlungsbonus",
      creatorShare: "Creator-Beteiligung",
      apply: "Als Creator prüfen lassen",
      channel: "Kanal",
      channelHint: "Zum Beispiel ein Kanalname. Die Rolle gilt erst nach der Prüfung. Eine E-Mail gehört hier nicht hin.",
      requested: "Der Antrag liegt bei der Verwaltung.",
      pendingNote: "Dein Creator-Antrag wird geprüft.",
      approvedNote: "Die Creator-Rolle ist aktiv. Kampagnen stehen im Bereich Creator.",
      rejectedNote: "Der letzte Antrag wurde nicht bestätigt. Du kannst einen neuen senden.",
      applyFailed: "Der Antrag wurde nicht gespeichert.",
      pendingStatus: "Offen",
      approvedStatus: "Bestätigt",
      rejectedStatus: "Abgelehnt",
      savedTab: "Gespeichert",
      savedEmpty: "Noch kein gespeicherter Deal."
    };

  function euros(cents) {
    return (Number(cents) / 100).toFixed(2).replace(".", ",") + "\u00a0€";
  }

  function status(message, isError) {
    var element = document.querySelector("[data-auth-status]");
    if (!element) return;
    element.textContent = message || "";
    element.className = isError ? "form-error" : "status";
  }

  function showTab(name) {
    var tabs = root.querySelectorAll("[data-dash-tab]");
    var found = false;
    tabs.forEach(function (tab) {
      if (tab.hidden) return;
      var selected = tab.getAttribute("data-dash-tab") === name;
      if (selected) found = true;
      tab.setAttribute("aria-selected", selected ? "true" : "false");
    });
    if (!found) {
      name = "overview";
      tabs.forEach(function (tab) {
        tab.setAttribute("aria-selected", tab.getAttribute("data-dash-tab") === "overview" ? "true" : "false");
      });
    }
    root.querySelectorAll("[data-dash-panel]").forEach(function (panel) {
      panel.classList.toggle("is-active", panel.getAttribute("data-dash-panel") === name);
    });
    tabs.forEach(function (tab) {
      if (tab.getAttribute("aria-selected") !== "true") return;
      var nav = tab.parentElement;
      if (!nav) return;
      nav.scrollLeft = Math.max(0, tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2);
    });
    if (found && window.location.hash !== "#" + name) history.replaceState(null, "", "#" + name);
  }

  function shareAmount(shares, environment, bucket, field) {
    var row = (shares || []).find(function (entry) {
      return entry.environment === environment && entry.bucket === bucket;
    });
    return row ? Number(row[field] || 0) : 0;
  }

  function balanceAmount(balances, environment, field) {
    var row = (balances || []).find(function (entry) { return entry.environment === environment; });
    return row ? Number(row[field] || 0) : 0;
  }

  function renderReferralPrograms(data) {
    var target = document.querySelector("[data-referral-programs]");
    if (!target) return;
    target.replaceChildren();
    if (!data || !data.code) return;
    var invite = document.createElement("article");
    invite.className = "card";
    var inviteTitle = document.createElement("h3");
    inviteTitle.textContent = lang === "en" ? "General invite" : "Allgemeine Einladung";
    var link = document.createElement("p");
    var href = window.location.origin + "/register.html?einladung=" + encodeURIComponent(data.code);
    var anchor = document.createElement("a");
    anchor.href = href;
    anchor.textContent = href;
    link.appendChild(anchor);
    var who = document.createElement("p");
    who.textContent = (lang === "en" ? "Invited by: " : "Eingeladen von: ") + (data.invited_by || (lang === "en" ? "nobody" : "niemand"));
    var counts = document.createElement("p");
    counts.textContent = (lang === "en" ? "Registered invites: " : "Registrierte Einladungen: ") + data.invited_count
      + (lang === "en" ? ". Qualified purchases: " : ". Qualifizierte Käufe: ") + data.qualified_count;
    var money = document.createElement("p");
    money.textContent = (lang === "en" ? "Pending " : "Vorgemerkt ") + euros(data.invite_pending_cents)
      + (lang === "en" ? ". Confirmed " : ". Bestätigt ") + euros(data.invite_available_cents);
    var why = document.createElement("p");
    why.className = "fine";
    why.textContent = lang === "en"
      ? "On selected offers, 10% of your friend's cashback. Their cashback stays the same. If that purchase is already matched through a deal referral link, this share is not paid. Nothing here is a payout."
      : "Bei ausgewählten Angeboten 10 % vom Cashback deines Freundes. Sein Cashback bleibt gleich. Liegt für denselben Kauf schon ein Deal-Empfehlungslink vor, entfällt dieser Anteil. Eine Auszahlung ist das hier nicht.";
    invite.appendChild(inviteTitle);
    invite.appendChild(link);
    invite.appendChild(who);
    invite.appendChild(counts);
    invite.appendChild(money);
    invite.appendChild(why);
    var deal = document.createElement("article");
    deal.className = "card";
    var dealTitle = document.createElement("h3");
    dealTitle.textContent = lang === "en" ? "Deal referral" : "Deal-Empfehlung";
    var dealMoney = document.createElement("p");
    dealMoney.textContent = (lang === "en" ? "Pending " : "Vorgemerkt ") + euros(data.deal_pending_cents)
      + (lang === "en" ? ". Confirmed " : ". Bestätigt ") + euros(data.deal_available_cents);
    var dealWhy = document.createElement("p");
    dealWhy.className = "fine";
    dealWhy.textContent = lang === "en"
      ? "Only when that shop allows a deal referral and the purchase is attributed to your link. The same purchase does not also pay the general invite."
      : "Nur wenn der Händler die Deal-Empfehlung erlaubt und der Kauf deinem Link zugeordnet ist. Derselbe Kauf zahlt nicht zusätzlich die allgemeine Einladung.";
    deal.appendChild(dealTitle);
    deal.appendChild(dealMoney);
    deal.appendChild(dealWhy);
    target.appendChild(invite);
    target.appendChild(deal);
  }

  function setMetric(name, value) {
    var element = document.querySelector("[data-account-metric='" + name + "']");
    if (element) element.textContent = value;
  }

  function renderBalances(data, isCreator) {
    var pending = balanceAmount(data.balances, "live", "pending_cents");
    var available = balanceAmount(data.balances, "live", "available_cents");
    var purchases = (data.history || []).filter(function (row) {
      return row.kind === "purchase" && row.environment !== "simulation";
    }).length;
    setMetric("pending", euros(pending));
    setMetric("available", euros(available));
    setMetric("purchases", String(purchases));
    var split = document.querySelector("[data-cashback-split]");
    if (!split) return;
    split.textContent = text.buyer + " " + euros(shareAmount(data.shares, "live", "basic_cashback", "pending_cents") + shareAmount(data.shares, "live", "basic_cashback", "available_cents"))
      + " · " + text.referralShare + " " + euros(shareAmount(data.shares, "live", "referral_bonus", "pending_cents") + shareAmount(data.shares, "live", "referral_bonus", "available_cents"))
      + (isCreator ? " · " + text.creatorShare + " " + euros(shareAmount(data.shares, "live", "creator_share", "pending_cents") + shareAmount(data.shares, "live", "creator_share", "available_cents")) : "");
  }

  function renderHistory(rows, kinds) {
    var list = document.querySelector(kinds.indexOf("purchase") !== -1 && kinds.length === 1
      ? "[data-purchase-history]"
      : "[data-referral-history]");
    if (kinds.indexOf("creator") !== -1 && kinds.length === 1) list = document.querySelector("[data-creator-history]");
    if (!list) return;
    list.replaceChildren();
    var visible = (rows || []).filter(function (row) {
      return kinds.indexOf(row.kind) !== -1 && row.environment !== "simulation";
    });
    if (!visible.length) {
      var empty = document.createElement("p");
      empty.textContent = text.empty;
      list.appendChild(empty);
      return;
    }
    visible.forEach(function (row) {
      var article = document.createElement("article");
      article.className = "card";
      var title = document.createElement("h3");
      title.textContent = row.deal_title || text[row.kind] || "";
      var body = document.createElement("p");
      var label = text[row.cashback_status] || text.none;
      body.textContent = (row.amount_cents == null ? "" : euros(row.amount_cents) + " · ") + label;
      article.appendChild(title);
      article.appendChild(body);
      list.appendChild(article);
    });
  }

  function renderReferrals(data) {
    var target = document.querySelector("[data-referral-count]");
    var count = Number(data.referral_count || 0);
    setMetric("referrals", String(count));
    if (target) target.textContent = text.referrals + ": " + count;
  }

  function renderSaved(rows) {
    var tab = document.querySelector("[data-dash-tab='saved']");
    if (tab) tab.textContent = text.savedTab;
    var list = document.querySelector("[data-saved-deals]");
    if (!list) return;
    list.replaceChildren();
    var saved = Array.isArray(rows) ? rows : [];
    if (!saved.length) {
      var empty = document.createElement("p");
      empty.textContent = text.savedEmpty;
      list.appendChild(empty);
      return;
    }
    saved.forEach(function (row) {
      var article = document.createElement("article");
      article.className = "card";
      var title = document.createElement("h3");
      var link = document.createElement("a");
      link.href = "deal.html?slug=" + encodeURIComponent(row.slug || "") + (lang === "en" ? "&lang=en" : "");
      link.textContent = row.title || "";
      title.appendChild(link);
      var body = document.createElement("p");
      body.textContent = row.merchant || "";
      article.appendChild(title);
      article.appendChild(body);
      list.appendChild(article);
    });
  }

  function renderSubmissions(rows) {
    var list = document.querySelector("[data-dashboard-submissions]");
    if (!list) return;
    list.replaceChildren();
    if (!rows || !rows.length) {
      var empty = document.createElement("p");
      empty.textContent = text.empty;
      list.appendChild(empty);
      return;
    }
    rows.forEach(function (row) {
      var article = document.createElement("article");
      article.className = "card";
      var title = document.createElement("h3");
      title.textContent = row.title;
      var body = document.createElement("p");
      body.textContent = text[row.status + "Status"] || row.status;
      article.appendChild(title);
      article.appendChild(body);
      list.appendChild(article);
    });
  }

  function renderApplication(application, isCreator) {
    var box = document.querySelector("[data-creator-apply]");
    var creatorTab = document.querySelector("[data-dash-tab='creator']");
    if (creatorTab) creatorTab.hidden = !isCreator;
    if (!box) return;
    box.replaceChildren();
    if (isCreator) {
      var done = document.createElement("p");
      done.textContent = text.approvedNote;
      box.appendChild(done);
      return;
    }
    var note = document.createElement("p");
    note.className = "fine";
    if (application && application.status === "pending") {
      note.textContent = text.pendingNote;
      box.appendChild(note);
      return;
    }
    note.textContent = application && application.status === "rejected" ? text.rejectedNote : text.channelHint;
    var form = document.createElement("form");
    form.className = "suggestion-form";
    var label = document.createElement("label");
    label.textContent = text.channel + " ";
    var input = document.createElement("textarea");
    input.name = "channel";
    input.required = true;
    input.minLength = 8;
    input.maxLength = 160;
    label.appendChild(input);
    var button = document.createElement("button");
    button.className = "button button-primary";
    button.type = "submit";
    button.textContent = text.apply;
    form.appendChild(label);
    form.appendChild(button);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var channel = input.value.trim();
      if (channel.length < 8 || channel.length > 160) {
        status(text.applyFailed, true);
        return;
      }
      button.disabled = true;
      window.bundealSupabase.rpc("request_creator_role", { p_channel: channel }).then(function (result) {
        button.disabled = false;
        if (result.error) {
          status(text.applyFailed, true);
          return;
        }
        status(text.requested, false);
        renderApplication({ status: "pending" }, false);
      });
    });
    box.appendChild(note);
    box.appendChild(form);
  }

  root.querySelectorAll("[data-dash-tab]").forEach(function (tab) {
    tab.addEventListener("click", function () {
      if (tab.hidden) return;
      showTab(tab.getAttribute("data-dash-tab"));
    });
  });

  window.bundealSupabase.auth.getSession().then(function (result) {
    if (!result.data.session) return;
    window.bundealSupabase.rpc("my_saved_deals").then(function (saved) {
      renderSaved(saved && !saved.error ? saved.data : []);
    });
    window.bundealSupabase.rpc("my_referral_programs").then(function (programs) {
      renderReferralPrograms(programs && !programs.error ? programs.data : null);
    });
    var userId = result.data.session.user.id;
    return Promise.all([
      window.bundealSupabase.rpc("cashback_account_snapshot"),
      window.bundealSupabase.rpc("creator_application_snapshot"),
      window.bundealSupabase.from("user_roles").select("role").eq("user_id", userId)
    ]);
  }).then(function (results) {
    if (!results) return;
    var snapshot = results[0];
    var application = results[1];
    var roles = results[2];
    if (snapshot.error || !snapshot.data) {
      status(text.failed, true);
      return;
    }
    var isCreator = !!(roles.data && roles.data.some(function (row) { return row.role === "creator"; }));
    renderBalances(snapshot.data, isCreator);
    renderHistory(snapshot.data.history, ["purchase"]);
    renderHistory(snapshot.data.history, ["referral"]);
    renderHistory(snapshot.data.history, ["creator"]);
    renderReferrals(snapshot.data);
    renderSubmissions(snapshot.data.submissions);
    window.bundealSupabase.from("payout_markers").select("environment,amount_cents,reference_note,created_at").order("created_at", { ascending: false }).then(function (payouts) {
      var list = document.querySelector("[data-payout-history]");
      if (!list) return;
      var rows = (payouts.data || []).filter(function (row) { return row.environment !== "simulation"; });
      list.replaceChildren();
      if (!rows.length) {
        var empty = document.createElement("p");
        empty.textContent = text.payoutEmpty;
        list.appendChild(empty);
        return;
      }
      rows.forEach(function (row) {
        var article = document.createElement("article");
        article.className = "card";
        var title = document.createElement("h3");
        title.textContent = (row.amount_cents / 100).toLocaleString(lang === "en" ? "en-GB" : "de-DE", { style: "currency", currency: "EUR" });
        var body = document.createElement("p");
        body.textContent = row.reference_note;
        article.appendChild(title);
        article.appendChild(body);
        list.appendChild(article);
      });
    });

    renderApplication(application.data, isCreator);
    var requested = (window.location.hash || "#overview").slice(1);
    showTab(requested === "creator" && !isCreator ? "overview" : requested);
  }).catch(function () {
    status(text.failed, true);
  });

  function ibanRemainder(compact) {
    var rearranged = compact.slice(4) + compact.slice(0, 4);
    var digits = "";
    var i;
    var remainder = 0;
    for (i = 0; i < rearranged.length; i += 1) {
      var code = rearranged.charCodeAt(i);
      digits += code >= 65 && code <= 90 ? String(code - 55) : rearranged.charAt(i);
    }
    for (i = 0; i < digits.length; i += 1) {
      remainder = (remainder * 10 + Number(digits.charAt(i))) % 97;
    }
    return remainder;
  }

  function bindPayoutBank() {
    var form = document.querySelector("[data-payout-bank]");
    if (!form || form.dataset.bound === "1") return;
    form.dataset.bound = "1";
    var note = form.parentElement && form.parentElement.querySelector("[data-i18n='payoutNote']");
    if (lang === "en") {
      if (note) note.textContent = "BunDeal sends a confirmed amount later by SEPA. This page does not start the transfer.";
      form.querySelector("label").firstChild.textContent = "Account holder ";
      form.querySelectorAll("label")[1].firstChild.textContent = "IBAN ";
      form.querySelector("button").textContent = "Save bank details";
    }
    var bankStatus = form.querySelector("[data-payout-bank-status]");
    function say(message, isError) {
      if (!bankStatus) return;
      bankStatus.textContent = message;
      bankStatus.className = isError ? "form-error" : "status";
    }
    window.bundealSupabase.rpc("own_payout_bank").then(function (result) {
      var row = result && result.data && result.data[0];
      if (!row) return;
      form.holder.value = row.account_holder || "";
      form.iban.value = row.iban || "";
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var compact = form.iban.value.replace(/\s+/g, "").toUpperCase();
      if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/.test(compact) || ibanRemainder(compact) !== 1) {
        say(lang === "en" ? "That IBAN is not valid." : "Diese IBAN ist nicht gültig.", true);
        return;
      }
      window.bundealSupabase.rpc("save_own_payout_bank", {
        p_holder: form.holder.value.trim(),
        p_iban: compact
      }).then(function (result) {
        if (!result || result.error) {
          say(lang === "en" ? "The bank details were not saved." : "Die Bankverbindung wurde nicht gespeichert.", true);
          return;
        }
        form.iban.value = compact;
        say(lang === "en" ? "Bank details saved. Nothing was transferred." : "Bankverbindung gespeichert. Es wurde nichts überwiesen.", false);
      });
    });
  }

  bindPayoutBank();
})();
