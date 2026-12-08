// Account pages. The session stays in the Supabase client storage (localStorage).
// This file never reads a privileged server key and never sends a role or referral code.
(function () {
  var utils = window.bundealUtils;
  var params = new URLSearchParams(window.location.search);
  var lang = params.get("lang") === "en" ? "en" : "de";
  var page = document.body.getAttribute("data-auth-page");
  var copy = {
    de: {
      proto: "Prototyp. Die Angebote sind Beispiele. Ein Kauf ist über BunDeal noch nicht möglich.",
      skip: "Zum Inhalt",
      navProcess: "Ablauf",
      navExample: "Beispiel",
      navAccount: "Anmelden",
      navLegal: "Impressum",
      loginEyebrow: "Konto",
      loginTitle: "Einloggen",
      loginLead: "Melde dich an, bevor du später einen Händler-Link öffnest. Cashback wird hier noch nicht berechnet.",
      email: "E-Mail",
      loginIdentifier: "Benutzername oder E-Mail",
      password: "Passwort",
      loginSubmit: "Einloggen",
      staySignedIn: "Angemeldet bleiben",
      loginFailed: "Benutzername, E-Mail oder Passwort ist nicht richtig.",
      missingConfig: "Anmeldung ist in dieser öffentlichen Vorschau noch nicht angebunden.",
      goRegister: "Konto anlegen",
      goReset: "Passwort vergessen",
      goLogin: "Zur Anmeldung",
      registerEyebrow: "Konto",
      registerTitle: "Konto anlegen",
      registerLead: "Der Empfehlungscode entsteht auf dem Server. Eine Creator-Rolle gilt erst nach Prüfung.",
      creatorApply: "Ich möchte als Creator geprüft werden",
      creatorChannel: "Kanal",
      creatorHint: "Zum Beispiel ein Kanalname. Eine E-Mail gehört hier nicht hin.",
      username: "Nutzername",
      usernameHint: "Pflicht. 3 bis 30 Zeichen: Buchstaben, Zahlen und Unterstrich. So erscheint der Name auf deinen Deals.",
      stayHint: "Dieses Gerät merkt sich die Anmeldung.",
      creatorChoiceHint: "Die Rolle gilt erst nach Prüfung.",
      inviteBannerTitle: "Du bist eingeladen",
      inviteBannerBody: "Nach der Registrierung bleibt diese Einladung deinem Konto zugeordnet.",
      passwordAgain: "Passwort wiederholen",
      registerSubmit: "Konto anlegen",
      passwordShort: "Das Passwort braucht mindestens 8 Zeichen.",
      passwordMismatch: "Die Passwörter stimmen nicht überein.",
      usernameInvalid: "Der Nutzername ist Pflicht: 3 bis 30 Zeichen aus Buchstaben, Zahlen und Unterstrich.",
      displayNameInvalid: "Der Anzeigename darf höchstens 80 Zeichen haben.",
      usernameTaken: "Dieser Nutzername ist ungültig oder schon vergeben.",
      alreadyRegistered: "Für diese E-Mail gibt es schon ein Konto.",
      registerConfirm: "Prüfe dein Postfach und bestätige die E-Mail. Danach kannst du dich anmelden.",
      registerFailed: "Das Konto konnte nicht angelegt werden.",
      resetEyebrow: "Konto",
      resetTitle: "Passwort zurücksetzen",
      resetLead: "Der Link führt nur auf eine hinterlegte Adresse dieser Website zurück.",
      resetSubmit: "Link senden",
      resetSent: "Wenn ein Konto zu dieser E-Mail besteht, ist der Link unterwegs. Lokal liegt die Nachricht in Mailpit.",
      resetFailed: "Der Link konnte nicht angefordert werden.",
      originNotAllowed: "Öffne die Seite über http://127.0.0.1:4173 oder https://bundeal.de, damit der Link erlaubt ist.",
      newPasswordTitle: "Neues Passwort",
      newPasswordLead: "Lege ein neues Passwort mit mindestens 8 Zeichen fest.",
      newPasswordSubmit: "Passwort speichern",
      passwordSaved: "Das Passwort ist gespeichert.",
      passwordSaveFailed: "Das Passwort konnte nicht gespeichert werden.",
      dashboardEyebrow: "Konto",
      dashboardTitle: "Dein Konto",
      dashboardLead: "Dein Cashback, deine Käufe und deine Empfehlungen. Eine Überweisung startet hier nicht.",
      tabMenu: "Menü",
      tabInvite: "Einladen",
      tabCreate: "Erstellen",
      tabLogin: "Einloggen",
      metricPending: "Ausstehend",
      metricPendingHint: "Bestätigt, noch nicht freigegeben",
      metricAvailable: "Verfügbar",
      metricAvailableHint: "Freigegeben, noch nicht ausgezahlt",
      metricPurchases: "Käufe",
      metricPurchasesHint: "Erfasste Käufe",
      metricReferrals: "Empfehlungen",
      metricReferralsHint: "Aktive Empfehlungen",
      payoutTitle: "Auszahlungen",
      payoutNote: "BunDeal überweist einen bestätigten Betrag später selbst per SEPA. Diese Seite löst keine Überweisung aus.",
      roleCreator: "Creator",
      emailLabel: "E-Mail",
      roleLabel: "Rolle",
      roleUser: "Nutzer",
      roleAdmin: "Admin",
      roleSuperadmin: "Superadmin",
      referralLabel: "Empfehlungscode",
      referralHint: "Der Code bleibt fest und wird auf dem Server erzeugt.",
      saveProfile: "Angaben speichern",
      profileSaved: "Die Angaben sind gespeichert.",
      profileFailed: "Die Angaben konnten nicht gespeichert werden.",
      avatarTitle: "Profilbild",
      avatarHint: "JPEG, PNG oder WebP, maximal 2 MB. Das Bild ist auch bei deinen veröffentlichten Deals sichtbar.",
      avatarChoose: "Bild auswählen",
      avatarRemove: "Bild entfernen",
      avatarUploading: "Profilbild wird hochgeladen.",
      avatarSaved: "Das Profilbild ist gespeichert.",
      avatarRemoved: "Das Profilbild wurde entfernt.",
      avatarInvalid: "Wähle ein JPEG-, PNG- oder WebP-Bild mit maximal 2 MB.",
      avatarFailed: "Das Profilbild konnte nicht gespeichert werden.",
      logout: "Abmelden",
      deleteAccount: "Konto löschen",
      deleteAccountConfirm: "Konto wirklich löschen? Die Anmeldung und das Profil werden entfernt. Veröffentlichte Deals bleiben online.",
      deleteAccountFailed: "Das Konto konnte nicht gelöscht werden.",
      deleteAccountOwner: "Dieses Konto kann hier nicht gelöscht werden.",
      deleteAccountBalance: "Es gibt noch ein offenes Guthaben. Das Konto bleibt, bis das erledigt ist.",
      noUsername: "noch nicht gewählt",
      laterTitle: "Noch nicht in dieser Phase",
      laterBody: "Hier gibt es noch kein Cashback, keine Empfehlungsstatistik und keine Auszahlung.",
      sessionHint: "Du bist angemeldet.",
      goDashboard: "Zum Konto",
      devNotice: "Entwicklungsumgebung. Es werden keine echten Auszahlungen ausgeführt.",
      copyCode: "Code kopieren",
      codeCopied: "Code kopiert.",
      loading: "Konto wird geladen.",
      accountLink: "Konto",
      footerExample: "Beispiel-Deal",
      footerLegal: "Impressum",
      footerPrivacy: "Datenschutz"
    },
    en: {
      proto: "Prototype. All offers are examples. Purchases through BunDeal are not yet available.",
      skip: "Skip to content",
      navProcess: "Process",
      navExample: "Example",
      navAccount: "Sign in",
      navLegal: "Legal notice",
      loginEyebrow: "Account",
      loginTitle: "Sign in",
      loginLead: "Sign in before you later open a merchant link. Cashback is not calculated in this phase.",
      email: "Email",
      loginIdentifier: "Username or email",
      password: "Password",
      loginSubmit: "Log in",
      staySignedIn: "Stay signed in",
      loginFailed: "The username, email or password is not correct.",
      missingConfig: "Sign-in is not connected in this public preview yet.",
      goRegister: "Create account",
      goReset: "Forgot password",
      goLogin: "Back to sign in",
      registerEyebrow: "Account",
      registerTitle: "Create account",
      registerLead: "The referral code is created on the server. A creator role starts only after review.",
      creatorApply: "I want to be reviewed as a creator",
      creatorChannel: "Channel",
      creatorHint: "For example a channel name. Do not put an email here.",
      username: "Username",
      usernameHint: "Required. 3 to 30 characters: letters, digits and underscore. This name appears on your deals.",
      stayHint: "This device remembers the sign-in.",
      creatorChoiceHint: "The role starts only after review.",
      inviteBannerTitle: "You are invited",
      inviteBannerBody: "After registration this invite stays linked to your account.",
      displayName: "Display name",
      displayNameHint: "Optional, at most 80 characters.",
      passwordAgain: "Repeat password",
      registerSubmit: "Create account",
      passwordShort: "The password needs at least 8 characters.",
      passwordMismatch: "The passwords do not match.",
      usernameInvalid: "The username is required: 3 to 30 letters, digits or underscores.",
      displayNameInvalid: "The display name can have at most 80 characters.",
      usernameTaken: "This username is invalid or already taken.",
      alreadyRegistered: "An account already exists for this email.",
      registerConfirm: "Check your inbox and confirm the email. You can sign in afterwards.",
      registerFailed: "The account could not be created.",
      resetEyebrow: "Account",
      resetTitle: "Reset password",
      resetLead: "The link only returns to an allowlisted address of this website.",
      resetSubmit: "Send link",
      resetSent: "If an account exists for this email, the link is on its way. Locally it arrives in Mailpit.",
      resetFailed: "The link could not be requested.",
      originNotAllowed: "Open this page through http://127.0.0.1:4173 or https://bundeal.de so the link is allowed.",
      newPasswordTitle: "New password",
      newPasswordLead: "Choose a new password with at least 8 characters.",
      newPasswordSubmit: "Save password",
      passwordSaved: "The password is saved.",
      passwordSaveFailed: "The password could not be saved.",
      dashboardEyebrow: "Account",
      dashboardTitle: "Your account",
      dashboardLead: "Your cashback, purchases and referrals. A payout is not sent from here.",
      tabMenu: "Menu",
      tabInvite: "Invite",
      tabCreate: "Create",
      tabLogin: "Log in",
      metricPending: "Pending",
      metricPendingHint: "Confirmed, not released yet",
      metricAvailable: "Available",
      metricAvailableHint: "Released, not paid out",
      metricPurchases: "Purchases",
      metricPurchasesHint: "Recorded purchases",
      metricReferrals: "Referrals",
      metricReferralsHint: "Active referrals",
      payoutTitle: "Payouts",
      payoutNote: "BunDeal sends a confirmed amount later by SEPA. This page does not start the transfer.",
      roleCreator: "Creator",
      emailLabel: "Email",
      roleLabel: "Role",
      roleUser: "User",
      roleAdmin: "Admin",
      roleSuperadmin: "Superadmin",
      referralLabel: "Referral code",
      referralHint: "The code stays fixed and is created on the server.",
      saveProfile: "Save details",
      profileSaved: "The details are saved.",
      profileFailed: "The details could not be saved.",
      avatarTitle: "Profile picture",
      avatarHint: "JPEG, PNG or WebP, up to 2 MB. The picture is also visible beside deals you publish.",
      avatarChoose: "Choose picture",
      avatarRemove: "Remove picture",
      avatarUploading: "Uploading profile picture.",
      avatarSaved: "The profile picture is saved.",
      avatarRemoved: "The profile picture was removed.",
      avatarInvalid: "Choose a JPEG, PNG or WebP image up to 2 MB.",
      avatarFailed: "The profile picture could not be saved.",
      logout: "Log out",
      deleteAccount: "Delete account",
      deleteAccountConfirm: "Delete this account? The sign-in and profile are removed. Published deals stay online.",
      deleteAccountFailed: "The account could not be deleted.",
      deleteAccountOwner: "This account cannot be deleted here.",
      deleteAccountBalance: "There is still an open balance. The account stays until that is settled.",
      noUsername: "not chosen yet",
      laterTitle: "Not in this phase",
      laterBody: "There is no cashback, referral statistic or payout here yet.",
      sessionHint: "You are signed in.",
      goDashboard: "Go to account",
      devNotice: "Development environment. No real payouts are made.",
      copyCode: "Copy code",
      codeCopied: "Code copied.",
      loading: "Loading account.",
      accountLink: "Account",
      footerExample: "Example deal",
      footerLegal: "Legal notice",
      footerPrivacy: "Privacy"
    }
  };

  function t(key) {
    return (copy[lang] && copy[lang][key]) || key;
  }

  function withLang(pageName) {
    if (lang !== "en") return pageName;
    return pageName + (pageName.indexOf("?") === -1 ? "?lang=en" : "&lang=en");
  }

  function applyI18n() {
    document.documentElement.lang = lang;
    document.title = t(page + "Title") + " – BunDeal";
    document.querySelectorAll("[data-i18n]").forEach(function (element) {
      element.textContent = t(element.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-href-de]").forEach(function (element) {
      var href = lang === "en" ? element.getAttribute("data-href-en") : element.getAttribute("data-href-de");
      if (href) element.setAttribute("href", href);
    });
    var languageSwitch = document.querySelector("[data-language-switch]");
    var currentPage = window.location.pathname.split("/").pop() || "login.html";
    if (languageSwitch) {
      var kept = new URLSearchParams();
      ["einladung", "ref"].forEach(function (key) {
        var value = (params.get(key) || "").toLowerCase();
        if (/^[a-z0-9]{10}$/.test(value)) kept.set(key, value);
      });
      if (lang === "en") {
        languageSwitch.textContent = "DE";
        languageSwitch.setAttribute("href", currentPage + (kept.toString() ? "?" + kept.toString() : ""));
        languageSwitch.lang = "de";
        languageSwitch.setAttribute("aria-label", "Zur deutschen Sprache");
      } else {
        kept.set("lang", "en");
        languageSwitch.textContent = "EN";
        languageSwitch.setAttribute("href", currentPage + "?" + kept.toString());
        languageSwitch.lang = "en";
        languageSwitch.setAttribute("aria-label", "Switch to English");
      }
    }
  }

  function client() {
    return window.bundealSupabase || null;
  }

  function setStatus(element, message, isError) {
    if (!element) return;
    element.textContent = message || "";
    element.className = isError ? "form-error" : "status";
  }

  function requireClient(statusElement) {
    if (client()) return true;
    setStatus(statusElement, t("missingConfig"), true);
    return false;
  }

  function showDevNotice() {
    var notice = document.querySelector("[data-dev-notice]");
    var config = window.BUNDEAL_SUPABASE;
    if (notice && config && config.environment === "development") notice.hidden = false;
  }

  function passwordChecks(password, repeated) {
    if (!password || password.length < 8) return t("passwordShort");
    if (repeated !== undefined && password !== repeated) return t("passwordMismatch");
    return "";
  }

  function mapSignUpError(error) {
    var message = String((error && error.message) || "").toLowerCase();
    if (message.indexOf("already") !== -1 || message.indexOf("registered") !== -1) return t("alreadyRegistered");
    if (message.indexOf("username") !== -1 || message.indexOf("duplicate") !== -1 || message.indexOf("unique") !== -1) return t("usernameTaken");
    if (message.indexOf("creator request") !== -1) return t("creatorHint");
    if (message.indexOf("password") !== -1) return t("passwordShort");
    return t("registerFailed");
  }

  function rememberStay(form) {
    var box = form.querySelector("[name='stay']");
    var stay = !box || box.checked;
    var previous = "1";
    try {
      previous = localStorage.getItem("bundeal-stay") || "1";
      localStorage.setItem("bundeal-stay", stay ? "1" : "0");
    } catch (error) {}
    return previous;
  }

  function restoreStay(previous) {
    try { localStorage.setItem("bundeal-stay", previous); } catch (error) {}
  }

  function bindLogin() {
    var form = document.querySelector("[data-auth-form='login']");
    var statusElement = document.querySelector("[data-auth-status]");
    if (!form) return;
    var stayBox = form.querySelector("[name='stay']");
    if (stayBox) {
      try { stayBox.checked = localStorage.getItem("bundeal-stay") !== "0"; } catch (error) {}
    }
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!requireClient(statusElement)) return;
      var button = form.querySelector("button");
      button.disabled = true;
      var previousStay = rememberStay(form);
      var identifier = form.email.value.trim();
      var resolveEmail = utils.loginEmail
        ? utils.loginEmail(client(), identifier)
        : Promise.resolve(identifier.indexOf("@") === -1 ? "" : identifier);
      resolveEmail.then(function (resolved) {
        if (!resolved) return { error: { message: "invalid" }, data: {} };
        return client().auth.signInWithPassword({
          email: resolved,
          password: form.password.value
        });
      }).then(function (result) {
        button.disabled = false;
        if (result.error || !result.data.session) {
          restoreStay(previousStay);
          setStatus(statusElement, t("loginFailed"), true);
          return;
        }
        var nextPage = utils.safeNext(params.get("next"));
        var dealSlug = utils.safeSlug(params.get("slug"));
        var referralCode = params.get("ref") || "";
        if (nextPage === "deal.html" && dealSlug) {
          nextPage = "deal.html?slug=" + encodeURIComponent(dealSlug);
          if (/^[a-z0-9]{10}$/.test(referralCode)) nextPage += "&ref=" + encodeURIComponent(referralCode);
          var campaignCode = params.get("c") || "";
          if (/^[a-z0-9]{10}$/.test(campaignCode)) nextPage += "&c=" + encodeURIComponent(campaignCode);
        }
        window.location.assign(withLang(nextPage));
      }).catch(function () {
        button.disabled = false;
        restoreStay(previousStay);
        setStatus(statusElement, t("loginFailed"), true);
      });
    });
  }

  function bindRegister() {
    var form = document.querySelector("[data-auth-form='register']");
    var statusElement = document.querySelector("[data-auth-status]");
    if (!form) return;
    var inviteCode = (params.get("einladung") || params.get("ref") || "").toLowerCase();
    var inviteBanner = document.querySelector("[data-invite-banner]");
    if (inviteBanner && /^[a-z0-9]{10}$/.test(inviteCode)) inviteBanner.hidden = false;
    var creatorToggle = form.querySelector("[name='creatorRequest']");
    var creatorChannel = form.querySelector("[data-creator-channel]");
    if (creatorToggle && creatorChannel) {
      creatorToggle.addEventListener("change", function () {
        creatorChannel.hidden = !creatorToggle.checked;
        var field = creatorChannel.querySelector("textarea");
        if (field) field.required = creatorToggle.checked;
      });
    }
    var stayBox = form.querySelector("[name='stay']");
    if (stayBox) {
      try { stayBox.checked = localStorage.getItem("bundeal-stay") !== "0"; } catch (error) {}
    }
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!requireClient(statusElement)) return;
      var named = utils.accountName ? utils.accountName(form.username.value) : null;
      var passwordError = passwordChecks(form.password.value, form.password2.value);
      if (passwordError) {
        setStatus(statusElement, passwordError, true);
        return;
      }
      if (!named) {
        setStatus(statusElement, t("usernameInvalid"), true);
        return;
      }

      var metadata = {
        username: named.username,
        display_name: named.display
      };
      if (form.creatorRequest && form.creatorRequest.checked) {
        var channel = form.channel.value.trim();
        if (channel.length < 8 || channel.length > 160) {
          setStatus(statusElement, t("creatorHint"), true);
          return;
        }
        metadata.creator_request = channel;
      }
      var options = { data: metadata };
      var emailRedirect = utils.callbackUrl(window.location.origin, "login.html");
      if (emailRedirect) options.emailRedirectTo = emailRedirect;

      var button = form.querySelector("button");
      button.disabled = true;
      var previousStay = rememberStay(form);
      client().auth.signUp({
        email: form.email.value.trim(),
        password: form.password.value,
        options: options
      }).then(function (result) {
        button.disabled = false;
        if (result.error) {
          restoreStay(previousStay);
          setStatus(statusElement, mapSignUpError(result.error), true);
          return;
        }
        if (result.data.session) {
          window.location.assign(withLang("dashboard.html"));
          return;
        }
        setStatus(statusElement, t("registerConfirm"), false);
      }).catch(function () {
        button.disabled = false;
        restoreStay(previousStay);
        setStatus(statusElement, t("registerFailed"), true);
      });
    });
  }

  function showNewPasswordForm() {
    var requestForm = document.querySelector("[data-auth-form='recover']");
    var newForm = document.querySelector("[data-auth-form='new-password']");
    if (requestForm) requestForm.hidden = true;
    if (newForm) newForm.hidden = false;
  }

  function bindReset() {
    var requestForm = document.querySelector("[data-auth-form='recover']");
    var newForm = document.querySelector("[data-auth-form='new-password']");
    var statusElement = document.querySelector("[data-auth-status]");
    var sessionHint = document.querySelector("[data-session-hint]");
    if (!requestForm || !newForm) return;
    if (!requireClient(statusElement)) return;

    var recovery = window.location.hash.indexOf("type=recovery") !== -1;
    client().auth.onAuthStateChange(function (event, session) {
      if (event === "PASSWORD_RECOVERY") {
        recovery = true;
        showNewPasswordForm();
      }
      if (session && sessionHint && !recovery) sessionHint.hidden = false;
    });

    requestForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var redirectTo = utils.callbackUrl(window.location.origin, "reset-password.html");
      if (!redirectTo) {
        setStatus(statusElement, t("originNotAllowed"), true);
        return;
      }
      var button = requestForm.querySelector("button");
      button.disabled = true;
      client().auth.resetPasswordForEmail(requestForm.email.value.trim(), {
        redirectTo: redirectTo
      }).then(function (result) {
        button.disabled = false;
        if (result.error) {
          setStatus(statusElement, t("resetFailed"), true);
          return;
        }
        setStatus(statusElement, t("resetSent"), false);
      }).catch(function () {
        button.disabled = false;
        setStatus(statusElement, t("resetFailed"), true);
      });
    });

    newForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var passwordError = passwordChecks(newForm.password.value, newForm.password2.value);
      if (passwordError) {
        setStatus(statusElement, passwordError, true);
        return;
      }
      var button = newForm.querySelector("button");
      button.disabled = true;
      client().auth.updateUser({ password: newForm.password.value }).then(function (result) {
        button.disabled = false;
        if (result.error) {
          setStatus(statusElement, t("passwordSaveFailed"), true);
          return;
        }
        setStatus(statusElement, t("passwordSaved"), false);
        window.setTimeout(function () {
          window.location.assign(withLang("dashboard.html"));
        }, 600);
      }).catch(function () {
        button.disabled = false;
        setStatus(statusElement, t("passwordSaveFailed"), true);
      });
    });
  }

  function bindDashboard() {
    var statusElement = document.querySelector("[data-auth-status]");
    var form = document.querySelector("[data-auth-form='profile']");
    if (!form) return;
    if (!requireClient(statusElement)) return;
    setStatus(statusElement, t("loading"), false);

    client().auth.getSession().then(function (result) {
      var session = result.data.session;
      if (!session) {
        window.location.assign(withLang("login.html") + (lang === "en" ? "&next=dashboard.html" : "?next=dashboard.html"));
        return;
      }
      return loadDashboard(session);
    }).catch(function () {
      setStatus(statusElement, t("profileFailed"), true);
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var named = utils.accountName ? utils.accountName(form.username.value) : null;
      if (!named) {
        setStatus(statusElement, t("usernameInvalid"), true);
        return;
      }
      var button = form.querySelector("[data-save-profile]");
      button.disabled = true;
      client().auth.getSession().then(function (result) {
        var session = result.data.session;
        if (!session) {
          window.location.assign(lang === "en" ? "login.html?lang=en&next=dashboard.html" : "login.html?next=dashboard.html");
          return null;
        }
        return client().from("profiles").update({
          username: named.username,
          display_name: named.display
        }).eq("id", session.user.id);
      }).then(function (updateResult) {
        button.disabled = false;
        if (!updateResult) return;
        if (updateResult.error) {
          var updateMessage = String(updateResult.error.message || "").toLowerCase();
          var usernameTaken = updateMessage.indexOf("unique") !== -1 || updateMessage.indexOf("duplicate") !== -1 || updateMessage.indexOf("username") !== -1;
          setStatus(statusElement, usernameTaken ? t("usernameTaken") : t("profileFailed"), true);
          return;
        }
        setStatus(statusElement, t("profileSaved"), false);
        if (window.bundealRefreshAccountMenu) window.bundealRefreshAccountMenu();
      }).catch(function () {
        button.disabled = false;
        setStatus(statusElement, t("profileFailed"), true);
      });
    });

    var avatarInput = document.querySelector("[data-avatar-input]");
    if (avatarInput) {
      avatarInput.addEventListener("change", function () {
        var file = avatarInput.files && avatarInput.files[0];
        var allowed = ["image/jpeg", "image/png", "image/webp"];
        if (!file || allowed.indexOf(file.type) === -1 || file.size > 2097152) {
          setAvatarStatus(t("avatarInvalid"), true);
          avatarInput.value = "";
          return;
        }
        setAvatarStatus(t("avatarUploading"), false);
        avatarInput.disabled = true;
        var activeSession;
        var objectPath;
        client().auth.getSession().then(function (result) {
          activeSession = result.data.session;
          if (!activeSession) throw new Error("session");
          objectPath = activeSession.user.id + "/avatar";
          return client().storage.from("profile-avatars").upload(objectPath, file, {
            upsert: true,
            cacheControl: "3600",
            contentType: file.type
          });
        }).then(function (uploadResult) {
          if (uploadResult.error) throw uploadResult.error;
          var publicResult = client().storage.from("profile-avatars").getPublicUrl(objectPath);
          var publicUrl = publicResult && publicResult.data && publicResult.data.publicUrl;
          if (!publicUrl) throw new Error("url");
          return client().from("profiles").update({ avatar_url: publicUrl }).eq("id", activeSession.user.id);
        }).then(function (updateResult) {
          if (updateResult.error) throw updateResult.error;
          setAvatarStatus(t("avatarSaved"), false);
          return loadDashboard(activeSession);
        }).then(function () {
          if (window.bundealRefreshAccountMenu) window.bundealRefreshAccountMenu();
        }).catch(function () {
          setAvatarStatus(t("avatarFailed"), true);
        }).finally(function () {
          avatarInput.disabled = false;
          avatarInput.value = "";
        });
      });
    }

    var avatarRemove = document.querySelector("[data-avatar-remove]");
    if (avatarRemove) {
      avatarRemove.addEventListener("click", function () {
        avatarRemove.disabled = true;
        var activeSession;
        var objectPath;
        client().auth.getSession().then(function (result) {
          activeSession = result.data.session;
          if (!activeSession) throw new Error("session");
          objectPath = activeSession.user.id + "/avatar";
          return client().storage.from("profile-avatars").remove([objectPath]);
        }).then(function (removeResult) {
          if (removeResult.error) throw removeResult.error;
          return client().from("profiles").update({ avatar_url: null }).eq("id", activeSession.user.id);
        }).then(function (updateResult) {
          if (updateResult.error) throw updateResult.error;
          setAvatarStatus(t("avatarRemoved"), false);
          return loadDashboard(activeSession);
        }).then(function () {
          if (window.bundealRefreshAccountMenu) window.bundealRefreshAccountMenu();
        }).catch(function () {
          setAvatarStatus(t("avatarFailed"), true);
        }).finally(function () {
          avatarRemove.disabled = false;
        });
      });
    }

    var deleteAccount = document.querySelector("[data-delete-account]");
    if (deleteAccount) {
      deleteAccount.addEventListener("click", function () {
        if (!window.confirm(t("deleteAccountConfirm"))) return;
        var statusElement = document.querySelector("[data-auth-status]");
        deleteAccount.disabled = true;
        client().rpc("delete_own_account").then(function (result) {
          if (result.error) {
            var reason = result.error.message || "";
            var message = reason.indexOf("owner account") !== -1 ? t("deleteAccountOwner")
              : reason.indexOf("payout balance") !== -1 ? t("deleteAccountBalance")
              : t("deleteAccountFailed");
            setStatus(statusElement, message, true);
            deleteAccount.disabled = false;
            return null;
          }
          return client().auth.signOut();
        }).then(function (done) {
          if (done) window.location.assign(withLang("index.html"));
        }).catch(function () {
          setStatus(statusElement, t("deleteAccountFailed"), true);
          deleteAccount.disabled = false;
        });
      });
    }

    var copyButton = document.querySelector("[data-copy-code]");
    if (copyButton) {
      copyButton.addEventListener("click", function () {
        var code = document.querySelector("[data-referral-code]");
        var value = code ? code.value : "";
        if (!value || !navigator.clipboard) return;
        navigator.clipboard.writeText(value).then(function () {
          setStatus(statusElement, t("codeCopied"), false);
        });
      });
    }
  }

  function setAvatarStatus(message, isError) {
    var element = document.querySelector("[data-avatar-status]");
    if (!element) return;
    element.textContent = message || "";
    element.className = isError ? "form-error" : "status";
  }

  function renderDashboardAvatar(profile, session) {
    var image = document.querySelector("[data-avatar-preview]");
    var fallback = document.querySelector("[data-avatar-fallback]");
    var remove = document.querySelector("[data-avatar-remove]");
    if (!image || !fallback) return;
    var displayName = (profile.display_name || profile.username || (session.user.email || "").split("@")[0] || "?").trim();
    fallback.textContent = displayName.charAt(0).toUpperCase() || "?";
    var avatarUrl = typeof profile.avatar_url === "string" ? profile.avatar_url.trim() : "";
    if (avatarUrl) {
      image.src = avatarUrl + (avatarUrl.indexOf("profile-avatars") !== -1 ? "?v=" + encodeURIComponent(profile.updated_at || Date.now()) : "");
      image.hidden = false;
      fallback.hidden = true;
      image.onerror = function () {
        image.hidden = true;
        fallback.hidden = false;
      };
    } else {
      image.removeAttribute("src");
      image.hidden = true;
      fallback.hidden = false;
    }
    if (remove) remove.hidden = !avatarUrl;
  }

  function loadDashboard(session) {
    var statusElement = document.querySelector("[data-auth-status]");
    var form = document.querySelector("[data-auth-form='profile']");
    var email = document.querySelector("[data-account-email]");
    var role = document.querySelector("[data-account-role]");
    var referral = document.querySelector("[data-referral-code]");
    var accountLink = document.querySelector("[data-account-link]");
    if (email) email.textContent = session.user.email || "";
    if (accountLink) {
      accountLink.textContent = t("accountLink");
      accountLink.setAttribute("href", withLang("dashboard.html"));
      accountLink.setAttribute("aria-current", "page");
    }

    return Promise.all([
      client().from("profiles").select("username, display_name, referral_code, avatar_url, updated_at").eq("id", session.user.id).maybeSingle(),
      client().from("user_roles").select("role").eq("user_id", session.user.id)
    ]).then(function (results) {
      var profileResult = results[0];
      var roleResult = results[1];
      if (profileResult.error || !profileResult.data) {
        setStatus(statusElement, t("profileFailed"), true);
        return;
      }
      form.username.value = profileResult.data.display_name || profileResult.data.username || "";
      renderDashboardAvatar(profileResult.data, session);
      if (referral) referral.value = profileResult.data.referral_code || "";
      var roles = roleResult.data || [];
      var isSuperadmin = roles.some(function (entry) { return entry.role === "superadmin"; });
      var isAdmin = isSuperadmin || roles.some(function (entry) { return entry.role === "admin"; });
      var isCreator = roles.some(function (entry) { return entry.role === "creator"; });
      if (role) role.textContent = isSuperadmin ? t("roleSuperadmin") : (isAdmin ? t("roleAdmin") : (isCreator ? t("roleCreator") : t("roleUser")));
      setStatus(statusElement, "", false);
    });
  }

  applyI18n();
  showDevNotice();
  if (page === "login") bindLogin();
  if (page === "register") bindRegister();
  if (page === "reset") bindReset();
  if (page === "dashboard") bindDashboard();
})();
