// Member page: name and comments. Deal cards are drawn by deals.js.
(function () {
  var root = document.querySelector("[data-member]");
  if (!root || !window.bundealSupabase) return;
  var params = new URLSearchParams(window.location.search);
  var lang = params.get("lang") === "en" ? "en" : "de";
  var name = (params.get("name") || "").trim().toLowerCase();
  var statusNode = document.querySelector("[data-member-status]");

  function say(message) {
    if (statusNode) statusNode.textContent = message;
  }

  function money(cents) {
    var amount = Number(cents);
    if (!isFinite(amount)) return "";
    return (amount / 100).toLocaleString(lang === "en" ? "en-GB" : "de-DE", { style: "currency", currency: "EUR" });
  }

  function when(value) {
    var date = new Date(value);
    if (!value || isNaN(date.getTime())) return "";
    return date.toLocaleDateString(lang === "en" ? "en-GB" : "de-DE");
  }

  function purchaseLabel(status) {
    if (lang === "en") {
      if (status === "confirmed") return "Confirmed";
      if (status === "rejected") return "Rejected";
      if (status === "adjusted") return "Adjusted";
      return "Pending";
    }
    if (status === "confirmed") return "Bestätigt";
    if (status === "rejected") return "Abgelehnt";
    if (status === "adjusted") return "Angepasst";
    return "Offen";
  }

  function showPanel(panelName) {
    root.querySelectorAll("[data-member-tab]").forEach(function (tab) {
      if (tab.hidden) return;
      tab.setAttribute("aria-selected", tab.getAttribute("data-member-tab") === panelName ? "true" : "false");
    });
    root.querySelectorAll("[data-member-panel]").forEach(function (panel) {
      panel.hidden = panel.getAttribute("data-member-panel") !== panelName;
    });
  }

  function fillList(target, rows, empty, paint) {
    target.replaceChildren();
    if (!rows || !rows.length) {
      var note = document.createElement("p");
      note.className = "fine";
      note.textContent = empty;
      target.appendChild(note);
      return;
    }
    rows.forEach(paint);
  }

  function show(profile) {
    document.title = profile.display_name + " – BunDeal";
    var photo = document.querySelector("[data-member-photo]");
    var mark = document.querySelector("[data-member-mark]");
    if (photo && profile.avatar_url) {
      photo.src = profile.avatar_url;
      photo.hidden = false;
      if (mark) mark.hidden = true;
    } else if (mark) {
      mark.hidden = false;
      mark.textContent = (profile.display_name || "?").charAt(0).toUpperCase();
    }
    document.querySelector("[data-member-name]").textContent = profile.display_name;
    document.querySelector("[data-member-since]").textContent = (lang === "en" ? "Member since " : "Dabei seit ") + when(profile.created_at);
    var dealsTab = root.querySelector("[data-member-tab='deals']");
    var commentsTab = root.querySelector("[data-member-tab='comments']");
    if (dealsTab) dealsTab.textContent = (lang === "en" ? "Deals" : "Deals") + " " + (profile.deal_count || 0);
    if (commentsTab) commentsTab.textContent = (lang === "en" ? "Comments" : "Kommentare") + " " + (profile.comment_count || 0);
    var switcher = root.querySelector("[data-member-switch]");
    if (switcher) switcher.hidden = false;
    if (statusNode) statusNode.hidden = true;
    fillList(root.querySelector("[data-member-comments]"), profile.comments, lang === "en" ? "No visible comment yet." : "Noch kein sichtbarer Kommentar.", function (row) {
      var article = document.createElement("article");
      var link = document.createElement("a");
      link.className = "profile-link";
      link.href = "deal.html?slug=" + encodeURIComponent(row.slug) + (lang === "en" ? "&lang=en" : "") + "#kommentare";
      link.textContent = row.title;
      var body = document.createElement("p");
      body.textContent = row.body || "";
      var meta = document.createElement("p");
      meta.className = "fine";
      meta.textContent = when(row.created_at);
      article.appendChild(link);
      article.appendChild(body);
      article.appendChild(meta);
      root.querySelector("[data-member-comments]").appendChild(article);
    });
    showPanel("deals");
  }

  function showAdmin(activity) {
    if (!activity) return;
    var tab = root.querySelector("[data-member-tab='purchases']");
    if (tab) {
      tab.hidden = false;
      tab.textContent = (lang === "en" ? "Purchases" : "Käufe") + " " + (activity.purchase_count || (activity.purchases || []).length || 0);
    }
    root.querySelector("[data-member-mail]").textContent = activity.email || "";
    fillList(root.querySelector("[data-member-purchases]"), activity.purchases, lang === "en" ? "No live purchase yet." : "Noch kein echter Kauf.", function (row) {
      var article = document.createElement("article");
      var title = document.createElement("strong");
      title.textContent = row.title || "";
      var meta = document.createElement("p");
      meta.className = "fine";
      meta.textContent = [purchaseLabel(row.status), when(row.at), money(row.order_cents)].filter(Boolean).join(" · ");
      article.appendChild(title);
      article.appendChild(meta);
      root.querySelector("[data-member-purchases]").appendChild(article);
    });
  }

  root.querySelectorAll("[data-member-tab]").forEach(function (tab) {
    tab.addEventListener("click", function () {
      if (tab.hidden) return;
      showPanel(tab.getAttribute("data-member-tab"));
    });
  });

  if (!/^[a-z0-9_]{3,30}$/.test(name)) {
    say(lang === "en" ? "This profile is not available." : "Dieses Profil gibt es nicht.");
    return;
  }

  window.bundealSupabase.rpc("public_member_profile", { p_username: name }).then(function (result) {
    if (result.error || !result.data) {
      say(lang === "en" ? "This profile is not available." : "Dieses Profil gibt es nicht.");
      return;
    }
    show(result.data);
    return window.bundealSupabase.auth.getSession();
  }).then(function (session) {
    if (!session || !session.data || !session.data.session) return;
    return window.bundealSupabase.rpc("admin_member_activity", { p_username: name });
  }).then(function (result) {
    if (!result || result.error || !result.data) return;
    showAdmin(result.data);
  }).catch(function () {
    if (statusNode && !statusNode.hidden) say(lang === "en" ? "The profile could not be loaded." : "Das Profil konnte nicht geladen werden.");
  });
})();
