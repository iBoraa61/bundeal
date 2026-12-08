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

  var DESCRIPTION_COLORS = {
    "#07143a": "color-navy",
    "rgb(7,20,58)": "color-navy",
    "#473af6": "color-deal",
    "rgb(71,58,246)": "color-deal",
    "#0b8f62": "color-green",
    "rgb(11,143,98)": "color-green",
    "#1b2437": "color-ink",
    "rgb(27,36,55)": "color-ink"
  };

  function looksFormatted(value) {
    return /<\/?(?:p|br|strong|b|em|i|ul|ol|li|span|div|font)\b/i.test(value);
  }

  function colorClass(node) {
    var existing = node.getAttribute("class") || "";
    if (existing.indexOf("color-navy") !== -1) return "color-navy";
    if (existing.indexOf("color-deal") !== -1) return "color-deal";
    if (existing.indexOf("color-green") !== -1) return "color-green";
    if (existing.indexOf("color-ink") !== -1) return "color-ink";
    var raw = node.tagName === "FONT" ? (node.getAttribute("color") || "") : "";
    if (!raw && node.getAttribute("style")) {
      var match = node.getAttribute("style").match(/color:\s*([^;]+)/i);
      raw = match ? match[1] : "";
    }
    return DESCRIPTION_COLORS[raw.replace(/\s+/g, "").toLowerCase()] || "";
  }

  function fontClass(node) {
    var existing = node.getAttribute("class") || "";
    var face = node.tagName === "FONT" ? (node.getAttribute("face") || "") : "";
    if (!face && node.getAttribute("style")) {
      var match = node.getAttribute("style").match(/font-family:\s*([^;]+)/i);
      face = match ? match[1] : "";
    }
    if (existing.indexOf("font-display") !== -1 || /nunito/i.test(face)) return "font-display";
    return "";
  }

  function applyLook(node, element) {
    var classes = [];
    var color = colorClass(node);
    var font = fontClass(node);
    if (color) classes.push(color);
    if (font) classes.push(font);
    if (classes.length) element.className = classes.join(" ");
  }

  function hasBlock(node) {
    return !!node.querySelector("ul, ol, div, p");
  }

  function cleanDescription(source, target) {
    Array.prototype.forEach.call(source.childNodes, function (node) {
      if (node.nodeType === 3) {
        target.appendChild(document.createTextNode(node.textContent));
        return;
      }
      if (node.nodeType !== 1) return;
      var tag = node.tagName;
      var next = null;
      if (tag === "BR") {
        target.appendChild(document.createElement("br"));
        return;
      }
      if (tag === "B" || tag === "STRONG") next = document.createElement("strong");
      else if (tag === "I" || tag === "EM") next = document.createElement("em");
      else if (tag === "UL" || tag === "OL" || tag === "LI") next = document.createElement(tag.toLowerCase());
      else if (tag === "SPAN" || tag === "FONT") next = document.createElement("span");
      else if (tag === "DIV" || tag === "P") next = document.createElement(hasBlock(node) ? "div" : "p");
      else {
        cleanDescription(node, target);
        return;
      }
      if (tag === "SPAN" || tag === "FONT" || tag === "DIV" || tag === "P") applyLook(node, next);
      cleanDescription(node, next);
      if ((next.tagName === "P" || next.tagName === "SPAN" || next.tagName === "STRONG" || next.tagName === "EM") && !next.textContent && !next.querySelector("br")) return;
      target.appendChild(next);
    });
  }

  function blockText(node) {
    return (node.textContent || "").replace(/\s+/g, " ").trim();
  }

  function linesOf(node) {
    var parts = [];
    var buffer = "";
    function flush() {
      var bit = buffer.replace(/\s+/g, " ").trim();
      if (bit) parts.push(bit);
      buffer = "";
    }
    Array.prototype.forEach.call(node.childNodes, function (child) {
      if (child.nodeType === 1 && child.tagName === "BR") {
        flush();
        return;
      }
      buffer += child.textContent || "";
    });
    flush();
    return parts;
  }

  function descriptionPoints(root) {
    var items = root.querySelectorAll("li");
    if (items.length) {
      var fromList = [];
      Array.prototype.forEach.call(items, function (item) {
        var bit = blockText(item);
        if (bit) fromList.push(bit);
      });
      if (fromList.length) return fromList;
    }
    var leaves = [];
    Array.prototype.forEach.call(root.querySelectorAll("p, div"), function (node) {
      if (node.querySelector("p, div, ul, ol, li")) return;
      leaves.push(node);
    });
    if (!leaves.length) leaves = [root];
    var points = [];
    leaves.forEach(function (node) {
      linesOf(node).forEach(function (line) { points.push(line); });
    });
    return points;
  }

  function formatDescription(value) {
    var raw = typeof value === "string" ? value : "";
    var root = document.createElement("div");
    if (!looksFormatted(raw)) {
      raw.split(/\n{2,}/).forEach(function (block) {
        var paragraph = document.createElement("p");
        block.split("\n").forEach(function (line, index) {
          if (index) paragraph.appendChild(document.createElement("br"));
          paragraph.appendChild(document.createTextNode(line));
        });
        if (paragraph.textContent.trim()) root.appendChild(paragraph);
      });
    } else {
      var template = document.createElement("template");
      template.innerHTML = raw;
      cleanDescription(template.content, root);
    }
    var points = descriptionPoints(root);
    return {
      html: root.innerHTML,
      text: points.length ? points.join(" ") : (root.textContent || "").replace(/\s+/g, " ").trim(),
      points: points
    };
  }

  function memberProfileHref(username, lang) {
    var name = typeof username === "string" ? username.trim().toLowerCase() : "";
    if (!/^[a-z0-9_]{3,30}$/.test(name)) return "";
    var href = "profil.html?name=" + encodeURIComponent(name);
    if (lang === "en") href += "&lang=en";
    return href;
  }

  function openMemberProfile(event) {
    if (event) event.stopPropagation();
  }

  window.bundealUtils = {
    safeNext: safeNext,
    safeSlug: safeSlug,
    isAllowedOrigin: isAllowedOrigin,
    callbackUrl: callbackUrl,
    usernameError: usernameError,
    displayNameError: displayNameError,
    accountName: accountName,
    loginEmail: loginEmail,
    formatDescription: formatDescription,
    memberProfileHref: memberProfileHref,
    openMemberProfile: openMemberProfile
  };
})();
