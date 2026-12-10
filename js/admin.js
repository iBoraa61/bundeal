// Admin moderation. Authorization is enforced by the database, not by hiding this page.
(function () {
  var params = new URLSearchParams(window.location.search);
  var lang = params.get("lang") === "en" ? "en" : "de";
  if (document.body.getAttribute("data-page") !== "admin") return;

  function linkErrorText(reason, dealSaved) {
    if (reason === "affiliate program missing") {
      return lang === "en"
        ? "This merchant has no programme ID yet. Add it under commission."
        : "Bei diesem Händler fehlt die Programm-ID. Die kommt aus dem Netzwerk-Tracking-Link oder aus der Provision.";
    }
    if (reason === "product url not on merchant site") {
      return lang === "en"
        ? "That product link is not on this merchant's website."
        : "Der Produktlink gehört nicht zur Website dieses Händlers.";
    }
    if (reason === "affiliate tracking not allowed") {
      return lang === "en"
        ? "This merchant is not allowed to use a tracking link yet."
        : "Für diesen Händler ist noch kein Angebot freigegeben, das einen Tracking-Link erlaubt.";
    }
    if (reason === "invalid affiliate url") {
      return lang === "en"
        ? "The address must be a safe https link."
        : "Die Adresse muss ein sicherer https-Link sein.";
    }
    if (dealSaved) {
      return lang === "en"
        ? "The deal was saved, but the product link was not."
        : "Der Deal ist gespeichert, der Produktlink aber nicht.";
    }
    return lang === "en" ? "The link was not saved." : "Der Link wurde nicht gespeichert.";
  }

  function status(message, isError) {
    var toast = document.querySelector("[data-admin-toast]");
    if (!toast) return;
    var text = toast.querySelector("[data-toast-text]");
    var mark = toast.querySelector("[data-toast-mark]");
    clearTimeout(status.timer);
    if (!message) {
      toast.classList.remove("is-on");
      return;
    }
    if (text) text.textContent = message;
    if (mark) mark.textContent = isError ? "!" : "✓";
    toast.classList.toggle("is-error", !!isError);
    toast.classList.add("is-on");
    status.timer = setTimeout(function () {
      toast.classList.remove("is-on");
    }, isError ? 8000 : 3800);
  }

  var toastClose = document.querySelector("[data-toast-close]");
  if (toastClose) toastClose.addEventListener("click", function () { status(""); });

  function galleryCaption(index) {
    return (lang === "en" ? "Image " : "Bild ") + index;
  }

  function galleryRow(url) {
    var row = document.createElement("div");
    row.className = "gallery-row";
    var label = document.createElement("label");
    var caption = document.createElement("span");
    caption.setAttribute("data-gallery-caption", "");
    var input = document.createElement("input");
    input.type = "url";
    input.setAttribute("data-gallery-url", "");
    input.setAttribute("inputmode", "url");
    input.value = url || "";
    label.appendChild(caption);
    label.appendChild(input);
    var remove = document.createElement("button");
    remove.type = "button";
    remove.className = "gallery-remove";
    remove.setAttribute("data-gallery-remove", "");
    remove.textContent = "×";
    remove.setAttribute("aria-label", lang === "en" ? "Remove image" : "Bild entfernen");
    row.appendChild(label);
    row.appendChild(remove);
    return row;
  }

  function numberGallery(form) {
    var rows = form.querySelectorAll(".gallery-row");
    rows.forEach(function (row, index) {
      var caption = row.querySelector("[data-gallery-caption]");
      if (caption) caption.textContent = galleryCaption(index + 1);
      var input = row.querySelector("[data-gallery-url]");
      if (input) {
        if (index === 0) input.name = "image";
        else input.removeAttribute("name");
      }
      var remove = row.querySelector("[data-gallery-remove]");
      if (remove) remove.hidden = rows.length < 2;
    });
  }

  function paintGallery(form, urls) {
    var list = form.querySelector("[data-gallery-list]");
    if (!list) return;
    var values = urls && urls.length ? urls : [""];
    list.replaceChildren();
    values.forEach(function (url) { list.appendChild(galleryRow(url)); });
    numberGallery(form);
  }

  var earlyDealForm = document.querySelector("[data-deal-form]");
  if (earlyDealForm) {
    var galleryAdd = earlyDealForm.querySelector("[data-gallery-add]");
    var galleryLegend = earlyDealForm.querySelector("[data-gallery-legend]");
    if (galleryLegend && lang === "en") galleryLegend.textContent = "Images, https only";
    if (galleryAdd) {
      if (lang === "en") galleryAdd.textContent = "+ Add image";
      galleryAdd.addEventListener("click", function () {
        var list = earlyDealForm.querySelector("[data-gallery-list]");
        if (!list) return;
        list.appendChild(galleryRow(""));
        numberGallery(earlyDealForm);
        var inputs = earlyDealForm.querySelectorAll("[data-gallery-url]");
        if (inputs.length) inputs[inputs.length - 1].focus();
      });
    }
    earlyDealForm.addEventListener("click", function (event) {
      var remove = event.target.closest("[data-gallery-remove]");
      if (!remove || !earlyDealForm.contains(remove)) return;
      var row = remove.closest(".gallery-row");
      if (!row) return;
      if (earlyDealForm.querySelectorAll(".gallery-row").length < 2) {
        var only = row.querySelector("[data-gallery-url]");
        if (only) only.value = "";
        return;
      }
      row.remove();
      numberGallery(earlyDealForm);
    });
    numberGallery(earlyDealForm);
  }

  function client() {
    return window.bundealSupabase;
  }

  var selectedMerchantId = "";
  var editorMerchantId = "";
  var currentIsSuperadmin = false;
  var currentUserId = "";
  var merchantRows = [];
  var editingDealId = null;

  function setMetric(name, value) {
    var element = document.querySelector("[data-admin-metric='" + name + "']");
    if (element) element.textContent = String(value == null ? 0 : value);
  }

  function confirmAction(title, message, confirmLabel) {
    var dialog = document.querySelector("[data-admin-confirm]");
    if (!dialog || typeof dialog.showModal !== "function") {
      return Promise.resolve(window.confirm(message));
    }
    dialog.querySelector("[data-confirm-title]").textContent = title;
    dialog.querySelector("[data-confirm-message]").textContent = message;
    dialog.querySelector("[data-confirm-submit]").textContent = confirmLabel || (lang === "en" ? "Confirm" : "Bestätigen");
    return new Promise(function (resolve) {
      function closed() {
        dialog.removeEventListener("close", closed);
        resolve(dialog.returnValue === "confirm");
      }
      dialog.addEventListener("close", closed);
      dialog.showModal();
    });
  }

  function filterContainer(input) {
    var targetName = input.getAttribute("data-admin-filter");
    var container = document.querySelector("[data-" + targetName + "]");
    if (!container) return;
    var query = input.value.trim().toLocaleLowerCase(lang === "en" ? "en" : "de");
    Array.from(container.children).forEach(function (child) {
      child.hidden = !!query && child.textContent.toLocaleLowerCase(lang === "en" ? "en" : "de").indexOf(query) === -1;
    });
  }

  function bindAdminFilters() {
    document.querySelectorAll("[data-admin-filter]").forEach(function (input) {
      input.addEventListener("input", function () { filterContainer(input); });
      var targetName = input.getAttribute("data-admin-filter");
      var container = document.querySelector("[data-" + targetName + "]");
      if (container) {
        new MutationObserver(function () { filterContainer(input); }).observe(container, { childList: true });
      }
    });
  }

  function requireAdmin() {
    if (!client()) {
      status(lang === "en" ? "Administration is not connected in this public preview." : "Die Verwaltung ist in dieser öffentlichen Vorschau nicht angebunden.", true);
      return Promise.resolve(false);
    }
    return client().auth.getSession().then(function (result) {
      var session = result.data.session;
      if (!session) {
        window.location.assign("login.html?next=admin.html" + (lang === "en" ? "&lang=en" : ""));
        return false;
      }
      currentUserId = session.user.id;
      return client().from("user_roles").select("role").eq("user_id", session.user.id);
    }).then(function (result) {
      if (result === false) return false;
      var roles = result && result.data ? result.data : [];
      currentIsSuperadmin = roles.some(function (row) { return row.role === "superadmin"; });
      var isAdmin = currentIsSuperadmin || roles.some(function (row) { return row.role === "admin"; });
      document.querySelectorAll("[data-superadmin-only]").forEach(function (element) {
        element.hidden = !currentIsSuperadmin;
      });
      if (!isAdmin) {
        status(lang === "en" ? "This account is not an admin." : "Dieses Konto ist kein Admin.", true);
        return false;
      }
      return true;
    });
  }

  function merchantQuery() {
    var input = document.querySelector("[data-merchant-query]");
    return input ? input.value.trim().toLocaleLowerCase(lang === "en" ? "en" : "de") : "";
  }

  function showMerchantArea(name) {
    var tabs = document.querySelectorAll("[data-merchant-tab]");
    var found = false;
    tabs.forEach(function (tab) {
      var selected = tab.getAttribute("data-merchant-tab") === name;
      if (selected) found = true;
      tab.setAttribute("aria-selected", selected ? "true" : "false");
    });
    if (!found) name = "list";
    document.querySelectorAll("[data-merchant-panel]").forEach(function (panel) {
      panel.classList.toggle("is-active", panel.getAttribute("data-merchant-panel") === name);
    });
  }

  function showSelectedMerchant() {
    ["merchant-capabilities", "merchant-commission"].forEach(function (name) {
      var container = document.querySelector("[data-" + name + "]");
      if (!container) return;
      Array.from(container.children).forEach(function (child) {
        child.hidden = !selectedMerchantId || child.getAttribute("data-merchant-id") !== selectedMerchantId;
      });
    });
    document.querySelectorAll("[data-merchant-pick]").forEach(function (button) {
      button.setAttribute("aria-current", button.getAttribute("data-merchant-pick") === selectedMerchantId ? "true" : "false");
    });
    var picked = merchantRows.filter(function (merchant) { return merchant.id === selectedMerchantId; })[0];
    var logoInput = document.querySelector("[data-merchant-logo-url]");
    if (logoInput) logoInput.value = picked && picked.logo_url ? picked.logo_url : "";
    fillMerchantEditor(picked);
  }

  function fillMerchantEditor(merchant) {
    var form = document.querySelector("[data-merchant-edit]");
    if (!form) return;
    var empty = form.querySelector("[data-merchant-edit-empty]");
    var program = form.querySelector("[data-merchant-program]");
    var submit = form.querySelector("button[type=submit]");
    var nextId = merchant && merchant.id || "";
    if (nextId && nextId === editorMerchantId) return;
    editorMerchantId = nextId;
    ["name", "slug", "website", "tracking"].forEach(function (field) {
      if (form[field]) form[field].disabled = !merchant;
    });
    if (submit) submit.disabled = !merchant;
    if (!merchant) {
      form.reset();
      if (empty) empty.hidden = false;
      if (program) program.textContent = "";
      return;
    }
    if (empty) empty.hidden = true;
    form.name.value = merchant.name || "";
    form.slug.value = merchant.slug || "";
    form.website.value = merchant.website_url || "";
    if (form.tracking) form.tracking.value = "";
    if (!program) return;
    var networkId = merchant.awin_program_id || "";
    program.textContent = networkId
      ? (lang === "en" ? "Programme " : "Programm ") + networkId + (merchant.awin_publisher_id ? (lang === "en" ? ", account " : ", Konto ") + merchant.awin_publisher_id : "")
      : (lang === "en" ? "No network link stored yet." : "Noch kein Netzwerk-Link gespeichert.");
  }

  function renderMerchantDirectory(merchants) {
    var directory = document.querySelector("[data-merchant-directory]");
    if (!directory) return;
    var query = merchantQuery();
    var visible = (merchants || []).filter(function (merchant) {
      return !query || String(merchant.name || "").toLocaleLowerCase(lang === "en" ? "en" : "de").indexOf(query) !== -1;
    });
    if (!visible.some(function (merchant) { return merchant.id === selectedMerchantId; })) {
      selectedMerchantId = visible.length ? visible[0].id : "";
    }
    directory.replaceChildren();
    if (!visible.length) {
      var empty = document.createElement("p");
      empty.className = "fine";
      empty.textContent = lang === "en" ? "No merchant matches." : "Kein Händler passt.";
      directory.appendChild(empty);
      showSelectedMerchant();
      return;
    }
    visible.forEach(function (merchant) {
      var button = document.createElement("button");
      button.type = "button";
      button.setAttribute("data-merchant-pick", merchant.id);
      var title = document.createElement("strong");
      title.textContent = merchant.name;
      var chips = document.createElement("span");
      chips.className = "merchant-chips";
      [
        [merchant.cashback_allowed, "Cashback"],
        [merchant.deal_referral_status === "approved", lang === "en" ? "Referral" : "Empfehlung"],
        [merchant.creator_campaign_allowed, "Creator"]
      ].forEach(function (item) {
        var chip = document.createElement("i");
        chip.className = item[0] ? "is-on" : "";
        chip.textContent = item[1];
        chips.appendChild(chip);
      });
      button.appendChild(title);
      button.appendChild(chips);
      button.addEventListener("click", function () {
        selectedMerchantId = merchant.id;
        showSelectedMerchant();
      });
      directory.appendChild(button);
    });
    showSelectedMerchant();
  }

  function loadMerchants() {
    var select = document.querySelector("[data-merchant-select]");
    if (!select) return;
    client().from("merchants").select("id,name,slug").order("name").then(function (result) {
      select.replaceChildren();
      setMetric("merchants", (result.data || []).length);
      (result.data || []).forEach(function (merchant) {
        var option = document.createElement("option");
        option.value = merchant.id;
        option.textContent = merchant.name;
        select.appendChild(option);
      });
    });
    var categorySelect = document.querySelector("[data-category-select]");
    if (categorySelect) {
      var expectedCategories = [
        { name: "Elektronik & Technik", slug: "elektronik-technik" },
        { name: "Gaming & Spiele", slug: "gaming-spiele" },
        { name: "Software & Streaming", slug: "software-streaming" },
        { name: "Medien & Unterhaltung", slug: "medien-unterhaltung" },
        { name: "Fashion & Accessoires", slug: "fashion-accessoires" },
        { name: "Wohnen, Haus & Garten", slug: "wohnen-haus-garten" },
        { name: "Drogerie & Beauty", slug: "drogerie-beauty" },
        { name: "Essen & Trinken", slug: "essen-trinken" },
        { name: "Baumarkt & Werkzeug", slug: "baumarkt-werkzeug" },
        { name: "Baby & Kind", slug: "baby-kind" },
        { name: "Spielzeug & Hobby", slug: "spielzeug-hobby" },
        { name: "Sport & Outdoor", slug: "sport-outdoor" },
        { name: "Reisen & Urlaub", slug: "reisen-urlaub" },
        { name: "Tierbedarf", slug: "tierbedarf" },
        { name: "Auto & Motorrad", slug: "auto-motorrad" },
        { name: "Handy & Internet", slug: "handy-internet" },
        { name: "Finanzen & Versicherungen", slug: "finanzen-versicherungen" },
        { name: "Verträge & Dienstleistungen", slug: "vertraege-dienstleistungen" },
        { name: "Tickets & Events", slug: "tickets-events" },
        { name: "Allgemein", slug: "allgemein" }
      ];
      client().from("deal_categories").upsert(expectedCategories, { onConflict: "slug" }).then(function () {
        return client().from("deal_categories").select("name,slug");
      }).then(function (result) {
        if (!result.data || !result.data.length) return;
        var current = categorySelect.value || "allgemein";
        var bySlug = {};
        result.data.forEach(function (category) { bySlug[category.slug] = category.name; });
        var groups = [
          ["Tech & Gaming", ["elektronik-technik", "gaming-spiele", "software-streaming", "medien-unterhaltung"]],
          ["Lifestyle & Home", ["fashion-accessoires", "wohnen-haus-garten", "drogerie-beauty", "essen-trinken", "baumarkt-werkzeug"]],
          ["Familie & Freizeit", ["baby-kind", "spielzeug-hobby", "sport-outdoor", "reisen-urlaub", "tierbedarf"]],
          ["Auto, Finanzen & Specials", ["auto-motorrad", "handy-internet", "finanzen-versicherungen", "vertraege-dienstleistungen", "tickets-events", "allgemein"]]
        ];
        var used = {};
        categorySelect.replaceChildren();
        groups.forEach(function (group) {
          var box = document.createElement("optgroup");
          box.label = group[0];
          group[1].forEach(function (slug) {
            if (!bySlug[slug]) return;
            used[slug] = true;
            var option = document.createElement("option");
            option.value = slug;
            option.textContent = bySlug[slug];
            box.appendChild(option);
          });
          if (box.children.length) categorySelect.appendChild(box);
        });
        Object.keys(bySlug).forEach(function (slug) {
          if (used[slug]) return;
          var option = document.createElement("option");
          option.value = slug;
          option.textContent = bySlug[slug];
          categorySelect.appendChild(option);
        });
        if ([].some.call(categorySelect.options, function (option) { return option.value === current; })) {
          categorySelect.value = current;
        }
      });
    }
  }

  function offerName(value) {
    if (value === "listing") return lang === "en" ? "Deal" : "Deal";
    if (value === "cashback") return "Cashback";
    if (value === "creator") return "Creator";
    return lang === "en" ? "Referral" : "Empfehlung";
  }

  function loadMerchantCapabilities() {
    var list = document.querySelector("[data-merchant-capabilities]");
    if (!list) return;
    var merchantColumns = "id,name,listing_allowed,cashback_allowed,referral_reward_allowed,general_referral_allowed,general_referral_status,deal_referral_status,creator_campaign_allowed,deal_creator_reward_allowed,approval_notes,logo_url";
    var profileColumns = ",slug,website_url,awin_program_id,awin_publisher_id";
    function merchantList(columns) {
      return client().from("merchants").select(columns).order("name");
    }
    merchantList(merchantColumns + profileColumns).then(function (result) {
      if (result.error) return merchantList(merchantColumns + ",slug,website_url");
      return result;
    }).then(function (result) {
      if (result.error) return merchantList(merchantColumns.replace(",logo_url", ""));
      return result;
    }).then(function (result) {
      list.replaceChildren();
      merchantRows = result.data || [];
      merchantRows.forEach(function (merchant) {
        var article = document.createElement("article");
        article.className = "card permission-board";
        article.setAttribute("data-merchant-id", merchant.id);
        var notes = document.createElement("textarea");
        notes.value = merchant.approval_notes || "";
        notes.maxLength = 500;
        var fields = [
          ["listing_allowed", lang === "en" ? "Normal deal" : "Normaler Deal", lang === "en" ? "Shown as a regular offer" : "Erscheint als normales Angebot"],
          ["cashback_allowed", "Cashback", lang === "en" ? "Buyer reward" : "Belohnung für den Käufer"],
          ["creator_campaign_allowed", "Creator", lang === "en" ? "Campaigns allowed" : "Kampagnen möglich"],
          ["deal_creator_reward_allowed", lang === "en" ? "Creator note" : "Ersteller-Beteiligung", lang === "en" ? "Remembered, not paid yet" : "Nur merken, noch keine Auszahlung"]
        ];
        var boxes = {};
        var switches = document.createElement("div");
        switches.className = "switch-grid";
        fields.forEach(function (field) {
          var label = document.createElement("label");
          label.className = "switch-card";
          var input = document.createElement("input");
          input.type = "checkbox";
          input.checked = !!merchant[field[0]];
          boxes[field[0]] = input;
          var toggle = document.createElement("i");
          toggle.className = "switch-ui";
          toggle.setAttribute("aria-hidden", "true");
          var text = document.createElement("span");
          var name = document.createElement("strong");
          name.textContent = field[1];
          var hint = document.createElement("small");
          hint.textContent = field[2];
          text.appendChild(name);
          text.appendChild(hint);
          label.appendChild(input);
          label.appendChild(toggle);
          label.appendChild(text);
          switches.appendChild(label);
        });
        article.appendChild(switches);
        var split = document.createElement("hr");
        split.className = "permission-split";
        article.appendChild(split);
        var statuses = ["unchecked", "requested", "approved", "rejected", "disabled"];
        var statusLabel = {
          unchecked: lang === "en" ? "Not checked" : "Ungeprüft",
          requested: lang === "en" ? "Requested" : "Angefragt",
          approved: lang === "en" ? "Approved" : "Genehmigt",
          rejected: lang === "en" ? "Rejected" : "Abgelehnt",
          disabled: lang === "en" ? "Disabled" : "Deaktiviert"
        };
        var statusGrid = document.createElement("div");
        statusGrid.className = "field-grid";
        function statusSelect(current, legend) {
          var label = document.createElement("label");
          label.className = "field-card";
          var caption = document.createElement("span");
          caption.textContent = legend;
          var select = document.createElement("select");
          statuses.forEach(function (value) {
            var option = document.createElement("option");
            option.value = value;
            option.textContent = statusLabel[value];
            if (value === current) option.selected = true;
            select.appendChild(option);
          });
          function paint() {
            label.classList.toggle("is-approved", select.value === "approved");
          }
          select.addEventListener("change", paint);
          label.appendChild(caption);
          label.appendChild(select);
          paint();
          statusGrid.appendChild(label);
          return select;
        }
        var generalStatus = statusSelect(merchant.general_referral_status || "unchecked", lang === "en" ? "General invite" : "Allgemeine Einladung");
        var dealStatus = statusSelect(merchant.deal_referral_status || (merchant.referral_reward_allowed ? "approved" : "unchecked"), lang === "en" ? "Deal referral" : "Deal-Empfehlung");
        article.appendChild(statusGrid);
        var noteField = document.createElement("label");
        noteField.className = "field-card";
        var noteCaption = document.createElement("span");
        noteCaption.textContent = lang === "en" ? "Internal note" : "Interne Notiz";
        noteField.appendChild(noteCaption);
        noteField.appendChild(notes);
        article.appendChild(noteField);
        var button = document.createElement("button");
        button.type = "button";
        button.className = "button button-primary";
        button.textContent = lang === "en" ? "Save permissions" : "Freigaben speichern";
        button.addEventListener("click", function () {
          client().rpc("set_merchant_capabilities", {
            p_merchant_id: merchant.id,
            p_listing_allowed: boxes.listing_allowed.checked,
            p_affiliate_tracking_allowed: boxes.listing_allowed.checked || boxes.cashback_allowed.checked || generalStatus.value === "approved" || dealStatus.value === "approved",
            p_cashback_allowed: boxes.cashback_allowed.checked,
            p_referral_reward_allowed: dealStatus.value === "approved",
            p_creator_campaign_allowed: boxes.creator_campaign_allowed.checked,
            p_deal_creator_reward_allowed: boxes.deal_creator_reward_allowed.checked,
            p_approval_notes: notes.value.trim() || null
          }).then(function (response) {
            if (response.error) {
              status(lang === "en" ? "Permissions were not saved." : "Die Freigaben wurden nicht gespeichert.", true);
              return null;
            }
            return client().rpc("set_referral_permissions", {
              p_merchant_id: merchant.id,
              p_general_status: generalStatus.value,
              p_deal_status: dealStatus.value
            });
          }).then(function (response) {
            if (!response) return;
            status(response.error ? (lang === "en" ? "Permissions were not saved." : "Die Freigaben wurden nicht gespeichert.") : (lang === "en" ? "Permissions saved." : "Freigaben gespeichert."), !!response.error);
            if (!response.error) loadMerchantCapabilities();
          });
        });
        article.appendChild(button);
        list.appendChild(article);
      });
      renderMerchantDirectory(merchantRows);
    });
  }

  function percentToBps(value) {
    var text = String(value || "").trim().replace(",", ".");
    if (!text) return null;
    var number = Number(text);
    if (!isFinite(number) || number < 0 || number > 100) return null;
    return Math.round(number * 100);
  }

  function bpsToPercent(value) {
    var number = Number(value);
    if (!isFinite(number)) return "";
    return String(number / 100).replace(".", ",");
  }

  function loadMerchantCommission() {
    var list = document.querySelector("[data-merchant-commission]");
    if (!list || !client()) return;
    Promise.all([
      client().from("merchants").select("id,name,awin_program_id").order("name"),
      client().from("merchant_commission_terms").select("merchant_id,affiliate_network,program_id,commission_rate_bps,rate_basis,buyer_share_bps,referral_share_bps,platform_share_bps,active,notes"),
      client().from("merchant_commission_overrides").select("id,merchant_id,priority,condition_kind,category_slug,commission_rate_bps").order("priority", { ascending: false }),
      client().from("deal_categories").select("name,slug").order("name")
    ]).then(function (results) {
      if (results[0].error || results[1].error || results[2].error) {
        status(lang === "en" ? "Commission terms could not be loaded." : "Die Provisionen konnten nicht geladen werden.", true);
        return;
      }
      var terms = {};
      (results[1].data || []).forEach(function (row) { terms[row.merchant_id] = row; });
      var overrides = results[2].data || [];
      var categoryNames = {};
      (results[3].data || []).forEach(function (category) { categoryNames[category.slug] = category.name; });
      list.replaceChildren();
      (results[0].data || []).forEach(function (merchant) {
        var saved = terms[merchant.id] || {};
        var article = document.createElement("article");
        article.className = "card commission-board";
        article.setAttribute("data-merchant-id", merchant.id);
        var sourceGrid = document.createElement("div");
        sourceGrid.className = "field-grid";
        var shareGrid = document.createElement("div");
        shareGrid.className = "field-grid is-shares";
        function field(labelText, value, target) {
          var label = document.createElement("label");
          label.className = "field-card";
          var caption = document.createElement("span");
          caption.textContent = labelText;
          var input = document.createElement("input");
          input.value = value || "";
          label.appendChild(caption);
          label.appendChild(input);
          target.appendChild(label);
          return input;
        }
        var network = field(lang === "en" ? "Network" : "Netzwerk", saved.affiliate_network || (merchant.awin_program_id ? "awin" : ""), sourceGrid);
        var program = field(lang === "en" ? "Programme ID" : "Programm-ID", saved.program_id || merchant.awin_program_id, sourceGrid);
        var rate = field(lang === "en" ? "Commission %" : "Provision %", saved.commission_rate_bps == null ? "" : bpsToPercent(saved.commission_rate_bps), sourceGrid);
        var rateCaption = rate.parentElement.querySelector("span");
        var basisLabel = document.createElement("label");
        basisLabel.className = "field-card";
        var basisCaption = document.createElement("span");
        basisCaption.textContent = lang === "en" ? "Basis" : "Grundlage";
        basisLabel.appendChild(basisCaption);
        var basis = document.createElement("select");
        [["gross", lang === "en" ? "Gross" : "Brutto"], ["net", "Netto"]].forEach(function (choice) {
          var option = document.createElement("option");
          option.value = choice[0];
          option.textContent = choice[1];
          if ((saved.rate_basis || "gross") === choice[0]) option.selected = true;
          basis.appendChild(option);
        });
        basisLabel.appendChild(basis);
        sourceGrid.appendChild(basisLabel);
        var scopeLabel = document.createElement("label");
        scopeLabel.className = "field-card";
        var scopeCaption = document.createElement("span");
        scopeCaption.textContent = lang === "en" ? "Applies to" : "Gilt für";
        var scope = document.createElement("select");
        [["all", lang === "en" ? "All products" : "Alle Produkte"], ["category", lang === "en" ? "By category" : "Nach Kategorie"]].forEach(function (choice) {
          var option = document.createElement("option");
          option.value = choice[0];
          option.textContent = choice[1];
          scope.appendChild(option);
        });
        scopeLabel.appendChild(scopeCaption);
        scopeLabel.appendChild(scope);
        sourceGrid.appendChild(scopeLabel);
        article.appendChild(sourceGrid);
        var buyer = field(lang === "en" ? "Buyer %" : "Käufer %", bpsToPercent(saved.buyer_share_bps == null ? 3500 : saved.buyer_share_bps), shareGrid);
        var referral = field(lang === "en" ? "Referral %" : "Empfehlung %", bpsToPercent(saved.referral_share_bps == null ? 1500 : saved.referral_share_bps), shareGrid);
        var platform = field("BunDeal %", bpsToPercent(saved.platform_share_bps == null ? 5000 : saved.platform_share_bps), shareGrid);
        article.appendChild(shareGrid);
        var meter = document.createElement("div");
        meter.className = "share-meter";
        meter.setAttribute("aria-hidden", "true");
        var buyerBar = document.createElement("i");
        buyerBar.className = "is-buyer";
        var referralBar = document.createElement("i");
        referralBar.className = "is-referral";
        var platformBar = document.createElement("i");
        platformBar.className = "is-platform";
        meter.appendChild(buyerBar);
        meter.appendChild(referralBar);
        meter.appendChild(platformBar);
        var sum = document.createElement("p");
        sum.className = "share-summary";
        article.appendChild(meter);
        article.appendChild(sum);
        var activeLabel = document.createElement("label");
        activeLabel.className = "switch-card";
        var active = document.createElement("input");
        active.type = "checkbox";
        active.checked = !!saved.merchant_id && saved.active !== false;
        var activeToggle = document.createElement("i");
        activeToggle.className = "switch-ui";
        activeToggle.setAttribute("aria-hidden", "true");
        var activeText = document.createElement("span");
        var activeName = document.createElement("strong");
        activeName.textContent = lang === "en" ? "Commission active" : "Provision aktiv";
        var activeHint = document.createElement("small");
        activeHint.textContent = lang === "en" ? "Used for future estimates" : "Gilt für spätere Schätzungen";
        activeText.appendChild(activeName);
        activeText.appendChild(activeHint);
        activeLabel.appendChild(active);
        activeLabel.appendChild(activeToggle);
        activeLabel.appendChild(activeText);
        article.appendChild(activeLabel);
        var noteField = document.createElement("label");
        noteField.className = "field-card";
        var noteCaption = document.createElement("span");
        noteCaption.textContent = lang === "en" ? "Internal note" : "Interne Notiz";
        var notes = document.createElement("textarea");
        notes.maxLength = 500;
        notes.value = saved.notes || "";
        noteField.appendChild(noteCaption);
        noteField.appendChild(notes);
        article.appendChild(noteField);
        function showSum() {
          var parts = [percentToBps(buyer.value), percentToBps(referral.value), percentToBps(platform.value)];
          if (parts.some(function (part) { return part === null; })) {
            sum.textContent = lang === "en" ? "Enter shares from 0 to 100." : "Anteile von 0 bis 100 eintragen.";
            return false;
          }
          var total = parts[0] + parts[1] + parts[2];
          var left = 10000 - total;
          var scale = Math.max(total, 10000);
          buyerBar.style.width = (parts[0] / scale * 100) + "%";
          referralBar.style.width = (parts[1] / scale * 100) + "%";
          platformBar.style.width = (parts[2] / scale * 100) + "%";
          sum.textContent = (lang === "en" ? "Together " : "Zusammen ") + bpsToPercent(total) + " %. " + (left < 0
            ? (lang === "en" ? "That is over 100%." : "Das liegt über 100 %.")
            : (lang === "en" ? "Unassigned " : "Nicht zugeordnet ") + bpsToPercent(left) + (lang === "en" ? "% stays with BunDeal." : " % bleiben bei BunDeal."));
          sum.className = left < 0 ? "share-summary is-over" : "share-summary";
          return left >= 0;
        }
        [buyer, referral, platform].forEach(function (input) {
          input.addEventListener("input", showSum);
        });
        showSum();
        var save = document.createElement("button");
        save.type = "button";
        save.className = "button button-primary";
        save.textContent = lang === "en" ? "Save commission" : "Provision speichern";
        save.addEventListener("click", function () {
          if (!showSum()) {
            status(lang === "en" ? "The shares are over 100%." : "Die Anteile liegen über 100 %.", true);
            return;
          }
          var rateBps = percentToBps(rate.value);
          if (rateBps === null) {
            status(lang === "en" ? "The commission rate is missing." : "Der Provisionssatz fehlt.", true);
            return;
          }
          client().rpc("set_merchant_commission", {
            p_merchant_id: merchant.id,
            p_network: network.value.trim(),
            p_program_id: program.value.trim(),
            p_rate_bps: rateBps,
            p_basis: basis.value,
            p_buyer_bps: percentToBps(buyer.value),
            p_referral_bps: percentToBps(referral.value),
            p_platform_bps: percentToBps(platform.value),
            p_active: active.checked,
            p_notes: notes.value.trim() || null
          }).then(function (response) {
            status(response.error ? (lang === "en" ? "Commission was not saved." : "Die Provision wurde nicht gespeichert.") : (lang === "en" ? "Commission saved." : "Provision gespeichert."), !!response.error);
            if (!response.error) loadMerchantCommission();
          });
        });
        article.appendChild(save);
        var categoryRates = overrides.filter(function (row) {
          return row.merchant_id === merchant.id && row.condition_kind === "category";
        });
        if (categoryRates.length) scope.value = "category";
        var categoryBox = document.createElement("div");
        categoryBox.className = "category-rates";
        var categoryTitle = document.createElement("h4");
        categoryTitle.textContent = lang === "en" ? "Commission by category" : "Provision nach Kategorie";
        categoryBox.appendChild(categoryTitle);
        var categoryHint = document.createElement("p");
        categoryHint.className = "fine";
        categoryHint.textContent = lang === "en"
          ? "Categories without their own rate use the rate for the other products."
          : "Kategorien ohne eigenen Satz nutzen den Satz der übrigen Produkte.";
        categoryBox.appendChild(categoryHint);
        var categoryList = document.createElement("div");
        categoryList.className = "rule-list";
        categoryRates.forEach(function (row) {
          var line = document.createElement("div");
          line.className = "rule-row";
          var text = document.createElement("span");
          text.textContent = (categoryNames[row.category_slug] || row.category_slug) + " · " + bpsToPercent(row.commission_rate_bps) + " %";
          var remove = document.createElement("button");
          remove.type = "button";
          remove.className = "button button-secondary";
          remove.textContent = lang === "en" ? "Remove" : "Entfernen";
          remove.addEventListener("click", function () {
            client().rpc("delete_commission_override", { p_override_id: row.id }).then(function (response) {
              status(response.error ? (lang === "en" ? "The rate was not removed." : "Der Satz wurde nicht entfernt.") : (lang === "en" ? "Rate removed." : "Satz entfernt."), !!response.error);
              if (!response.error) loadMerchantCommission();
            });
          });
          line.appendChild(text);
          line.appendChild(remove);
          categoryList.appendChild(line);
        });
        categoryBox.appendChild(categoryList);
        var categoryPick = document.createElement("select");
        var emptyOption = document.createElement("option");
        emptyOption.value = "";
        emptyOption.textContent = lang === "en" ? "Category" : "Kategorie";
        categoryPick.appendChild(emptyOption);
        Object.keys(categoryNames).sort(function (a, b) {
          return categoryNames[a].localeCompare(categoryNames[b], lang === "en" ? "en" : "de");
        }).forEach(function (slug) {
          if (categoryRates.some(function (row) { return row.category_slug === slug; })) return;
          var option = document.createElement("option");
          option.value = slug;
          option.textContent = categoryNames[slug];
          categoryPick.appendChild(option);
        });
        var categoryRate = document.createElement("input");
        categoryRate.inputMode = "decimal";
        categoryRate.placeholder = lang === "en" ? "Rate %" : "Satz %";
        var addCategory = document.createElement("button");
        addCategory.type = "button";
        addCategory.className = "button button-secondary";
        addCategory.textContent = lang === "en" ? "Add commission" : "Provision hinzufügen";
        addCategory.addEventListener("click", function () {
          var ruleBps = percentToBps(categoryRate.value);
          if (!categoryPick.value || ruleBps === null) {
            status(lang === "en" ? "Choose a category and a rate." : "Kategorie und Satz fehlen.", true);
            return;
          }
          var taken = overrides.some(function (row) {
            return row.merchant_id === merchant.id && Number(row.priority) > 0;
          });
          var priorityNumber = 1;
          overrides.forEach(function (row) {
            if (row.merchant_id === merchant.id && Number(row.priority) >= priorityNumber) priorityNumber = Number(row.priority) + 1;
          });
          if (!taken) priorityNumber = 10;
          if (priorityNumber > 100) {
            status(lang === "en" ? "No free slot for another category." : "Für eine weitere Kategorie ist kein Platz mehr.", true);
            return;
          }
          client().rpc("save_commission_override", {
            p_merchant_id: merchant.id,
            p_priority: priorityNumber,
            p_kind: "category",
            p_category_slug: categoryPick.value,
            p_rate_bps: ruleBps,
            p_notes: null
          }).then(function (response) {
            status(response.error ? (lang === "en" ? "The rate was not saved." : "Der Satz wurde nicht gespeichert.") : (lang === "en" ? "Rate saved." : "Satz gespeichert."), !!response.error);
            if (!response.error) loadMerchantCommission();
          });
        });
        var categoryAdd = document.createElement("div");
        categoryAdd.className = "category-rate-add";
        categoryAdd.appendChild(categoryPick);
        categoryAdd.appendChild(categoryRate);
        categoryAdd.appendChild(addCategory);
        categoryBox.appendChild(categoryAdd);
        article.appendChild(categoryBox);
        function paintScope() {
          var perCategory = scope.value === "category";
          categoryBox.hidden = !perCategory;
          if (rateCaption) {
            rateCaption.textContent = perCategory
              ? (lang === "en" ? "Other products %" : "Übrige Produkte %")
              : (lang === "en" ? "Commission %" : "Provision %");
          }
        }
        scope.addEventListener("change", paintScope);
        paintScope();
        list.appendChild(article);
      });
      showSelectedMerchant();
    });
  }

  function shopUrl(value) {
    var raw = value || "";
    try {
      var parsed = new URL(raw);
      var host = parsed.hostname.replace(/^www\./, "");
      if (host === "awin1.com") {
        var product = parsed.searchParams.get("ued");
        if (product && /^https:\/\//.test(product)) return product;
      }
    } catch (error) {}
    return raw;
  }

  function syncDealAccount(form) {
    form = form || document.querySelector("[data-deal-form]");
    if (!form || !form.network) return;
    var awin = form.network.value.trim().toLowerCase() === "awin";
    var accountField = form.querySelector("[data-account-field]");
    if (accountField) accountField.hidden = awin;
    if (form.account) form.account.required = !awin;
  }

  function setDealEditorMode(id) {
    editingDealId = id || null;
    var form = document.querySelector("[data-deal-form]");
    if (!form) return;
    var title = form.querySelector("[data-deal-form-title]");
    var submit = form.querySelector("[data-deal-submit]");
    var cancel = form.querySelector("[data-deal-cancel]");
    var editing = !!editingDealId;
    if (title) title.textContent = editing ? (lang === "en" ? "Edit deal" : "Deal ändern") : (lang === "en" ? "Publish deal" : "Deal veröffentlichen");
    if (submit) submit.textContent = editing ? (lang === "en" ? "Save changes" : "Änderungen speichern") : (lang === "en" ? "Publish" : "Veröffentlichen");
    if (cancel) cancel.hidden = !editing;
  }

  function openDealEditor(id) {
    client().from("deals").select("id,slug,title,description,product_image_url,gallery_urls,merchant_id,current_price_cents,original_price_cents,shipping_cents,offer_mode,deal_categories(slug)").eq("id", id).maybeSingle().then(function (result) {
      if (result.error) {
        return client().from("deals").select("id,slug,title,description,product_image_url,merchant_id,current_price_cents,original_price_cents,shipping_cents,offer_mode,deal_categories(slug)").eq("id", id).maybeSingle();
      }
      return result;
    }).then(function (result) {
      var row = result && result.data;
      var form = document.querySelector("[data-deal-form]");
      if (result.error || !row || !form) {
        status(lang === "en" ? "The deal could not be opened." : "Der Deal konnte nicht geöffnet werden.", true);
        return;
      }
      var categoryRow = row.deal_categories;
      var category = categoryRow && (categoryRow.slug || (categoryRow[0] && categoryRow[0].slug));
      setDealEditorMode(row.id);
      form.merchant_id.value = row.merchant_id;
      form.slug.value = row.slug || "";
      form.title.value = row.title || "";
      form.price.value = row.current_price_cents == null ? "" : String(row.current_price_cents);
      var shipNumber = row.shipping_cents == null || row.shipping_cents === "" ? null : Number(row.shipping_cents);
      if (form.free_shipping) form.free_shipping.checked = shipNumber === 0;
      form.shipping.value = shipNumber == null || shipNumber === 0 ? "" : String(shipNumber);
      form.original_price.value = row.original_price_cents == null ? "" : String(row.original_price_cents);
      var photos = Array.isArray(row.gallery_urls) && row.gallery_urls.length ? row.gallery_urls : (row.product_image_url ? [row.product_image_url] : []);
      paintGallery(form, photos);
      form.offer_mode.value = row.offer_mode || "listing";
      form.product_url.value = "";
      form.network.value = "awin";
      form.parameter.value = "clickref";
      if (form.account) form.account.value = "3162451";
      syncDealAccount(form);
      if (category && [].some.call(form.category_slug.options, function (option) { return option.value === category; })) {
        form.category_slug.value = category;
      }
      var editor = form.querySelector("[data-rich-text] .rich-editor");
      if (editor && window.bundealUtils && window.bundealUtils.formatDescription) {
        editor.innerHTML = window.bundealUtils.formatDescription(row.description || "").html;
      }
      showAdminTab("deals");
      showLocalTab("data-deals-tab", "data-deals-panel", "publish", "publish");
      form.scrollIntoView({ behavior: "smooth", block: "start" });
      client().from("affiliate_links").select("affiliate_url,tracking_configuration,affiliate_accounts(network,account_reference)").eq("deal_id", row.id).eq("active", true).maybeSingle().then(function (linkResult) {
        if (!linkResult || linkResult.error || !linkResult.data || editingDealId !== row.id) return;
        var link = linkResult.data;
        var accountRow = link.affiliate_accounts;
        if (Array.isArray(accountRow)) accountRow = accountRow[0];
        form.product_url.value = shopUrl(link.affiliate_url);
        form.network.value = accountRow && accountRow.network ? accountRow.network : "awin";
        form.parameter.value = link.tracking_configuration && link.tracking_configuration.parameter ? link.tracking_configuration.parameter : "clickref";
        if (form.account) form.account.value = accountRow && accountRow.account_reference ? accountRow.account_reference : "3162451";
        syncDealAccount(form);
      });
    });
  }

  function loadOfferModes() {
    var list = document.querySelector("[data-offer-modes]");
    if (!list) return;
    client().from("deals").select("id,title,offer_mode").eq("status", "published").order("title").then(function (result) {
      list.replaceChildren();
      if (!result.data || !result.data.length) {
        var empty = document.createElement("p");
        empty.textContent = lang === "en" ? "No published deal." : "Kein veröffentlichtes Angebot.";
        list.appendChild(empty);
        return;
      }
      result.data.forEach(function (row) {
        var article = document.createElement("article");
        article.className = "card deal-card is-" + (row.offer_mode || "referral");
        var title = document.createElement("h3");
        title.textContent = row.title;
        article.appendChild(title);
        var current = document.createElement("p");
        current.className = "offer-pill is-" + (row.offer_mode || "referral");
        current.textContent = offerName(row.offer_mode);
        article.appendChild(current);
        var edit = document.createElement("button");
        edit.type = "button";
        edit.className = "button button-secondary";
        edit.textContent = lang === "en" ? "Edit" : "Bearbeiten";
        edit.addEventListener("click", function () { openDealEditor(row.id); });
        article.appendChild(edit);
        list.appendChild(article);
      });
    });
  }

  function loadSubmissions() {
    var list = document.querySelector("[data-submission-list]");
    if (!list) return;
    client().from("deal_submissions").select("id,proposed_title,proposed_url,proposed_price_cents,currency,submission_status").eq("submission_status", "pending").then(function (result) {
      list.replaceChildren();
      setMetric("submissions", (result.data || []).length);
      (result.data || []).forEach(function (row) {
        var article = document.createElement("article");
        article.className = "card";
        var title = document.createElement("h3");
        title.textContent = row.proposed_title;
        var url = document.createElement("p");
        url.textContent = row.proposed_url;
        var mode = document.createElement("select");
        mode.innerHTML = lang === "en"
          ? "<option value=\"listing\" selected>Deal</option><option value=\"cashback\">Cashback</option><option value=\"referral\">Referral</option><option value=\"creator\">Creator</option>"
          : "<option value=\"listing\" selected>Deal</option><option value=\"cashback\">Cashback</option><option value=\"referral\">Empfehlung</option><option value=\"creator\">Creator</option>";
        var approve = document.createElement("button");
        approve.type = "button";
        approve.className = "button button-primary";
        approve.textContent = lang === "en" ? "Approve" : "Freigeben";
        approve.addEventListener("click", function () {
          var slug = window.prompt(lang === "en" ? "Deal slug" : "Deal-Slug");
          var merchant = document.querySelector("[data-merchant-select]").value;
          if (!slug || !merchant) return;
          confirmAction(
            lang === "en" ? "Publish suggestion" : "Vorschlag veröffentlichen",
            (lang === "en" ? "Publish this suggestion immediately as " : "Diesen Vorschlag jetzt als ") + offerName(mode.value) + (lang === "en" ? "?" : " veröffentlichen?"),
            lang === "en" ? "Publish" : "Veröffentlichen"
          ).then(function (confirmed) {
            if (!confirmed) return;
            return client().rpc("review_deal_submission", {
              p_submission_id: row.id,
              p_decision: "approved",
              p_comment: null,
              p_merchant_id: merchant,
              p_slug: slug,
              p_price_cents: row.proposed_price_cents,
              p_currency: row.currency || "EUR",
              p_offer_mode: mode.value
            });
          }).then(function (response) {
            if (!response) return;
            status(response.error ? (lang === "en" ? "Review failed." : "Die Prüfung ist fehlgeschlagen.") : (lang === "en" ? "Suggestion published." : "Vorschlag veröffentlicht."), !!response.error);
            if (!response.error) {
              loadSubmissions();
              loadMerchants();
              loadOfferModes();
            }
          });
        });
        var reject = document.createElement("button");
        reject.type = "button";
        reject.className = "button button-secondary";
        reject.textContent = lang === "en" ? "Reject" : "Ablehnen";
        reject.addEventListener("click", function () {
          confirmAction(
            lang === "en" ? "Reject suggestion" : "Vorschlag ablehnen",
            lang === "en" ? "Reject this suggestion? It will leave the open queue." : "Diesen Vorschlag ablehnen? Er verschwindet danach aus der offenen Liste.",
            lang === "en" ? "Reject" : "Ablehnen"
          ).then(function (confirmed) {
            if (!confirmed) return;
            return client().rpc("review_deal_submission", {
              p_submission_id: row.id,
              p_decision: "rejected",
              p_comment: null
            });
          }).then(function (response) {
            if (response) loadSubmissions();
          });
        });
        article.appendChild(title);
        article.appendChild(url);
        article.appendChild(mode);
        article.appendChild(approve);
        article.appendChild(reject);
        list.appendChild(article);
      });
    });
  }

  function euros(cents) {
    return (Number(cents) / 100).toFixed(2).replace(".", ",") + "\u00a0€";
  }

  function loadCashback() {
    var current = document.querySelector("[data-cashback-current]");
    var recent = document.querySelector("[data-cashback-recent]");
    if (!current || !recent) return;
    client().rpc("cashback_admin_snapshot").then(function (result) {
      current.replaceChildren();
      recent.replaceChildren();
      if (result.error || !result.data) {
        status(lang === "en" ? "Cashback overview failed." : "Die Cashback-Übersicht ist fehlgeschlagen.", true);
        return;
      }
      var snapshot = result.data;
      var lines = [
        ["Regel", snapshot.rule.version + " · " + snapshot.rule.basic + " / " + snapshot.rule.referral + " / " + (snapshot.rule.creator || 0) + " / " + snapshot.rule.platform],
        ["Freigabe", snapshot.policy.version + " · " + snapshot.policy.release_delay_days + (lang === "en" ? " days" : " Tage")],
        ["Gemeinschaftsanteil", snapshot.policy.community_treatment],
        ["Währung", snapshot.policy.currency],
        ["Abweichungen", String(snapshot.reconciliation_failures)],
        ["Vorgemerkt, Simulation", String(snapshot.pending_entries)]
      ];
      lines.forEach(function (pair) {
        var term = document.createElement("dt");
        term.textContent = pair[0];
        var value = document.createElement("dd");
        value.textContent = pair[1];
        current.appendChild(term);
        current.appendChild(value);
      });
      (snapshot.recent || []).forEach(function (row) {
        var article = document.createElement("article");
        article.className = "card";
        var title = document.createElement("h3");
        title.textContent = row.external_transaction_id + " · " + row.environment;
        var body = document.createElement("p");
        body.textContent = euros(row.gross_commission_cents)
          + " → " + euros(row.basic_cashback_cents)
          + " / " + euros(row.referral_bonus_cents)
          + " / " + euros(row.unassigned_community_cents)
          + " / " + euros(row.creator_share_cents || 0)
          + " / " + euros(row.bundeal_revenue_cents)
          + (row.rounding_adjustment_cents ? " · Rundung " + euros(row.rounding_adjustment_cents) : "");
        article.appendChild(title);
        article.appendChild(body);
        recent.appendChild(article);
      });
    });
  }

  function loadCreatorApplications() {
    var list = document.querySelector("[data-creator-applications]");
    if (!list) return;
    client().rpc("creator_application_admin_snapshot").then(function (result) {
      list.replaceChildren();
      if (result.error || !Array.isArray(result.data)) return;
      var pending = result.data.filter(function (row) { return row.status === "pending"; });
      setMetric("creators", pending.length);
      if (!pending.length) {
        var empty = document.createElement("p");
        empty.textContent = lang === "en" ? "No open creator request." : "Kein offener Creator-Antrag.";
        list.appendChild(empty);
        return;
      }
      pending.forEach(function (row) {
        var article = document.createElement("article");
        article.className = "card";
        var title = document.createElement("h3");
        title.textContent = (row.display_name || row.username) + " · " + row.username;
        var body = document.createElement("p");
        body.textContent = row.channel_note;
        var actions = document.createElement("div");
        actions.className = "button-row";
        var approve = document.createElement("button");
        approve.type = "button";
        approve.className = "button button-primary";
        approve.textContent = lang === "en" ? "Confirm role" : "Rolle bestätigen";
        var reject = document.createElement("button");
        reject.type = "button";
        reject.className = "button button-secondary";
        reject.textContent = lang === "en" ? "Reject" : "Ablehnen";
        function review(enabled) {
          confirmAction(
            enabled ? (lang === "en" ? "Confirm creator role" : "Creator-Rolle bestätigen") : (lang === "en" ? "Reject creator request" : "Creator-Antrag ablehnen"),
            enabled
              ? (lang === "en" ? "Grant the creator role to this account?" : "Diesem Konto die Creator-Rolle geben?")
              : (lang === "en" ? "Reject this creator request?" : "Diesen Creator-Antrag ablehnen?"),
            enabled ? (lang === "en" ? "Grant role" : "Rolle geben") : (lang === "en" ? "Reject" : "Ablehnen")
          ).then(function (confirmed) {
            if (!confirmed) return;
            return client().rpc("review_creator_application", {
              p_application_id: row.id,
              p_approve: enabled
            });
          }).then(function (reviewResult) {
            if (!reviewResult) return;
            status(reviewResult.error
              ? (lang === "en" ? "The request was not reviewed." : "Der Antrag wurde nicht geprüft.")
              : (enabled
                ? (lang === "en" ? "Creator role confirmed." : "Creator-Rolle bestätigt.")
                : (lang === "en" ? "Request rejected." : "Antrag abgelehnt.")), !!reviewResult.error);
            if (!reviewResult.error) loadCreatorApplications();
          });
        }
        approve.addEventListener("click", function () { review(true); });
        reject.addEventListener("click", function () { review(false); });
        actions.appendChild(approve);
        actions.appendChild(reject);
        article.appendChild(title);
        article.appendChild(body);
        article.appendChild(actions);
        list.appendChild(article);
      });
    });
  }

  function loadCreatorAdmin() {
    var list = document.querySelector("[data-creator-admin]");
    if (!list) return;
    client().rpc("creator_admin_snapshot").then(function (result) {
      list.replaceChildren();
      if (result.error || !Array.isArray(result.data)) return;
      result.data.forEach(function (row) {
        var article = document.createElement("article");
        article.className = "card";
        var title = document.createElement("h3");
        title.textContent = row.creator_name + " · " + row.deal_title;
        var body = document.createElement("p");
        body.textContent = row.public_code + " · " + row.status
          + " · Simulation " + euros(row.simulation_creator_cents)
          + " · Live " + euros(row.live_creator_cents);
        article.appendChild(title);
        article.appendChild(body);
        if (row.status === "active") {
          var end = document.createElement("button");
          end.type = "button";
          end.className = "button button-secondary";
          end.textContent = lang === "en" ? "End campaign" : "Kampagne beenden";
          end.addEventListener("click", function () {
            confirmAction(
              lang === "en" ? "End campaign" : "Kampagne beenden",
              (lang === "en" ? "End campaign " : "Kampagne ") + row.public_code + (lang === "en" ? "?" : " beenden?"),
              lang === "en" ? "End campaign" : "Kampagne beenden"
            ).then(function (confirmed) {
              if (!confirmed) return;
              return client().rpc("end_creator_campaign", { p_public_code: row.public_code });
            }).then(function (response) {
              if (response) loadCreatorAdmin();
            });
          });
          article.appendChild(end);
        }
        list.appendChild(article);
      });
    });
  }

  function stamp(value) {
    if (!value) return "";
    var date = new Date(value);
    if (isNaN(date.getTime())) return "";
    return date.toLocaleDateString(lang === "en" ? "en-GB" : "de-DE", { day: "2-digit", month: "short", year: "numeric" });
  }

  function fillCards(selector, rows, render) {
    var list = document.querySelector(selector);
    if (!list) return;
    list.replaceChildren();
    if (!rows.length) {
      var empty = document.createElement("p");
      empty.textContent = lang === "en" ? "Nothing here yet." : "Noch kein Eintrag.";
      list.appendChild(empty);
      return;
    }
    rows.forEach(function (row) {
      list.appendChild(render(row));
    });
  }

  function loadImportRuns() {
    var list = document.querySelector("[data-import-runs]");
    if (!list) return;
    client().from("import_runs").select("environment,status,row_count,ready_count,inserted_count,duplicate_count,unattributed_count,invalid_count,created_at").order("created_at", { ascending: false }).limit(8).then(function (result) {
      fillCards("[data-import-runs]", result.data || [], function (row) {
        var article = document.createElement("article");
        article.className = "card";
        var title = document.createElement("h3");
        title.textContent = row.status + " · " + row.environment;
        var body = document.createElement("p");
        body.textContent = (lang === "en" ? "Rows " : "Zeilen ") + row.row_count
          + (lang === "en" ? " · stored " : " · gespeichert ") + row.inserted_count
          + (lang === "en" ? " · unmatched " : " · ohne Klick ") + row.unattributed_count
          + (lang === "en" ? " · invalid " : " · ungültig ") + row.invalid_count
          + " · " + stamp(row.created_at);
        article.appendChild(title);
        article.appendChild(body);
        return article;
      });
    });
  }

  function loadPayoutMarkers() {
    var list = document.querySelector("[data-payout-markers]");
    if (!list) return;
    client().from("payout_markers").select("environment,amount_cents,reference_note,created_at").order("created_at", { ascending: false }).limit(8).then(function (result) {
      var rows = result.data || [];
      list.replaceChildren();
      if (!rows.length) {
        var empty = document.createElement("p");
        empty.textContent = lang === "en" ? "No payout recorded. Nothing is transferred from here." : "Keine Auszahlung erfasst. Von hier wird nichts überwiesen.";
        list.appendChild(empty);
        return;
      }
      rows.forEach(function (row) {
        var article = document.createElement("article");
        article.className = "card";
        var title = document.createElement("h3");
        title.textContent = row.environment + " · " + euros(row.amount_cents);
        var body = document.createElement("p");
        body.textContent = row.reference_note + " · " + stamp(row.created_at);
        article.appendChild(title);
        article.appendChild(body);
        list.appendChild(article);
      });
    });
  }

  function loadCommunityQueue() {
    var list = document.querySelector("[data-community-queue]");
    if (!list || !client()) return;
    client().rpc("community_queue").then(function (result) {
      var rows = result.data || [];
      setMetric("comments", rows.length);
      list.replaceChildren();
      if (!rows.length) {
        var empty = document.createElement("p");
        empty.textContent = lang === "en" ? "No comment is waiting." : "Kein Kommentar wartet.";
        list.appendChild(empty);
        return;
      }
      rows.forEach(function (row) {
        var article = document.createElement("article");
        article.className = "card";
        var title = document.createElement("h3");
        title.textContent = row.deal_title + " · " + row.status;
        var author = document.createElement("p");
        author.textContent = row.author || "";
        var body = document.createElement("p");
        body.textContent = row.body || "";
        var button = document.createElement("button");
        button.type = "button";
        button.className = "button button-secondary";
        var next = row.status === "hidden" ? "visible" : "hidden";
        button.textContent = next === "hidden"
          ? (lang === "en" ? "Hide" : "Ausblenden")
          : (lang === "en" ? "Show again" : "Wieder zeigen");
        button.addEventListener("click", function () {
          client().rpc("moderate_deal_comment", { p_comment_id: row.id, p_status: next }).then(function (response) {
            status(response.error ? (lang === "en" ? "The comment was not changed." : "Der Kommentar wurde nicht geändert.") : (lang === "en" ? "Comment updated." : "Kommentar geändert."), !!response.error);
            if (!response.error) loadCommunityQueue();
          });
        });
        article.appendChild(title);
        article.appendChild(author);
        article.appendChild(body);
        article.appendChild(button);
        list.appendChild(article);
      });
    });
  }

  function loadOperations() {
    if (!document.querySelector("[data-admin-rounds]")) return;
    client().rpc("admin_operations_snapshot").then(function (result) {
      if (result.error || !result.data) {
        status(lang === "en" ? "The operations view could not be loaded." : "Die Betriebsansicht konnte nicht geladen werden.", true);
        return;
      }
      var data = result.data;
      setMetric("rounds", (data.rounds || []).length);
      setMetric("risks", (data.risks || []).filter(function (row) { return row.status === "open"; }).length);
      fillCards("[data-admin-rounds]", data.rounds || [], function (row) {
        var article = document.createElement("article");
        article.className = "card";
        var title = document.createElement("h3");
        title.textContent = row.deal_title + " · " + row.environment;
        var body = document.createElement("p");
        body.textContent = stamp(row.period_start) + " – " + stamp(row.period_end);
        var button = document.createElement("button");
        button.type = "button";
        button.className = "button button-secondary";
        button.textContent = lang === "en" ? "Close round" : "Runde schließen";
        button.addEventListener("click", function () {
          confirmAction(
            lang === "en" ? "Close monthly round" : "Monatsrunde schließen",
            lang === "en"
              ? "Close this month? New purchases in this month can no longer be assigned. No payout is sent."
              : "Diese Monatsrunde schließen? Neue Käufe können diesem Monat danach nicht mehr zugeordnet werden. Eine Auszahlung wird nicht ausgelöst.",
            lang === "en" ? "Close round" : "Runde schließen"
          ).then(function (confirmed) {
            if (!confirmed) return;
            return client().rpc("close_deal_round", { p_round_id: row.id });
          }).then(function (response) {
            if (!response) return;
            status(response.error ? (lang === "en" ? "The round was not closed." : "Die Runde wurde nicht geschlossen.") : (lang === "en" ? "Round closed." : "Runde geschlossen."), !!response.error);
            if (!response.error) loadOperations();
          });
        });
        article.appendChild(title);
        article.appendChild(body);
        article.appendChild(button);
        return article;
      });
      fillCards("[data-admin-transactions]", data.transactions || [], function (row) {
        var article = document.createElement("article");
        article.className = "card";
        var title = document.createElement("h3");
        title.textContent = row.deal_title + " · " + row.environment;
        var body = document.createElement("p");
        body.textContent = row.transaction_status + " · " + euros(row.commission_cents)
          + (row.buyer_name ? " · " + row.buyer_name : "")
          + " · " + stamp(row.transaction_date);
        article.appendChild(title);
        article.appendChild(body);
        return article;
      });
      fillCards("[data-admin-events]", data.events || [], function (row) {
        var article = document.createElement("article");
        article.className = "card";
        var title = document.createElement("h3");
        title.textContent = row.event_type + " · " + row.environment;
        var body = document.createElement("p");
        body.textContent = row.processing_status + (row.error_code ? " · " + row.error_code : "") + " · " + stamp(row.received_at);
        article.appendChild(title);
        article.appendChild(body);
        return article;
      });
      fillCards("[data-admin-risks]", data.risks || [], function (row) {
        var article = document.createElement("article");
        article.className = "card";
        var title = document.createElement("h3");
        title.textContent = row.risk_type + " · " + row.severity;
        var body = document.createElement("p");
        body.textContent = row.status + " · " + stamp(row.created_at);
        article.appendChild(title);
        article.appendChild(body);
        if (row.status === "open") {
          var button = document.createElement("button");
          button.type = "button";
          button.className = "button button-secondary";
          button.textContent = lang === "en" ? "Close" : "Schließen";
          button.addEventListener("click", function () {
            confirmAction(
              lang === "en" ? "Close risk" : "Risiko schließen",
              lang === "en" ? "Mark this risk as closed?" : "Dieses Risiko als geschlossen markieren?",
              lang === "en" ? "Close" : "Schließen"
            ).then(function (confirmed) {
              if (!confirmed) return;
              return client().rpc("close_risk_event", { p_event_id: row.id });
            }).then(function (response) {
              if (!response) return;
              status(response.error ? (lang === "en" ? "The risk was not closed." : "Das Risiko wurde nicht geschlossen.") : (lang === "en" ? "Risk closed." : "Risiko geschlossen."), !!response.error);
              if (!response.error) loadOperations();
            });
          });
          article.appendChild(button);
        }
        return article;
      });
      var payouts = document.querySelector("[data-admin-payouts]");
      if (payouts) {
        payouts.replaceChildren();
        var ready = data.payout_ready || [];
        var accounts = data.payout_accounts || [];
        if (!ready.length && !accounts.length) {
          var empty = document.createElement("p");
          empty.textContent = lang === "en" ? "Nothing is ready. No payout is sent from here." : "Nichts ist vorbereitet. Von hier wird nichts ausgezahlt.";
          payouts.appendChild(empty);
        } else {
          ready.forEach(function (row) {
            var article = document.createElement("article");
            article.className = "card";
            var title = document.createElement("h3");
            title.textContent = row.environment;
            var body = document.createElement("p");
            body.textContent = euros(row.cents);
            article.appendChild(title);
            article.appendChild(body);
            payouts.appendChild(article);
          });
          accounts.forEach(function (row) {
            var article = document.createElement("article");
            article.className = "card";
            var title = document.createElement("h3");
            title.textContent = row.name;
            var body = document.createElement("p");
            body.textContent = row.environment + " · " + euros(row.cents);
            article.appendChild(title);
            article.appendChild(body);
            payouts.appendChild(article);
          });
        }
      }
      loadImportRuns();
      loadPayoutMarkers();
      fillCards("[data-admin-audit]", data.audit || [], function (row) {
        var article = document.createElement("article");
        article.className = "card";
        var title = document.createElement("h3");
        title.textContent = row.action;
        var body = document.createElement("p");
        body.textContent = (row.actor_name || "") + " · " + (row.target_table || "") + (row.environment ? " · " + row.environment : "") + " · " + stamp(row.created_at);
        article.appendChild(title);
        article.appendChild(body);
        return article;
      });
    });
  }

  function showAdminTab(name) {
    var tabs = document.querySelectorAll("[data-admin-tab]");
    var panels = document.querySelectorAll("[data-admin-panel]");
    var found = false;
    tabs.forEach(function (tab) {
      var selected = tab.getAttribute("data-admin-tab") === name;
      if (selected) found = true;
      tab.setAttribute("aria-selected", selected ? "true" : "false");
    });
    if (!found) {
      name = "overview";
      tabs.forEach(function (tab) {
        tab.setAttribute("aria-selected", tab.getAttribute("data-admin-tab") === name ? "true" : "false");
      });
    }
    panels.forEach(function (panel) {
      panel.classList.toggle("is-active", panel.getAttribute("data-admin-panel") === name);
    });
    tabs.forEach(function (tab) {
      if (tab.getAttribute("aria-selected") !== "true") return;
      var nav = tab.parentElement;
      if (!nav) return;
      nav.scrollLeft = Math.max(0, tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2);
    });
    if (found && window.location.hash !== "#" + name) {
      history.replaceState(null, "", "#" + name);
    }
  }

  function showLocalTab(tabName, panelName, name, fallback) {
    var tabs = document.querySelectorAll("[" + tabName + "]");
    var found = false;
    tabs.forEach(function (tab) {
      var selected = tab.getAttribute(tabName) === name;
      if (selected) found = true;
      tab.setAttribute("aria-selected", selected ? "true" : "false");
    });
    if (!found) {
      name = fallback;
      tabs.forEach(function (tab) {
        tab.setAttribute("aria-selected", tab.getAttribute(tabName) === name ? "true" : "false");
      });
    }
    document.querySelectorAll("[" + panelName + "]").forEach(function (panel) {
      panel.classList.toggle("is-active", panel.getAttribute(panelName) === name);
    });
    tabs.forEach(function (tab) {
      if (tab.getAttribute("aria-selected") !== "true") return;
      var nav = tab.parentElement;
      if (!nav) return;
      nav.scrollLeft = Math.max(0, tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2);
    });
  }

  function showOpsTab(name) {
    showLocalTab("data-ops-tab", "data-ops-panel", name, "rounds");
  }

  document.querySelectorAll("[data-ops-tab]").forEach(function (tab) {
    tab.addEventListener("click", function () {
      showOpsTab(tab.getAttribute("data-ops-tab"));
    });
  });
  showOpsTab("rounds");

  document.querySelectorAll("[data-deals-tab]").forEach(function (tab) {
    tab.addEventListener("click", function () {
      showLocalTab("data-deals-tab", "data-deals-panel", tab.getAttribute("data-deals-tab"), "publish");
    });
  });
  showLocalTab("data-deals-tab", "data-deals-panel", "publish", "publish");

  document.querySelectorAll("[data-users-tab]").forEach(function (tab) {
    tab.addEventListener("click", function () {
      showLocalTab("data-users-tab", "data-users-panel", tab.getAttribute("data-users-tab"), "list");
    });
  });
  showLocalTab("data-users-tab", "data-users-panel", "list", "list");

  document.querySelectorAll("[data-merchant-tab]").forEach(function (tab) {
    tab.addEventListener("click", function () {
      showMerchantArea(tab.getAttribute("data-merchant-tab"));
    });
  });
  showMerchantArea("list");

  document.querySelectorAll("[data-admin-tab]").forEach(function (tab) {
    tab.addEventListener("click", function () {
      showAdminTab(tab.getAttribute("data-admin-tab"));
    });
  });
  document.querySelectorAll("[data-overview-link]").forEach(function (button) {
    button.addEventListener("click", function () {
      showAdminTab(button.getAttribute("data-overview-link"));
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
  bindAdminFilters();
  var shippingForm = document.querySelector("[data-deal-form]");
  if (shippingForm && shippingForm.free_shipping && shippingForm.shipping) {
    shippingForm.free_shipping.addEventListener("change", function () {
      if (shippingForm.free_shipping.checked) shippingForm.shipping.value = "";
    });
    shippingForm.shipping.addEventListener("input", function () {
      if (shippingForm.shipping.value.trim()) shippingForm.free_shipping.checked = false;
    });
  }
  if (shippingForm && shippingForm.network) {
    shippingForm.network.addEventListener("input", function () { syncDealAccount(shippingForm); });
    shippingForm.addEventListener("reset", function () {
      window.setTimeout(function () { syncDealAccount(shippingForm); }, 0);
    });
    syncDealAccount(shippingForm);
  }
  showAdminTab((window.location.hash || "#overview").slice(1));

  function loadPayoutQueue() {
    var list = document.querySelector("[data-payout-queue]");
    if (!list || !currentIsSuperadmin) return;
    client().rpc("superadmin_payout_queue").then(function (result) {
      list.replaceChildren();
      if (result.error) {
        var failed = document.createElement("p");
        failed.textContent = lang === "en" ? "The payout list could not be loaded." : "Die Auszahlungsliste konnte nicht geladen werden.";
        list.appendChild(failed);
        return;
      }
      var rows = result.data || [];
      if (!rows.length) {
        var empty = document.createElement("p");
        empty.textContent = lang === "en"
          ? "No confirmed live balance from a closed round yet. Nothing is transferred from here."
          : "Noch kein bestätigtes Live-Guthaben aus einer geschlossenen Runde. Von hier wird nichts überwiesen.";
        list.appendChild(empty);
        return;
      }
      rows.forEach(function (row) {
        var article = document.createElement("article");
        article.className = "user-card";
        var title = document.createElement("strong");
        title.textContent = row.display_name || row.email || "";
        var mail = document.createElement("p");
        mail.className = "user-mail";
        mail.textContent = row.email || "";
        var ready = document.createElement("p");
        ready.textContent = (lang === "en" ? "Ready from a closed round: " : "Bereit aus geschlossener Runde: ") + euros(row.payable_cents);
        var waiting = document.createElement("p");
        waiting.textContent = (lang === "en" ? "Not ready yet: " : "Noch nicht bereit: ") + euros(row.pending_cents);
        var bank = document.createElement("p");
        bank.textContent = row.iban
          ? (row.account_holder || "") + " · " + row.iban
          : (lang === "en" ? "No IBAN saved." : "Keine IBAN hinterlegt.");
        article.appendChild(title);
        article.appendChild(mail);
        article.appendChild(ready);
        article.appendChild(waiting);
        article.appendChild(bank);
        list.appendChild(article);
      });
    });
  }

  function loadManagedUsers() {
    var list = document.querySelector("[data-managed-users]");
    if (!list || !currentIsSuperadmin) return;
    loadPayoutQueue();
    client().rpc("list_managed_users").then(function (result) {
      list.replaceChildren();
      if (result.error) {
        var failed = document.createElement("p");
        failed.textContent = lang === "en" ? "Users could not be loaded." : "Die Nutzer konnten nicht geladen werden.";
        list.appendChild(failed);
        return;
      }
      var people = (result.data || []).slice();
      people.forEach(function (row, index) { row._order = index; });
      people.sort(function (a, b) {
        function rank(row) {
          var roles = row.roles || [];
          if (roles.indexOf("superadmin") !== -1) return 0;
          if (roles.indexOf("admin") !== -1) return 1;
          return 2;
        }
        return rank(a) - rank(b) || a._order - b._order;
      });
      var sawStaff = people.some(function (row) {
        var roles = row.roles || [];
        return roles.indexOf("superadmin") !== -1 || roles.indexOf("admin") !== -1;
      });
      var sawMember = false;
      people.forEach(function (row) {
        var roles = row.roles || [];
        var isSuper = roles.indexOf("superadmin") !== -1;
        var isAdmin = isSuper || roles.indexOf("admin") !== -1;
        if (!isAdmin && sawStaff && !sawMember) {
          var split = document.createElement("div");
          split.className = "user-split";
          split.setAttribute("role", "separator");
          var gem = document.createElement("span");
          gem.setAttribute("aria-hidden", "true");
          split.appendChild(gem);
          list.appendChild(split);
          sawMember = true;
        }
        var article = document.createElement("article");
        article.className = "user-card";
        var details = document.createElement("details");
        var summary = document.createElement("summary");
        var main = document.createElement("span");
        main.className = "user-card-main";
        var title = document.createElement("a");
        title.className = "profile-link";
        title.textContent = row.display_name || row.username || row.email;
        var profileHref = window.bundealUtils && window.bundealUtils.memberProfileHref
          ? window.bundealUtils.memberProfileHref(row.username, lang)
          : "";
        if (profileHref) {
          title.href = profileHref;
          title.addEventListener("click", function (event) {
            if (window.bundealUtils.openMemberProfile) window.bundealUtils.openMemberProfile(event, profileHref);
          });
        } else {
          title.removeAttribute("href");
        }
        var badge = document.createElement("span");
        badge.className = "user-role" + (isSuper ? " is-super" : (isAdmin ? " is-admin" : ""));
        badge.textContent = isSuper
          ? "Superadmin"
          : (isAdmin ? "Admin" : (lang === "en" ? "User" : "Nutzer"));
        main.appendChild(title);
        main.appendChild(badge);
        var mail = document.createElement("span");
        mail.className = "user-mail";
        mail.textContent = row.email || "";
        summary.appendChild(main);
        summary.appendChild(mail);
        var nameField = document.createElement("label");
        nameField.className = "field-card";
        var nameCaption = document.createElement("span");
        nameCaption.textContent = lang === "en" ? "Name" : "Name";
        var name = document.createElement("input");
        name.value = row.display_name || row.username || "";
        name.maxLength = 30;
        name.required = true;
        name.spellcheck = false;
        name.setAttribute("aria-label", lang === "en" ? "Name" : "Name");
        nameField.appendChild(nameCaption);
        nameField.appendChild(name);
        var actions = document.createElement("div");
        actions.className = "user-actions";
        var save = document.createElement("button");
        save.type = "button";
        save.className = "button button-primary";
        save.textContent = lang === "en" ? "Save name" : "Namen speichern";
        save.addEventListener("click", function () {
          var named = window.bundealUtils && window.bundealUtils.accountName
            ? window.bundealUtils.accountName(name.value)
            : null;
          if (!named) {
            status(lang === "en"
              ? "The name needs 3 to 30 letters, digits or underscores."
              : "Der Name braucht 3 bis 30 Zeichen aus Buchstaben, Zahlen und Unterstrich.", true);
            return;
          }
          client().rpc("update_managed_user", {
            p_user_id: row.user_id,
            p_username: named.username,
            p_display_name: named.display
          }).then(function (response) {
            status(response.error ? (lang === "en" ? "The name was not saved." : "Der Name wurde nicht gespeichert.") : (lang === "en" ? "Name saved." : "Name gespeichert."), !!response.error);
            if (!response.error) loadManagedUsers();
          });
        });
        var body = document.createElement("div");
        body.className = "user-card-body";
        body.appendChild(nameField);
        actions.appendChild(save);
        if (!isSuper) {
          var toggle = document.createElement("button");
          toggle.type = "button";
          toggle.className = "button button-secondary";
          toggle.textContent = isAdmin
            ? (lang === "en" ? "Remove admin" : "Admin entfernen")
            : (lang === "en" ? "Make admin" : "Zum Admin machen");
          toggle.addEventListener("click", function () {
            confirmAction(
              lang === "en" ? "Change admin role" : "Adminrolle ändern",
              (isAdmin
                ? (lang === "en" ? "Remove admin rights from " : "Adminrechte entfernen von ")
                : (lang === "en" ? "Grant admin rights to " : "Adminrechte geben an ")) + (row.email || row.username) + "?",
              lang === "en" ? "Save role" : "Rolle speichern"
            ).then(function (confirmed) {
              if (!confirmed) return;
              return client().rpc("set_managed_admin", { p_user_id: row.user_id, p_enabled: !isAdmin });
            }).then(function (response) {
              if (!response) return;
              status(response.error ? (lang === "en" ? "The role was not saved." : "Die Rolle wurde nicht gespeichert.") : (lang === "en" ? "Role saved." : "Rolle gespeichert."), !!response.error);
              if (!response.error) loadManagedUsers();
            });
          });
          actions.appendChild(toggle);
        }
        var reset = document.createElement("button");
        reset.type = "button";
        reset.className = "button button-secondary";
        reset.textContent = lang === "en" ? "Send password reset" : "Passwort-Reset senden";
        reset.addEventListener("click", function () {
          var redirectTo = window.bundealUtils && window.bundealUtils.callbackUrl
            ? window.bundealUtils.callbackUrl(window.location.origin, "reset-password.html")
            : "";
          if (!redirectTo || !row.email) {
            status(lang === "en" ? "The reset link was not sent." : "Der Reset-Link wurde nicht gesendet.", true);
            return;
          }
          confirmAction(
            lang === "en" ? "Send password reset" : "Passwort-Reset senden",
            (lang === "en" ? "Send a reset email to " : "Reset-E-Mail senden an ") + row.email + "?",
            lang === "en" ? "Send email" : "E-Mail senden"
          ).then(function (confirmed) {
            if (!confirmed) return;
            return client().auth.resetPasswordForEmail(row.email, { redirectTo: redirectTo });
          }).then(function (response) {
            if (!response) return;
            status(response.error ? (lang === "en" ? "The reset link was not sent." : "Der Reset-Link wurde nicht gesendet.") : (lang === "en" ? "Reset email sent. The password stays hidden." : "Reset-E-Mail gesendet. Das Passwort bleibt verborgen."), !!response.error);
          });
        });
        actions.appendChild(reset);
        if (!isSuper && row.user_id !== currentUserId) {
          var remove = document.createElement("button");
          remove.type = "button";
          remove.className = "button button-secondary is-danger";
          remove.textContent = lang === "en" ? "Delete account" : "Konto löschen";
          remove.addEventListener("click", function () {
            confirmAction(
              lang === "en" ? "Delete account" : "Konto löschen",
              (lang === "en" ? "Delete " : "Konto löschen: ") + (row.display_name || row.username || row.email) + (row.email ? " (" + row.email + ")" : "") + (lang === "en" ? "? This cannot be undone." : "? Das kann nicht rückgängig gemacht werden."),
              lang === "en" ? "Delete account" : "Endgültig löschen"
            ).then(function (confirmed) {
              if (!confirmed) return null;
              return client().functions.invoke("admin-users", {
                body: { action: "delete", user_id: row.user_id }
              });
            }).then(function (result) {
              if (!result) return;
              var code = result.data && result.data.error;
              var failed = !!(result.error || !result.data || result.data.ok !== true);
              var message = lang === "en" ? "The account was not deleted." : "Das Konto wurde nicht gelöscht.";
              if (!failed) message = lang === "en" ? "Account deleted." : "Konto gelöscht.";
              else if (code === "superadmin") message = lang === "en" ? "A superadmin account stays." : "Ein Superadmin-Konto bleibt.";
              else if (code === "self") message = lang === "en" ? "You cannot delete your own account here." : "Das eigene Konto löschst du hier nicht.";
              else if (code === "blocked") message = lang === "en" ? "This account still has deals or purchases." : "Dieses Konto hängt noch an Deals oder Käufen.";
              status(message, failed);
              if (!failed) loadManagedUsers();
            });
          });
          actions.appendChild(remove);
        }
        body.appendChild(actions);
        details.appendChild(summary);
        details.appendChild(body);
        article.appendChild(details);
        list.appendChild(article);
      });
    });
  }

  function loadAdminData() {
    loadMerchants();
    loadMerchantCapabilities();
    loadMerchantCommission();
    loadCommunityQueue();
    loadOfferModes();
    loadSubmissions();
    loadCashback();
    loadCreatorAdmin();
    loadCreatorApplications();
    loadOperations();
    loadManagedUsers();
  }

  requireAdmin().then(function (allowed) {
    if (!allowed) return;
    loadAdminData();
    var refresh = document.querySelector("[data-admin-refresh]");
    if (refresh) refresh.addEventListener("click", function () {
      status(lang === "en" ? "Refreshing administration." : "Verwaltung wird aktualisiert.", false);
      loadAdminData();
      window.setTimeout(function () { status("", false); }, 600);
    });
    var merchantQueryInput = document.querySelector("[data-merchant-query]");
    if (merchantQueryInput) {
      merchantQueryInput.addEventListener("input", function () {
        renderMerchantDirectory(merchantRows);
      });
    }
    var inviteForm = document.querySelector("[data-user-invite-form]");
    if (inviteForm) {
      inviteForm.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!currentIsSuperadmin) return;
        var invited = window.bundealUtils && window.bundealUtils.accountName
          ? window.bundealUtils.accountName(inviteForm.name.value)
          : null;
        if (!invited) {
          status(lang === "en"
            ? "The name needs 3 to 30 letters, digits or underscores."
            : "Der Name braucht 3 bis 30 Zeichen aus Buchstaben, Zahlen und Unterstrich.", true);
          return;
        }
        client().functions.invoke("admin-users", {
          body: {
            action: "invite",
            email: inviteForm.email.value.trim(),
            name: invited.display
          }
        }).then(function (result) {
          var failed = !result || result.error;
          status(failed ? (lang === "en" ? "The invitation was not sent." : "Die Einladung wurde nicht gesendet.") : (lang === "en" ? "Invitation sent." : "Einladung gesendet."), failed);
          if (!failed) inviteForm.reset();
        });
      });
    }
    var logoForm = document.querySelector("[data-merchant-logo]");
    if (logoForm) logoForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!selectedMerchantId) return;
      var value = logoForm.logo.value.trim();
      if (value && (value.length < 12 || value.length > 1000 || !/^https:\/\/[^\s<>"'\\@#]+$/.test(value))) {
        status(lang === "en" ? "The logo address must be https." : "Die Logo-Adresse muss https sein.", true);
        return;
      }
      client().rpc("set_merchant_logo", {
        p_merchant_id: selectedMerchantId,
        p_logo_url: value || null
      }).then(function (result) {
        status(result.error ? (lang === "en" ? "The logo was not saved." : "Das Logo wurde nicht gespeichert.") : (lang === "en" ? "Logo saved." : "Logo gespeichert."), !!result.error);
        if (!result.error) loadMerchantCapabilities();
      });
    });
    var merchantEdit = document.querySelector("[data-merchant-edit]");
    if (merchantEdit) merchantEdit.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!selectedMerchantId) return;
      var form = event.currentTarget;
      var payload = {
        p_merchant_id: selectedMerchantId,
        p_name: form.name.value.trim(),
        p_slug: form.slug.value.trim(),
        p_website_url: form.website.value.trim()
      };
      var trackingLink = form.tracking ? form.tracking.value.trim() : "";
      if (trackingLink) payload.p_awin_url = trackingLink;
      client().rpc("update_merchant", payload).then(function (result) {
        var reason = result.error && result.error.message || "";
        var message = lang === "en" ? "Merchant updated." : "Händler aktualisiert.";
        if (result.error) {
          if (reason.indexOf("invalid merchant name") !== -1) message = lang === "en" ? "The name is missing or too long." : "Der Name fehlt oder ist zu lang.";
          else if (reason.indexOf("merchant slug taken") !== -1) message = lang === "en" ? "That slug is already used." : "Dieser Slug ist schon vergeben.";
          else if (reason.indexOf("invalid merchant slug") !== -1) message = lang === "en" ? "The slug may use lowercase letters, digits and hyphens." : "Der Slug darf nur Kleinbuchstaben, Zahlen und Bindestriche haben.";
          else if (reason.indexOf("invalid merchant url") !== -1) message = lang === "en" ? "The website must be an https address." : "Die Website muss eine https-Adresse sein.";
          else if (reason.indexOf("invalid awin link") !== -1) message = lang === "en" ? "This network link cannot be read yet. An Awin link needs a programme id." : "Diesen Netzwerk-Link können wir noch nicht lesen. Ein Awin-Link braucht eine Programm-ID.";
          else message = lang === "en" ? "The merchant was not updated." : "Der Händler wurde nicht geändert.";
        }
        status(message, !!result.error);
        if (!result.error) {
          loadMerchants();
          loadMerchantCapabilities();
          loadMerchantCommission();
        }
      });
    });
    document.querySelector("[data-merchant-form]").addEventListener("submit", function (event) {
      event.preventDefault();
      var form = event.currentTarget;
      var payload = {
        p_name: form.name.value.trim(),
        p_slug: form.slug.value.trim(),
        p_website_url: form.website.value.trim()
      };
      var trackingLink = form.tracking ? form.tracking.value.trim() : "";
      if (trackingLink) payload.p_awin_url = trackingLink;
      client().rpc("create_merchant", payload).then(function (result) {
        var reason = result.error && result.error.message;
        status(result.error
          ? (reason === "invalid awin link"
            ? (lang === "en" ? "This network link cannot be read yet. An Awin link needs a programme id." : "Diesen Netzwerk-Link können wir noch nicht lesen. Ein Awin-Link braucht eine Programm-ID.")
            : (lang === "en" ? "Merchant was not saved." : "Der Händler wurde nicht gespeichert."))
          : (lang === "en" ? "Merchant saved." : "Händler gespeichert."), !!result.error);
        if (!result.error) {
          form.reset();
          loadMerchants();
          loadMerchantCapabilities();
          loadMerchantCommission();
        }
      });
    });
    function richEditor(form) {
      return form.querySelector("[data-rich-text] .rich-editor");
    }

    function readRichText(form) {
      var editor = richEditor(form);
      if (!editor || !window.bundealUtils || !window.bundealUtils.formatDescription) return null;
      return window.bundealUtils.formatDescription(editor.innerHTML);
    }

    function clearRichText(form) {
      var editor = richEditor(form);
      if (editor) editor.innerHTML = "";
    }

    function bindRichText(form) {
      var box = form.querySelector("[data-rich-text]");
      var editor = richEditor(form);
      if (!box || !editor) return;
      function paint(event) {
        event.preventDefault();
        editor.focus();
        var button = event.currentTarget;
        if (button.getAttribute("data-rich") === "bold") document.execCommand("bold");
        else if (button.getAttribute("data-rich") === "italic") document.execCommand("italic");
        else if (button.getAttribute("data-rich") === "list") document.execCommand("insertUnorderedList");
        else if (button.getAttribute("data-rich") === "numbers") document.execCommand("insertOrderedList");
        else if (button.getAttribute("data-rich-font") === "display") document.execCommand("fontName", false, "Nunito");
        else if (button.getAttribute("data-rich-color")) document.execCommand("foreColor", false, button.getAttribute("data-rich-color"));
      }
      box.querySelectorAll("button").forEach(function (button) {
        button.addEventListener("mousedown", paint);
      });
    }

    var dealForm = document.querySelector("[data-deal-form]");
    bindRichText(dealForm);
    var cancelEdit = dealForm.querySelector("[data-deal-cancel]");
    if (cancelEdit) cancelEdit.addEventListener("click", function () {
      editingDealId = null;
      setDealEditorMode(null);
      dealForm.reset();
      clearRichText(dealForm);
      paintGallery(dealForm, []);
    });
    dealForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var form = event.currentTarget;
      var formatted = readRichText(form);
      if (!formatted || formatted.text.length < 10) {
        status(lang === "en" ? "The description needs at least 10 characters." : "Die Beschreibung braucht mindestens 10 Zeichen.", true);
        return;
      }
      if (formatted.html.length > 4000) {
        status(lang === "en" ? "The description is too long." : "Die Beschreibung ist zu lang.", true);
        return;
      }
      form.description.value = formatted.html;
      var images = [];
      var productUrl = form.product_url ? form.product_url.value.trim() : "";
      form.querySelectorAll("[data-gallery-url]").forEach(function (input) {
        var value = input.value.trim();
        if (value) images.push(value);
      });
      var image = images[0] || "";
      var price = Number(form.price.value);
      var originalText = form.original_price.value.trim();
      var original = originalText ? Number(originalText) : null;
      var freeShipping = form.free_shipping && form.free_shipping.checked;
      var shippingText = freeShipping ? "" : form.shipping.value.trim();
      var shipping = freeShipping ? 0 : (shippingText ? Number(shippingText) : null);
      var badImage = images.some(function (url) {
        return url.length < 12 || url.length > 1000 || !/^https:\/\/[^\s<>"'\\@#]+$/.test(url);
      });
      if (badImage) {
        status(lang === "en" ? "Every image address must be https." : "Jede Bildadresse muss https sein.", true);
        return;
      }
      if (originalText && (!Number.isInteger(original) || original < price)) {
        status(lang === "en" ? "The previous shop price must be at least the current price." : "Der vorherige Shop-Preis muss mindestens der aktuelle Preis sein.", true);
        return;
      }
      if (shippingText && (!Number.isInteger(shipping) || shipping < 0)) {
        status(lang === "en" ? "Shipping must be a whole number of cents." : "Die Versandkosten müssen eine ganze Cent-Zahl sein.", true);
        return;
      }
      var network = form.network.value.trim().toLowerCase();
      var parameter = form.parameter.value.trim().toLowerCase();
      var account = form.account ? form.account.value.trim() : "";
      if (network === "awin" && !account) account = "3162451";
      if (!/^https:\/\/[^\s<>"'\\@#]+$/.test(productUrl) || productUrl.length < 12 || productUrl.length > 2000) {
        status(lang === "en" ? "The product link must be an https address." : "Der Produktlink muss eine https-Adresse sein.", true);
        return;
      }
      if (!/^[a-z0-9_]{2,32}$/.test(network)) {
        status(lang === "en" ? "The network uses lowercase letters, digits and underscores." : "Das Netzwerk besteht aus Kleinbuchstaben, Zahlen und Unterstrich.", true);
        return;
      }
      if (!/^[a-z][a-z0-9_]{0,31}$/.test(parameter)) {
        status(lang === "en" ? "The parameter uses lowercase letters, digits and underscores." : "Der Parameter besteht aus Kleinbuchstaben, Zahlen und Unterstrich.", true);
        return;
      }
      if (network !== "awin" && !/^[a-z0-9_-]{2,64}$/.test(account)) {
        status(lang === "en" ? "The account reference is missing." : "Die Konto-Referenz fehlt.", true);
        return;
      }
      var editingId = editingDealId;
      confirmAction(
        editingId ? (lang === "en" ? "Save deal" : "Deal speichern") : (lang === "en" ? "Publish deal" : "Deal veröffentlichen"),
        editingId
          ? form.title.value.trim() + (lang === "en" ? ": save these changes? A new slug changes the deal address." : ": diese Änderungen speichern? Ein neuer Slug ändert die Adresse des Deals.")
          : (lang === "en" ? "Publish " : "") + form.title.value.trim() + (lang === "en" ? " now?" : " jetzt veröffentlichen?"),
        editingId ? (lang === "en" ? "Save changes" : "Änderungen speichern") : (lang === "en" ? "Publish" : "Veröffentlichen")
      ).then(function (confirmed) {
        if (!confirmed) return;
        var payload = {
          p_merchant_id: form.merchant_id.value,
          p_category_slug: form.category_slug.value,
          p_slug: form.slug.value.trim(),
          p_title: form.title.value.trim(),
          p_description: form.description.value.trim(),
          p_price_cents: price,
          p_currency: "EUR",
          p_image_url: image || null,
          p_offer_mode: form.offer_mode.value,
          p_original_price_cents: original,
          p_shipping_cents: shipping
        };
        if (editingId) payload.p_deal_id = editingId;
        return client().rpc(editingId ? "update_published_deal" : "create_published_deal", payload);
      }).then(function (result) {
        if (!result) return;
        var reason = result.error && result.error.message;
        var saved = !result.error;
        var message = saved
          ? (editingId
            ? (lang === "en" ? "Changes saved." : "Änderungen gespeichert.")
            : (lang === "en" ? "Deal published." : "Deal veröffentlicht."))
          : reason === "offer mode not allowed"
                  ? (lang === "en" ? "This merchant does not allow that offer type." : "Dieser Händler hat diese Angebotsart nicht freigegeben.")
                  : reason === "deal slug already used"
                    ? (lang === "en" ? "That slug is already used." : "Diesen Slug gibt es schon.")
                    : reason === "invalid deal slug"
                      ? (lang === "en" ? "The slug may only use lowercase letters, digits and hyphens." : "Der Slug darf nur Kleinbuchstaben, Zahlen und Bindestriche enthalten.")
                      : reason === "category not available"
                        ? (lang === "en" ? "That category is not available." : "Diese Kategorie gibt es nicht.")
                        : reason === "invalid price"
                          ? (lang === "en" ? "The price must be a whole number of cents." : "Der Preis muss eine ganze Cent-Zahl sein.")
                          : reason === "invalid image url"
                            ? (lang === "en" ? "An image address is not a safe https link." : "Eine Bildadresse ist kein sicherer https-Link.")
                            : reason === "invalid deal description"
                              ? (lang === "en" ? "The description needs between 10 and 4000 characters." : "Die Beschreibung braucht 10 bis 4000 Zeichen.")
                              : reason === "invalid shipping"
                                ? (lang === "en" ? "Shipping must be a whole number of cents." : "Die Versandkosten müssen eine ganze Cent-Zahl sein.")
                                : (editingId
                                  ? (lang === "en" ? "The deal was not saved." : "Der Deal wurde nicht gespeichert.")
                                  : (lang === "en" ? "Deal was not published." : "Der Deal wurde nicht veröffentlicht."));
        var dealId = saved ? (editingId || result.data) : null;
        var gallerySave = saved && (images.length || editingId)
          ? client().rpc("set_deal_gallery", { p_deal_id: dealId, p_urls: images })
          : Promise.resolve(null);
        gallerySave.then(function (gallery) {
          var galleryFailed = gallery && gallery.error;
          function finishDeal(linkFailed) {
            status(galleryFailed
              ? (lang === "en" ? "The deal was saved, but the images were not." : "Der Deal ist gespeichert, die Bilder aber nicht.")
              : linkFailed
                ? linkErrorText(linkFailed, true)
                : message, !saved || !!galleryFailed || !!linkFailed);
            if (!result.error && !galleryFailed && !linkFailed) {
              editingDealId = null;
              setDealEditorMode(null);
              form.reset();
              clearRichText(form);
              paintGallery(form, []);
              loadMerchants();
              loadOfferModes();
            } else if (!result.error && !galleryFailed && linkFailed && dealId) {
              setDealEditorMode(dealId);
            }
          }
          if (!result.error && !galleryFailed && productUrl) {
            client().rpc("attach_affiliate_link", {
              p_deal_id: dealId,
              p_network: network,
              p_account_reference: account,
              p_environment: form.environment ? form.environment.value : "live",
              p_affiliate_url: productUrl,
              p_parameter: parameter
            }).then(function (link) {
              finishDeal(link && link.error ? link.error.message : "");
            });
            return;
          }
          finishDeal("");
        });
      });
    });
    var importForm = document.querySelector("[data-import-form]");
    if (importForm) importForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var form = event.currentTarget;
      var events;
      try {
        events = JSON.parse(form.events.value);
      } catch (error) {
        status(lang === "en" ? "The JSON is invalid." : "Das JSON ist ungültig.", true);
        return;
      }
      client().rpc("import_affiliate_events", {
        p_events: events,
        p_environment: "simulation"
      }).then(function (result) {
        status(result.error ? (lang === "en" ? "Import failed." : "Der Import ist fehlgeschlagen.") : JSON.stringify(result.data), !!result.error);
        if (!result.error) loadCashback();
      });
    });
    var awinForm = document.querySelector("[data-awin-form]");
    if (awinForm) awinForm.addEventListener("submit", function (event) {
      event.preventDefault();
      client().rpc("import_awin_rows", {
        p_rows: [
          { id: "awin-1001", clickRef: "sampleclick0001", commissionStatus: "approved", commissionAmount: "10.50", saleAmount: "100.00", currency: "EUR", transactionDate: "2026-11-02T10:00:00Z" },
          { id: "awin-1002", clickRef: "sampleclick0002", commissionStatus: "pending", commissionAmount: "2.00", saleAmount: "20.00", currency: "EUR", transactionDate: "2026-11-03T10:00:00Z" },
          { id: "awin-1003", clickRef: "sampleclick0003", commissionStatus: "bonus", commissionAmount: "1.00", saleAmount: "5.00", currency: "EUR", transactionDate: "2026-11-04T10:00:00Z" }
        ],
        p_environment: "simulation",
        p_apply: false,
        p_account_reference: "dev"
      }).then(function (result) {
        if (result.error) {
          status(lang === "en" ? "The Awin dry-run failed." : "Der Awin-Probelauf ist fehlgeschlagen.", true);
          return;
        }
        var data = result.data || {};
        status((lang === "en" ? "Dry-run only. Unmatched " : "Nur Probelauf. Ohne Klick ") + (data.unattributed_count || 0)
          + (lang === "en" ? ", invalid " : ", ungültig ") + (data.invalid_count || 0)
          + (lang === "en" ? ". Nothing was booked." : ". Nichts wurde gebucht."), false);
        loadImportRuns();
      });
    });
    document.querySelector("[data-rule-form]").addEventListener("submit", function (event) {
      event.preventDefault();
      var form = event.currentTarget;
      var basic = Number(form.basic.value);
      var referral = Number(form.referral.value);
      var creatorPoints = Number(form.creator.value || 0);
      var platform = Number(form.platform.value);
      if (basic + referral + creatorPoints + platform !== 10000) {
        status(lang === "en" ? "The shares must add up to 10000." : "Die Anteile müssen zusammen 10000 ergeben.", true);
        return;
      }
      confirmAction(
        lang === "en" ? "Publish commission rule" : "Provisionsregel veröffentlichen",
        (lang === "en" ? "Publish allocation " : "Verteilung veröffentlichen: ") + basic + " / " + referral + " / " + creatorPoints + " / " + platform + (lang === "en" ? " basis points?" : " Basispunkte?"),
        lang === "en" ? "Publish rule" : "Regel veröffentlichen"
      ).then(function (confirmed) {
        if (!confirmed) return;
        return client().rpc("publish_commission_rule", {
          p_version: form.version.value.trim(),
          p_basic_points: basic,
          p_referral_points: referral,
          p_platform_points: platform,
          p_creator_points: creatorPoints
        });
      }).then(function (result) {
        if (!result) return;
        status(result.error ? (lang === "en" ? "The rule was not published." : "Die Regel wurde nicht veröffentlicht.") : (lang === "en" ? "Rule published." : "Regel veröffentlicht."), !!result.error);
        if (!result.error) loadCashback();
      });
    });
    document.querySelector("[data-policy-form]").addEventListener("submit", function (event) {
      event.preventDefault();
      var form = event.currentTarget;
      confirmAction(
        lang === "en" ? "Save release policy" : "Freigaberegel speichern",
        (lang === "en" ? "Set the release delay to " : "Freigabefrist auf ") + Number(form.delay.value) + (lang === "en" ? " days?" : " Tage setzen?"),
        lang === "en" ? "Save policy" : "Regelwerk speichern"
      ).then(function (confirmed) {
        if (!confirmed) return;
        return client().rpc("publish_cashback_policy", {
          p_version: form.version.value.trim(),
          p_release_delay_days: Number(form.delay.value)
        });
      }).then(function (result) {
        if (!result) return;
        status(result.error ? (lang === "en" ? "The policy was not saved." : "Das Regelwerk wurde nicht gespeichert.") : (lang === "en" ? "Policy saved." : "Regelwerk gespeichert."), !!result.error);
        if (!result.error) loadCashback();
      });
    });
    document.querySelector("[data-creator-role-form]").addEventListener("submit", function (event) {
      event.preventDefault();
      var form = event.currentTarget;
      var enabled = event.submitter && event.submitter.value === "true";
      confirmAction(
        enabled ? (lang === "en" ? "Grant creator role" : "Creator-Rolle geben") : (lang === "en" ? "Remove creator role" : "Creator-Rolle entziehen"),
        (enabled
          ? (lang === "en" ? "Grant the creator role to " : "Creator-Rolle geben an ")
          : (lang === "en" ? "Remove the creator role from " : "Creator-Rolle entziehen von ")) + form.username.value.trim() + "?",
        enabled ? (lang === "en" ? "Grant role" : "Rolle geben") : (lang === "en" ? "Remove role" : "Rolle entziehen")
      ).then(function (confirmed) {
        if (!confirmed) return;
        return client().rpc("set_creator_role", {
          p_username: form.username.value.trim(),
          p_enabled: enabled
        });
      }).then(function (result) {
        if (!result) return;
        status(result.error
          ? (lang === "en" ? "The creator role was not changed." : "Die Creator-Rolle wurde nicht geändert.")
          : (enabled
            ? (lang === "en" ? "Creator role granted." : "Creator-Rolle vergeben.")
            : (lang === "en" ? "Creator role removed." : "Creator-Rolle entzogen.")), !!result.error);
      });
    });
    document.querySelector("[data-release-due]").addEventListener("click", function () {
      confirmAction(
        lang === "en" ? "Release due simulation entries" : "Fällige Simulation freigeben",
        lang === "en" ? "Release all due simulation entries? Live balances and payouts are not affected." : "Alle fälligen Simulationsposten freigeben? Live-Guthaben und Auszahlungen sind davon nicht betroffen.",
        lang === "en" ? "Release simulation" : "Simulation freigeben"
      ).then(function (confirmed) {
        if (!confirmed) return;
        return client().rpc("release_due_cashback", { p_environment: "simulation" });
      }).then(function (result) {
        if (!result) return;
        status(result.error ? (lang === "en" ? "Release failed." : "Die Freigabe ist fehlgeschlagen.") : (lang === "en" ? "Released entries: " : "Freigegebene Posten: ") + result.data, !!result.error);
        if (!result.error) loadCashback();
      });
    });
  });
})();
