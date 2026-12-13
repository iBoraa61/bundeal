// Votes, comments and favorites for one published deal. No money is moved here.
(function () {
  var root = document.querySelector("[data-community]");
  if (!root || !window.bundealSupabase) return;
  var params = new URLSearchParams(window.location.search);
  var lang = params.get("lang") === "en" || document.documentElement.lang === "en" ? "en" : "de";
  var slug = params.get("slug") || "";
  var text = lang === "en"
    ? {
      temperature: "Recommendations",
      up: "Recommend",
      down: "Down",
      save: "Save",
      saved: "Saved",
      removed: "Removed",
      like: "Like",
      placeholder: "Write a comment",
      share: "Share",
      shared: "Link copied.",
      comments: "Comments",
      comment: "Comment",
      submit: "Save comment",
      report: "Report",
      empty: "No comments yet.",
      signIn: "Sign in to recommend, save or comment.",
      savedNote: "Comment saved.",
      reported: "Comment reported. It waits for review.",
      failed: "That was not saved.",
      limit: "The comment limit is reached."
    }
    : {
      temperature: "Empfehlungen",
      up: "Empfehlen",
      down: "Runter",
      save: "Speichern",
      saved: "Gespeichert",
      removed: "Entfernt",
      like: "Gefällt mir",
      placeholder: "Kommentar schreiben",
      share: "Teilen",
      shared: "Link kopiert.",
      comments: "Kommentare",
      comment: "Kommentar",
      submit: "Kommentar speichern",
      report: "Melden",
      empty: "Noch kein Kommentar.",
      signIn: "Zum Empfehlen, Speichern oder Kommentieren anmelden.",
      savedNote: "Kommentar gespeichert.",
      reported: "Kommentar gemeldet. Er wartet auf die Prüfung.",
      failed: "Das wurde nicht gespeichert.",
      limit: "Das Kommentarlimit ist erreicht."
    };

  function status(message, isError) {
    var element = document.querySelector("[data-deal-status]");
    if (!element) return;
    element.textContent = message || "";
    element.className = isError ? "form-error" : "status";
  }

  function reasonMessage(error) {
    var reason = error && error.message;
    if (reason === "sign in required") return text.signIn;
    if (reason === "comment limit") return text.limit;
    if (reason === "own comment") return text.failed;
    return text.failed;
  }

  function recommendationCount(data) {
    if (data && data.recommendations !== undefined && data.recommendations !== null) return Number(data.recommendations);
    return Math.max(0, Number(data && data.temperature) || 0);
  }

  function render(data) {
    var count = document.querySelector("[data-reco-count]");
    if (count) count.textContent = String(recommendationCount(data));
    document.querySelectorAll("[data-vote]").forEach(function (button) {
      var direction = Number(button.getAttribute("data-vote"));
      if (direction !== 1) {
        button.hidden = true;
        return;
      }
      button.hidden = false;
      button.classList.toggle("is-on", data && Number(data.my_vote) === 1);
      button.setAttribute("aria-label", text.up);
      var voteLabel = button.querySelector("[data-label]");
      if (voteLabel) voteLabel.textContent = text.up;
    });
    var favorite = document.querySelector("[data-favorite]");
    if (favorite) {
      var saved = !!(data && data.favorite);
      favorite.classList.toggle("is-on", saved);
      favorite.setAttribute("aria-pressed", saved ? "true" : "false");
      favorite.setAttribute("aria-label", saved ? text.saved : text.save);
    }
    var total = document.querySelector("[data-comment-count]");
    var list = root.querySelector("[data-comments]");
    if (!list) return;
    var comments = (data && data.comments) || [];
    if (total) total.textContent = String(comments.length);
    list.replaceChildren();
    if (!comments.length) {
      var empty = document.createElement("p");
      empty.className = "comment-empty";
      empty.textContent = text.empty;
      list.appendChild(empty);
      return;
    }
    comments.forEach(function (comment) {
      var article = document.createElement("article");
      article.className = "comment-card";
      var avatar = document.createElement("span");
      avatar.className = "comment-avatar";
      avatar.setAttribute("aria-hidden", "true");
      var author = comment.author || "";
      avatar.textContent = author.trim().charAt(0).toUpperCase() || "B";
      var content = document.createElement("div");
      var title = document.createElement("h3");
      var authorHref = window.bundealUtils && window.bundealUtils.memberProfileHref
        ? window.bundealUtils.memberProfileHref(comment.author_username, lang)
        : "";
      if (authorHref) {
        var authorLink = document.createElement("a");
        authorLink.className = "profile-link";
        authorLink.href = authorHref;
        authorLink.textContent = author;
        authorLink.addEventListener("click", function (event) {
          window.bundealUtils.openMemberProfile(event, authorHref);
        });
        title.appendChild(authorLink);
      } else {
        title.textContent = author;
      }
      var body = document.createElement("p");
      body.textContent = comment.body || "";
      content.appendChild(title);
      content.appendChild(body);
      var like = document.createElement("button");
      like.type = "button";
      like.className = "comment-like";
      var liked = !!comment.liked;
      like.classList.toggle("is-on", liked);
      like.setAttribute("aria-pressed", liked ? "true" : "false");
      like.setAttribute("aria-label", text.like);
      like.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 19.2 5.4 12.8a4 4 0 0 1 5.6-5.7L12 8.1l1-1a4 4 0 0 1 5.6 5.7L12 19.2Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg><span>' + Number(comment.likes || 0) + "</span>";
      like.addEventListener("click", function () {
        window.bundealSupabase.rpc("toggle_comment_like", { p_comment_id: comment.id }).then(function (result) {
          if (result.error) status(reasonMessage(result.error), true);
          else load();
        });
      });
      if (!comment.mine) {
        var report = document.createElement("button");
        report.type = "button";
        report.className = "comment-report";
        report.textContent = text.report;
        report.addEventListener("click", function () {
          window.bundealSupabase.rpc("report_deal_comment", { p_comment_id: comment.id }).then(function (result) {
            status(result.error ? reasonMessage(result.error) : text.reported, !!result.error);
            if (!result.error) load();
          });
        });
        content.appendChild(report);
      }
      article.appendChild(avatar);
      article.appendChild(content);
      article.appendChild(like);
      list.appendChild(article);
    });
  }

  function load() {
    return window.bundealSupabase.rpc("deal_community", { p_slug: slug }).then(function (result) {
      if (result.error || !result.data) return;
      render(result.data);
    });
  }

  var commentsTitle = root.querySelector("[data-comments-title]");
  if (commentsTitle) commentsTitle.textContent = text.comments;
  var recoCaption = root.querySelector("[data-reco-label]");
  if (recoCaption) recoCaption.textContent = text.temperature;
  var label = root.querySelector("label");
  if (label) label.textContent = text.comment;
  var field = root.querySelector("textarea");
  if (field) field.placeholder = text.placeholder;
  var submit = root.querySelector("[data-comment-form] button");
  if (submit) submit.textContent = text.submit;

  document.querySelectorAll("[data-vote]").forEach(function (button) {
    if (Number(button.getAttribute("data-vote")) === 1) button.setAttribute("aria-label", text.up);
    button.addEventListener("click", function () {
      var direction = Number(button.getAttribute("data-vote"));
      var next = button.classList.contains("is-on") ? 0 : direction;
      window.bundealSupabase.rpc("cast_deal_vote", { p_slug: slug, p_direction: next }).then(function (result) {
        if (result.error) status(reasonMessage(result.error), true);
        else load();
      });
    });
  });
  var share = document.querySelector("[data-share]");
  if (share) share.setAttribute("aria-label", text.share);
  var shareLabel = share ? share.querySelector("[data-label]") : null;
  if (shareLabel) shareLabel.textContent = text.share;
  var favoriteButton = document.querySelector("[data-favorite]");
  var saveLabel = favoriteButton ? favoriteButton.querySelector("[data-label]") : null;
  if (saveLabel) saveLabel.textContent = text.save;
  if (share) share.addEventListener("click", function () {
    var ready = window.bundealDealShareUrl
      ? window.bundealDealShareUrl(window.location.href)
      : Promise.resolve(window.location.href);
    Promise.resolve(ready).then(function (url) {
      var titleNode = document.querySelector("[data-deal-title]");
      var title = titleNode && titleNode.textContent ? titleNode.textContent.trim() : document.title;
      if (window.matchMedia("(max-width: 860px)").matches && navigator.share) {
        navigator.share({ title: title, url: url }).catch(function () {});
        return;
      }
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
      var copy = navigator.clipboard && navigator.clipboard.writeText
        ? navigator.clipboard.writeText(url).then(function () { return true; }).catch(function () { return legacy(); })
        : Promise.resolve(legacy());
      copy.then(function (ok) {
        if (ok && window.bundealHint) window.bundealHint(share, text.shared);
        else if (!ok && navigator.share) navigator.share({ url: url }).catch(function () {});
      });
    });
  });
  var favorite = document.querySelector("[data-favorite]");
  if (favorite) favorite.setAttribute("aria-label", text.save);
  if (favorite) favorite.addEventListener("click", function () {
    var saving = !favorite.classList.contains("is-on");
    window.bundealSupabase.rpc("set_deal_favorite", {
      p_slug: slug,
      p_saved: saving
    }).then(function (result) {
      if (result.error) {
        var message = reasonMessage(result.error);
        if (window.bundealHint) window.bundealHint(favorite, message);
        else status(message, true);
        return;
      }
      if (window.bundealHint) window.bundealHint(favorite, saving ? text.saved : text.removed);
      load();
    });
  });
  var form = root.querySelector("[data-comment-form]");
  if (form) form.addEventListener("submit", function (event) {
    event.preventDefault();
    window.bundealSupabase.rpc("save_deal_comment", {
      p_slug: slug,
      p_body: form.body.value
    }).then(function (result) {
      status(result.error ? reasonMessage(result.error) : text.savedNote, !!result.error);
      if (!result.error) {
        form.reset();
        load();
      }
    });
  });
  if (slug) load();
})();
