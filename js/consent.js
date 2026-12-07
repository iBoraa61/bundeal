// Cookie choice for affiliate tracking. Necessary storage stays on without a banner click.
(function () {
  var KEY = "bundeal-consent";
  var english = document.documentElement.lang === "en";
  var privacy = english ? "privacy-en.html" : "datenschutz.html";
  var copy = english ? {
    text: "BunDeal stores on this device only what is needed for sign-in and for this choice. Affiliate cookies from the partner network and the shop are set only after you agree and then continue to the shop. BunDeal can receive a commission for that. The shop price does not change.",
    necessary: "Necessary only",
    all: "Accept affiliate cookies",
    privacy: "Privacy",
    settings: "Cookies",
    foot: "Advertisement. A link to a shop can be an affiliate link. BunDeal can receive a commission. Details are in the privacy notice.",
    need: "The shop link needs your consent to affiliate cookies."
  } : {
    text: "BunDeal speichert auf diesem Gerät nur, was für die Anmeldung und für diese Auswahl nötig ist. Affiliate-Cookies des Partnernetzwerks und des Shops werden erst gesetzt, wenn du zustimmst und danach zum Shop weitergehst. BunDeal kann dafür eine Provision erhalten. Der Preis im Shop ändert sich dadurch nicht.",
    necessary: "Nur notwendige",
    all: "Affiliate-Cookies akzeptieren",
    privacy: "Datenschutz",
    settings: "Cookies",
    foot: "Anzeige. Ein Link zum Shop kann ein Affiliate-Link sein. BunDeal kann dafür eine Provision erhalten. Details stehen im Datenschutz.",
    need: "Für den Händler-Link brauchst du die Einwilligung zu Affiliate-Cookies."
  };

  function read() {
    try { return localStorage.getItem(KEY) || ""; } catch (error) { return ""; }
  }

  function write(value) {
    try { localStorage.setItem(KEY, value); } catch (error) {}
  }

  var banner = null;
  var afterAllow = null;

  function open() {
    if (!banner) banner = build();
    banner.hidden = false;
  }

  function finish(choice) {
    write(choice);
    if (banner) banner.hidden = true;
    var next = afterAllow;
    afterAllow = null;
    if (choice === "all" && typeof next === "function") next();
  }

  function build() {
    var panel = document.createElement("div");
    panel.className = "cookie-banner";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", copy.settings);
    var text = document.createElement("p");
    text.textContent = copy.text;
    var actions = document.createElement("div");
    actions.className = "cookie-actions";
    var necessary = document.createElement("button");
    necessary.type = "button";
    necessary.className = "button button-secondary";
    necessary.textContent = copy.necessary;
    necessary.addEventListener("click", function () {
      finish("necessary");
    });
    var all = document.createElement("button");
    all.type = "button";
    all.className = "button button-primary";
    all.textContent = copy.all;
    all.addEventListener("click", function () {
      finish("all");
    });
    var link = document.createElement("a");
    link.href = privacy + "#cookies";
    link.textContent = copy.privacy;
    actions.appendChild(necessary);
    actions.appendChild(all);
    actions.appendChild(link);
    panel.appendChild(text);
    panel.appendChild(actions);
    document.body.appendChild(panel);
    return panel;
  }

  function mountFooter() {
    var column = document.querySelector(".site-footer .footer-grid div");
    if (column && !document.querySelector("[data-affiliate-foot]")) {
      var note = document.createElement("p");
      note.className = "fine";
      note.setAttribute("data-affiliate-foot", "");
      note.textContent = copy.foot;
      column.appendChild(note);
    }
    var nav = document.querySelector(".site-footer nav");
    if (nav && !nav.querySelector("[data-cookie-settings]")) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "footer-cookie";
      button.setAttribute("data-cookie-settings", "");
      button.textContent = copy.settings;
      button.addEventListener("click", open);
      nav.appendChild(button);
    }
  }

  window.bundealConsent = {
    allowsAffiliate: function () { return read() === "all"; },
    open: open,
    message: function () { return copy.need; },
    continueWith: function (fn) {
      afterAllow = fn;
      open();
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountFooter);
  else mountFooter();
  if (read() !== "all" && read() !== "necessary") open();
})();
