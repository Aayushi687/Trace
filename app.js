/**
 * TRACE — Main Application Entry Point
 * Technologies: HTML5, CSS3, Bootstrap 5, Vanilla JavaScript
 *
 * Scope of Current Stage:
 *  - Preserved Landing Page (Hero, 3D Orb, 3 Steps, Features, About)
 *  - Redesigned Futuristic Authentication Experience (Sign In, Create Account, Forgot Password)
 *  - Clearly Labelled DEMO Authentication & Session Persistence (localStorage)
 *  - Protected Workspace Navigation & Logout
 *
 * Note: This is a browser-based demo prototype only. It is NOT production security.
 */

(() => {
  "use strict";

  const THEME_STORAGE_KEY = "trace_theme";
  const DEMO_ACCOUNTS_KEY = "trace_demo_accounts";
  const DEMO_SESSION_KEY = "trace_demo_session";

  // Predefined Demo Professor Accounts (Prototype Only)
  const DEFAULT_DEMO_ACCOUNTS = [
    {
      id: "demo-prof-01",
      name: "Dr. Maya Lin",
      department: "Computer Science",
      email: "professor@trace.demo",
      demoCode: "TraceDemo2026",
    },
    {
      id: "demo-prof-02",
      name: "Prof. Alan Brooks",
      department: "Data Science",
      email: "faculty.b@trace.demo",
      demoCode: "TraceDemo2026",
    },
  ];
  const DEFAULT_DEMO_ACCOUNT = DEFAULT_DEMO_ACCOUNTS[0];

  const PAGE_TITLES = {
    dashboard: "Dashboard",
    upload: "Upload Submissions",
    analysis: "Analysis Progress",
    results: "Similarity Results",
    compare: "Compare Documents",
    history: "Analysis History",
    settings: "Settings",
  };

  const state = {
    activeView: "landing", // "landing" | "auth" | "workspace"
    activeAuthPanel: "signin", // "signin" | "signup" | "forgot"
    activePage: "dashboard",
    session: null,
    forgotVerifiedEmail: null,
    uploadedDocs: [], // Account-scoped submissions restored from IndexedDB
    savedAnalyses: [], // Account-scoped complete analyses restored from IndexedDB
    activeAnalysisId: null,
    analysis: {
      isRunning: false,
      totalSubmissions: 0,
      validCount: 0,
      flaggedCount: 0,
      pairs: [],
      counts: { high: 0, moderate: 0, low: 0 },
    },
    resultsFilter: "all",
    resultsSearch: "",
    selectedPairIndex: 0,
    activePassageIndex: 0,
    history: [], // Lightweight metadata synced with localStorage
  };

  const els = {};

  function cacheElements() {
    const ids = [
      "landingView",
      "landingSignInBtn",
      "authView",
      "authAlertBanner",
      "fillDemoCredsBtn",
      "fillDemoCredsBBtn",
      "signInForm",
      "signInEmail",
      "signInPassword",
      "signUpForm",
      "signUpName",
      "signUpInstitution",
      "signUpEmail",
      "signUpPassword",
      "signUpConfirm",
      "forgotForm",
      "forgotEmail",
      "forgotResetFields",
      "forgotNewPassword",
      "forgotSubmitBtn",
      "workspaceShellView",
      "workspaceBreadcrumb",
      "sidebarUserName",
      "sidebarUserEmail",
      "topbarAvatar",
      "topbarUserName",
      "dashboardGreeting",
      "kpiTotalSubmissions",
      "kpiSubmissionsMeta",
      "kpiPairsCompared",
      "kpiPairsMeta",
      "kpiPairsReview",
      "kpiReviewMeta",
      "kpiAttentionFiles",
      "kpiAttentionMeta",
      "dashboardDonutSvg",
      "donutTotalValue",
      "dashboardDonutLegend",
      "dashboardRankedPairs",
      "dashboardRecentBody",
      "dashboardSavedDocsList",
      "uploadDropZone",
      "uploadFileInput",
      "browseFilesBtn",
      "clearAllFilesBtn",
      "extractionStatusBox",
      "extractionStatusText",
      "extractionProgressPct",
      "extractionProgressBar",
      "uploadNoticeBox",
      "uploadedFilesCount",
      "uploadedValidationSummary",
      "uploadedFilesList",
      "analyseReadinessNote",
      "runAnalysisBtn",
      "analysisStagePill",
      "analysisMainHeading",
      "analysisMainSubtext",
      "analysisLiveDetail",
      "analysisLivePercent",
      "analysisLiveBar",
      "analysisStagesList",
      "analysisDoneActions",
      "resCountAll",
      "resCountHigh",
      "resCountMod",
      "resCountLow",
      "resultsSearchInput",
      "resultsTableBody",
      "resultsEmptyNotice",
      "comparePairSelect",
      "compareScoreBadge",
      "comparePairTitle",
      "comparePairMeta",
      "prevPassageBtn",
      "nextPassageBtn",
      "passageCounterLabel",
      "passageJumpPills",
      "compareDocAName",
      "compareDocAWords",
      "compareDocABody",
      "compareDocBName",
      "compareDocBWords",
      "compareDocBBody",
      "compareExcerptsList",
      "historyTableBody",
      "settingsUserId",
      "settingsUserName",
      "settingsUserEmail",
      "settingsUserDept",
      "clearModalAccountEmail",
      "confirmClearAccountDataBtn",
      "toastBanner",
      "lilyHelperDrawer",
      "lilyHelperToggleBtn",
      "lilyHelperCloseBtn",
      "lilyMessages",
      "lilyChipsContainer",
      "lilyChatForm",
      "lilyChatInput",
      "traceIntroOverlay",
      "traceIntroCanvas",
      "traceIntroWordmark",
      "traceIntroSkipBtn",
    ];
    for (const id of ids) {
      els[id] = document.getElementById(id);
    }
  }

  /* ========================================================================
     1. THEME SYSTEM (Dark Navy + Purple/Blue vs White + Soft Lavender)
     ======================================================================== */
  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
      saved = null;
    }

    if (saved === "light" || saved === "dark") {
      applyTheme(saved, false);
      return;
    }

    const prefersLight =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
    applyTheme(prefersLight ? "light" : "dark", false);
  }

  function applyTheme(theme, persist = true) {
    const safeTheme = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", safeTheme);
    document.documentElement.setAttribute("data-bs-theme", safeTheme);

    if (persist) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, safeTheme);
      } catch {
        // Ignore storage errors cleanly
      }
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") || "dark";
    applyTheme(current === "dark" ? "light" : "dark", true);
  }

  /* ========================================================================
     2. DEMO AUTHENTICATION STORAGE HELPERS (Prototype Only)
     ======================================================================== */
  function getDemoAccounts() {
    let accounts = [];
    try {
      const raw = localStorage.getItem(DEMO_ACCOUNTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          accounts = parsed.filter((a) => a && a.id && a.email);
        }
      }
    } catch {
      accounts = [];
    }

    let changed = false;
    for (const seed of DEFAULT_DEMO_ACCOUNTS) {
      if (!accounts.some((a) => a.email.toLowerCase() === seed.email.toLowerCase())) {
        accounts.push({ ...seed });
        changed = true;
      }
    }
    if (changed || accounts.length === 0) {
      saveDemoAccounts(accounts);
    }
    return accounts;
  }

  function saveDemoAccounts(accounts) {
    try {
      localStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch {
      // Ignore storage quota errors
    }
  }

  function getActiveSession() {
    if (state.session && state.session.email) return state.session;
    try {
      const raw = localStorage.getItem(DEMO_SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.email && parsed.name) {
        state.session = parsed;
        return parsed;
      }
    } catch {
      return null;
    }
    return null;
  }

  function saveSession(account) {
    const session = {
      id: account.id,
      name: account.name,
      department: account.department || "Faculty",
      email: account.email,
      signedInAt: new Date().toISOString(),
      isDemoSession: true,
    };
    state.session = session;
    try {
      localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage quota errors
    }
    return session;
  }

  function clearSession() {
    state.session = null;
    try {
      localStorage.removeItem(DEMO_SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  /* ========================================================================
     3. UI FEEDBACK & VIEW ROUTING (Protected Workspace Guard)
     ======================================================================== */
  let toastTimer = null;
  function showToast(message) {
    if (!els.toastBanner) return;
    els.toastBanner.textContent = message;
    els.toastBanner.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toastBanner.classList.remove("is-visible");
    }, 3200);
  }

  function showAuthAlert(type, message) {
    if (!els.authAlertBanner) return;
    const typeClass =
      type === "success"
        ? "trace-alert-success"
        : type === "info"
        ? "trace-alert-info"
        : "trace-alert-error";
    els.authAlertBanner.className = `trace-alert mb-4 ${typeClass}`;
    els.authAlertBanner.textContent = message;
    els.authAlertBanner.classList.remove("d-none");
  }

  function clearAuthAlert() {
    if (!els.authAlertBanner) return;
    els.authAlertBanner.classList.add("d-none");
    els.authAlertBanner.textContent = "";
  }

  function hideAllTopViews() {
    els.landingView.classList.add("d-none");
    els.authView.classList.add("d-none");
    els.workspaceShellView.classList.add("d-none");
  }

  function showLandingView() {
    state.activeView = "landing";
    hideAllTopViews();
    els.landingView.classList.remove("is-entering-workspace");
    els.landingView.classList.remove("d-none");
    updateSessionUI();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function showAuthView(panel = "signin", alert = null) {
    state.activeView = "auth";
    hideAllTopViews();
    els.authView.classList.remove("d-none");
    switchAuthPanel(panel, !alert);
    if (alert) {
      showAuthAlert(alert.type, alert.message);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function switchAuthPanel(panel, clearAlert = true) {
    const valid = ["signin", "signup", "forgot"];
    const target = valid.includes(panel) ? panel : "signin";
    state.activeAuthPanel = target;

    valid.forEach((name) => {
      const el = document.getElementById(`auth-page-${name}`);
      if (el) el.classList.toggle("is-active", name === target);
    });

    if (target !== "forgot") {
      resetForgotFlowUI();
    }
    if (clearAlert) {
      clearAuthAlert();
    }
  }

  /**
   * Protected Workspace Guard:
   * Prevents unauthenticated access and restores persisted account data.
   */
  async function enterProtectedWorkspace(pageName = "dashboard") {
    const session = getActiveSession();
    if (!session) {
      showAuthView("signin", {
        type: "info",
        message: "Please sign in with the demo professor account to access the workspace.",
      });
      return false;
    }

    state.activeView = "workspace";
    hideAllTopViews();
    els.workspaceShellView.classList.remove("d-none");
    updateSessionUI();
    switchWorkspacePage(pageName);
    await restoreAccountWorkspace(session.id);
    window.scrollTo({ top: 0, behavior: "instant" });
    return true;
  }

  function switchWorkspacePage(pageName) {
    // Enforce auth guard even on direct in-page navigation calls
    if (!getActiveSession()) {
      showAuthView("signin", {
        type: "info",
        message: "Your demo session ended. Please sign in to continue.",
      });
      return;
    }

    const validPages = Object.keys(PAGE_TITLES);
    const target = validPages.includes(pageName) ? pageName : "dashboard";
    state.activePage = target;

    validPages.forEach((name) => {
      const section = document.getElementById(`workspace-page-${name}`);
      if (section) section.classList.toggle("is-active", name === target);
    });

    document.querySelectorAll(".sidebar-nav-btn[data-page]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-page") === target);
    });

    if (els.workspaceBreadcrumb) {
      els.workspaceBreadcrumb.textContent = PAGE_TITLES[target] || "TRACE";
    }
  }

  function updateSessionUI() {
    const session = getActiveSession();

    if (els.landingSignInBtn) {
      els.landingSignInBtn.textContent = session ? "Workspace" : "Sign In";
    }

    if (!session) return;

    const initial = session.name.trim().charAt(0).toUpperCase() || "P";
    if (els.sidebarUserName) els.sidebarUserName.textContent = session.name;
    if (els.sidebarUserEmail) els.sidebarUserEmail.textContent = session.email;
    if (els.topbarAvatar) els.topbarAvatar.textContent = initial;
    if (els.topbarUserName) els.topbarUserName.textContent = session.name;
    if (els.dashboardGreeting) {
      els.dashboardGreeting.textContent = `Welcome back, ${session.name}!`;
    }
    if (els.settingsUserId) els.settingsUserId.textContent = session.id;
    if (els.settingsUserName) els.settingsUserName.textContent = session.name;
    if (els.settingsUserEmail) els.settingsUserEmail.textContent = session.email;
    if (els.settingsUserDept) {
      els.settingsUserDept.textContent = session.department || "Faculty";
    }
    if (els.clearModalAccountEmail) {
      els.clearModalAccountEmail.textContent = session.email;
    }
  }

  /* ========================================================================
     4. AUTH FORM HANDLERS & PASSWORD VISIBILITY TOGGLES
     ======================================================================== */
  function handleTogglePassword(btn) {
    const targetId = btn.getAttribute("data-toggle-pw");
    const input = document.getElementById(targetId);
    if (!input) return;

    const currentlyHidden = input.type === "password";
    input.type = currentlyHidden ? "text" : "password";
    btn.setAttribute("aria-pressed", currentlyHidden ? "true" : "false");
    btn.setAttribute("aria-label", currentlyHidden ? "Hide password" : "Show password");
  }

  function handleSignInSubmit(e) {
    e.preventDefault();
    clearAuthAlert();

    const email = els.signInEmail.value.trim().toLowerCase();
    const passcode = els.signInPassword.value;

    if (!isValidEmail(email)) {
      showAuthAlert("error", "Please enter a valid academic email address.");
      els.signInEmail.focus();
      return;
    }

    if (!passcode) {
      showAuthAlert("error", "Please enter your demo passcode.");
      els.signInPassword.focus();
      return;
    }

    const accounts = getDemoAccounts();
    const matched = accounts.find(
      (acc) => acc.email.toLowerCase() === email && acc.demoCode === passcode
    );

    if (!matched) {
      showAuthAlert(
        "error",
        "Invalid demo email or passcode. Click 'Auto-Fill Demo' on the left or create a prototype account."
      );
      return;
    }

    saveSession(matched);
    els.signInPassword.value = "";
    enterProtectedWorkspace("dashboard");
    showToast(`Signed in as ${matched.name} (Demo Session).`);
  }

  function handleSignUpSubmit(e) {
    e.preventDefault();
    clearAuthAlert();

    const name = els.signUpName.value.trim();
    const department = els.signUpInstitution.value.trim() || "Academic Faculty";
    const email = els.signUpEmail.value.trim().toLowerCase();
    const passcode = els.signUpPassword.value;
    const confirm = els.signUpConfirm.value;

    if (name.length < 2) {
      showAuthAlert("error", "Please enter your full name (at least 2 characters).");
      els.signUpName.focus();
      return;
    }

    if (!isValidEmail(email)) {
      showAuthAlert("error", "Please enter a valid email address.");
      els.signUpEmail.focus();
      return;
    }

    if (passcode.length < 6) {
      showAuthAlert("error", "Demo passcode must be at least 6 characters long.");
      els.signUpPassword.focus();
      return;
    }

    if (passcode !== confirm) {
      showAuthAlert("error", "Demo passcodes do not match.");
      els.signUpConfirm.focus();
      return;
    }

    const accounts = getDemoAccounts();
    if (accounts.some((acc) => acc.email.toLowerCase() === email)) {
      showAuthAlert(
        "error",
        "A prototype account with that email already exists. Please sign in instead."
      );
      return;
    }

    const newAccount = {
      id: `demo-${Date.now()}`,
      name,
      department,
      email,
      demoCode: passcode,
    };

    accounts.push(newAccount);
    saveDemoAccounts(accounts);
    saveSession(newAccount);

    els.signUpForm.reset();
    enterProtectedWorkspace("dashboard");
    showToast(`Demo account created! Welcome, ${newAccount.name}.`);
  }

  function resetForgotFlowUI() {
    state.forgotVerifiedEmail = null;
    if (els.forgotResetFields) els.forgotResetFields.classList.add("d-none");
    if (els.forgotNewPassword) els.forgotNewPassword.value = "";
    if (els.forgotSubmitBtn) els.forgotSubmitBtn.textContent = "Verify Demo Account";
  }

  function handleForgotSubmit(e) {
    e.preventDefault();
    clearAuthAlert();

    const email = els.forgotEmail.value.trim().toLowerCase();
    if (!isValidEmail(email)) {
      showAuthAlert("error", "Please enter a valid demo account email.");
      els.forgotEmail.focus();
      return;
    }

    const accounts = getDemoAccounts();
    const accountIdx = accounts.findIndex((acc) => acc.email.toLowerCase() === email);

    if (accountIdx === -1) {
      showAuthAlert(
        "error",
        `No demo account found for ${email}. Try professor@trace.demo or create a new demo account.`
      );
      return;
    }

    // Step 1: Verify demo email exists and reveal reset input
    if (state.forgotVerifiedEmail !== email) {
      state.forgotVerifiedEmail = email;
      els.forgotResetFields.classList.remove("d-none");
      els.forgotSubmitBtn.textContent = "Update Demo Passcode";
      showAuthAlert(
        "info",
        "Demo account found. Enter a new demo passcode below (simulated reset — no email is sent)."
      );
      els.forgotNewPassword.focus();
      return;
    }

    // Step 2: Update demo passcode in localStorage
    const newCode = els.forgotNewPassword.value;
    if (newCode.length < 6) {
      showAuthAlert("error", "New demo passcode must be at least 6 characters.");
      els.forgotNewPassword.focus();
      return;
    }

    accounts[accountIdx].demoCode = newCode;
    saveDemoAccounts(accounts);
    resetForgotFlowUI();
    els.forgotForm.reset();

    switchAuthPanel("signin", false);
    els.signInEmail.value = email;
    els.signInPassword.value = "";
    showAuthAlert(
      "success",
      `Demo passcode updated for ${email}. You can now sign in with your new demo passcode.`
    );
  }

  function handleSignOut() {
    clearSession();
    // Logout clears ONLY temporary session & in-memory UI state;
    // IndexedDB files/analyses and localStorage metadata remain preserved on disk.
    clearInMemoryWorkspaceState();
    showAuthView("signin", {
      type: "success",
      message: "You have been signed out. Your saved submissions and results remain preserved for this account.",
    });
    showToast("Signed out.");
  }

  /* ========================================================================
     5. PHASE 2: PERSISTENT UPLOAD, EXTRACTION, 6-STAGE ENGINE & DASHBOARD
     ======================================================================== */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function clearInMemoryWorkspaceState() {
    state.uploadedDocs = [];
    state.savedAnalyses = [];
    state.activeAnalysisId = null;
    state.analysis = {
      isRunning: false,
      totalSubmissions: 0,
      validCount: 0,
      flaggedCount: 0,
      pairs: [],
      counts: { high: 0, moderate: 0, low: 0 },
    };
    state.resultsFilter = "all";
    state.resultsSearch = "";
    state.selectedPairIndex = 0;
    state.activePassageIndex = 0;
    state.history = [];
    if (els.extractionStatusBox) els.extractionStatusBox.classList.add("d-none");
    if (els.resultsSearchInput) els.resultsSearchInput.value = "";
    showUploadNotice("");
    renderAllWorkspacePanels();
  }

  function hydrateAnalysisIntoActiveView(analysisRecord) {
    if (!analysisRecord) {
      const validDocs = state.uploadedDocs.filter((d) => d.status === "ready");
      state.activeAnalysisId = null;
      state.analysis = {
        isRunning: false,
        totalSubmissions: state.uploadedDocs.length,
        validCount: validDocs.length,
        flaggedCount: state.uploadedDocs.length - validDocs.length,
        pairs: [],
        counts: { high: 0, moderate: 0, low: 0 },
      };
      return;
    }

    const docsById = new Map(state.uploadedDocs.map((d) => [d.id, d]));
    const hydratedPairs = (analysisRecord.pairs || []).map((p) => {
      const storedA = docsById.get(p.docAId);
      const storedB = docsById.get(p.docBId);
      const docA = storedA
        ? { id: storedA.id, name: storedA.name, wordCount: storedA.wordCount, text: storedA.text }
        : {
            id: p.docAId || "",
            name: p.docAName || "Document A",
            wordCount: p.docAWordCount || 0,
            text: "(Original document text is no longer in storage.)",
          };
      const docB = storedB
        ? { id: storedB.id, name: storedB.name, wordCount: storedB.wordCount, text: storedB.text }
        : {
            id: p.docBId || "",
            name: p.docBName || "Document B",
            wordCount: p.docBWordCount || 0,
            text: "(Original document text is no longer in storage.)",
          };

      return {
        ...p,
        docA,
        docB,
        linkedPassages: Array.isArray(p.linkedPassages) ? p.linkedPassages : [],
        matchingExcerpts: Array.isArray(p.matchingExcerpts) ? p.matchingExcerpts : [],
      };
    });

    state.activeAnalysisId = analysisRecord.id;
    state.analysis = {
      isRunning: false,
      totalSubmissions: state.uploadedDocs.length || analysisRecord.totalSubmissions || 0,
      validCount:
        state.uploadedDocs.filter((d) => d.status === "ready").length ||
        analysisRecord.validCount ||
        0,
      flaggedCount:
        state.uploadedDocs.filter((d) => d.status !== "ready").length ||
        analysisRecord.flaggedCount ||
        0,
      pairs: hydratedPairs,
      counts: analysisRecord.counts || {
        high: hydratedPairs.filter((p) => p.category === "high").length,
        moderate: hydratedPairs.filter((p) => p.category === "moderate").length,
        low: hydratedPairs.filter((p) => p.category === "low").length,
      },
    };
    state.selectedPairIndex = 0;
    state.activePassageIndex = 0;
  }

  /**
   * Restore all persisted submissions, comparison results, and history
   * for the currently authenticated demo account ID.
   */
  async function restoreAccountWorkspace(accountId) {
    if (!accountId) return;
    const storage = window.TRACE && window.TRACE.Storage;
    if (!storage) {
      renderAllWorkspacePanels();
      return;
    }

    try {
      const [submissions, analyses] = await Promise.all([
        storage.getSubmissionsByAccount(accountId),
        storage.getAnalysesByAccount(accountId),
      ]);

      // Ignore stale async response if user logged out or switched accounts mid-load
      const active = getActiveSession();
      if (!active || active.id !== accountId) return;

      state.uploadedDocs = Array.isArray(submissions) ? submissions : [];
      state.savedAnalyses = Array.isArray(analyses) ? analyses : [];
      state.history = storage.getAnalysisMetaList(accountId);

      // Ensure history aligns with restored analyses even if localStorage metadata was cleared
      if (state.history.length === 0 && state.savedAnalyses.length > 0) {
        state.history = state.savedAnalyses.map((a) => ({
          id: a.id,
          accountId: a.accountId,
          batchLabel: a.batchLabel,
          validCount: a.validCount,
          pairsCompared: (a.pairs || []).length,
          reviewCount: ((a.counts && a.counts.high) || 0) + ((a.counts && a.counts.moderate) || 0),
          topSimilarity: a.topSimilarity || "0.0%",
          completedAt: a.completedAt,
        }));
      }

      const targetAnalysis =
        state.savedAnalyses.find((a) => a.id === state.activeAnalysisId) ||
        state.savedAnalyses[0] ||
        null;
      hydrateAnalysisIntoActiveView(targetAnalysis);
    } catch (err) {
      // Graceful recovery if storage is unavailable or corrupted
      showToast(`Storage warning: ${(err && err.message) || "Unable to read saved browser storage."}`);
      state.uploadedDocs = [];
      state.savedAnalyses = [];
      state.history = storage.getAnalysisMetaList(accountId);
      hydrateAnalysisIntoActiveView(null);
    }

    renderAllWorkspacePanels();
  }

  function showUploadNotice(text) {
    if (!els.uploadNoticeBox) return;
    if (!text) {
      els.uploadNoticeBox.classList.add("d-none");
      els.uploadNoticeBox.textContent = "";
      return;
    }
    els.uploadNoticeBox.textContent = text;
    els.uploadNoticeBox.classList.remove("d-none");
  }

  async function handleFilesSelected(fileList) {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    const session = getActiveSession();
    const extractor = window.TRACE && window.TRACE.FileExtractor;
    const storage = window.TRACE && window.TRACE.Storage;
    if (!session || !extractor) {
      showToast("File extractor or active session is unavailable.");
      return;
    }

    showUploadNotice("");
    const existingKeys = new Set(
      state.uploadedDocs.map((d) => `${d.name.toLowerCase()}::${d.size}`)
    );

    const uniqueFiles = [];
    const duplicateNames = [];
    for (const file of incoming) {
      const key = `${file.name.toLowerCase()}::${file.size}`;
      if (existingKeys.has(key)) {
        duplicateNames.push(file.name);
      } else {
        existingKeys.add(key);
        uniqueFiles.push(file);
      }
    }

    if (duplicateNames.length > 0) {
      showUploadNotice(
        `Skipped duplicate ${duplicateNames.length === 1 ? "file" : "files"}: ${duplicateNames.join(", ")}`
      );
    }

    if (uniqueFiles.length === 0) return;

    els.extractionStatusBox.classList.remove("d-none");
    els.extractionProgressBar.style.width = "0%";
    els.extractionProgressPct.textContent = "0%";

    for (let i = 0; i < uniqueFiles.length; i++) {
      const file = uniqueFiles[i];
      els.extractionStatusText.textContent = `Extracting & saving ${file.name} (${i + 1}/${uniqueFiles.length})...`;
      const record = await extractor.processFile(file);
      record.accountId = session.id;

      if (storage) {
        try {
          await storage.saveSubmission(session.id, record, file);
        } catch (err) {
          showToast(`Unable to persist ${file.name} in IndexedDB: ${(err && err.message) || "Storage error"}`);
        }
      }

      state.uploadedDocs.push(record);

      const pct = Math.round(((i + 1) / uniqueFiles.length) * 100);
      els.extractionProgressBar.style.width = `${pct}%`;
      els.extractionProgressPct.textContent = `${pct}%`;
      renderAllWorkspacePanels();
    }

    els.extractionStatusText.textContent = `Saved ${uniqueFiles.length} ${uniqueFiles.length === 1 ? "file" : "files"} to your account.`;
  }

  function renderUploadedFilesList() {
    const docs = state.uploadedDocs;
    if (els.uploadedFilesCount) els.uploadedFilesCount.textContent = String(docs.length);
    if (els.clearAllFilesBtn) els.clearAllFilesBtn.disabled = docs.length === 0;

    if (docs.length === 0) {
      els.uploadedFilesList.innerHTML =
        `<div class="trace-surface-2 p-4 text-center small trace-muted">No files uploaded yet. Drag &amp; drop PDF, DOCX, or TXT files on the left.</div>`;
      els.uploadedValidationSummary.textContent = "Select at least 2 valid PDF, DOCX, or TXT files.";
      els.analyseReadinessNote.textContent = "At least 2 valid documents required before comparison.";
      els.runAnalysisBtn.disabled = true;
      return;
    }

    const readyDocs = docs.filter((d) => d.status === "ready");
    const flaggedCount = docs.length - readyDocs.length;

    els.uploadedFilesList.innerHTML = docs
      .map((doc, idx) => {
        const badgeClass =
          doc.status === "ready"
            ? "badge-tier-low"
            : doc.status === "empty" || doc.status === "oversized"
            ? "badge-tier-mod"
            : "badge-tier-high";

        return `
          <div class="trace-surface-2 p-3 d-flex align-items-start justify-content-between gap-2">
            <div class="min-w-0 flex-grow-1">
              <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                <span class="fw-semibold font-mono small text-truncate" style="max-width: 260px;" title="${escapeHtml(doc.name)}">${escapeHtml(doc.name)}</span>
                <span class="trace-pill-badge py-0 px-2 font-mono" style="font-size: 0.68rem;">${escapeHtml(doc.typeLabel)}</span>
                <span class="small trace-muted font-mono">${escapeHtml(doc.sizeLabel)}</span>
              </div>
              <div class="small ${doc.errorMessage ? "text-warning" : "trace-muted"}">
                ${escapeHtml(doc.errorMessage || `Ready for comparison · ${doc.wordCount} extracted words`)}
              </div>
            </div>
            <div class="d-flex align-items-center gap-2 flex-shrink-0">
              <span class="trace-status-badge ${badgeClass}">${escapeHtml(doc.statusLabel)}</span>
              <button type="button" class="btn btn-trace-glass btn-sm px-2 py-0" data-remove-doc="${idx}" aria-label="Remove ${escapeHtml(doc.name)}">&times;</button>
            </div>
          </div>
        `;
      })
      .join("");

    els.uploadedValidationSummary.textContent = `${readyDocs.length} valid · ${flaggedCount} invalid/empty`;

    if (readyDocs.length >= 2) {
      const pairCount = (readyDocs.length * (readyDocs.length - 1)) / 2;
      els.runAnalysisBtn.disabled = false;
      els.analyseReadinessNote.textContent = `Ready to compare ${readyDocs.length} documents (${pairCount} unique ${pairCount === 1 ? "pair" : "pairs"}).`;
    } else {
      els.runAnalysisBtn.disabled = true;
      els.analyseReadinessNote.textContent = `At least 2 valid documents required (currently ${readyDocs.length}).`;
    }
  }

  function delayFrame(ms = 110) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function setAnalysisStageState(stageIdx, status, detailText) {
    const items = els.analysisStagesList.querySelectorAll(".trace-stage-item");
    items.forEach((item, idx) => {
      item.classList.remove("is-running", "is-done");
      if (idx < stageIdx) item.classList.add("is-done");
      else if (idx === stageIdx) {
        item.classList.add(status === "done" ? "is-done" : "is-running");
      }
    });
    const infoEl = document.getElementById(`stageInfo${stageIdx}`);
    if (infoEl) infoEl.textContent = detailText;
  }

  function setAnalysisProgress(pct, detail) {
    els.analysisLivePercent.textContent = `${pct}%`;
    els.analysisLiveBar.style.width = `${pct}%`;
    els.analysisLiveDetail.textContent = detail;
  }

  async function runActualSimilarityAnalysis() {
    if (state.analysis.isRunning) return;
    const engine = window.TRACE && window.TRACE.Engine;
    if (!engine) {
      showToast("Similarity engine module is unavailable.");
      return;
    }

    const validRecords = state.uploadedDocs.filter((d) => d.status === "ready");
    const flaggedRecords = state.uploadedDocs.filter((d) => d.status !== "ready");
    if (validRecords.length < 2) {
      showToast("At least 2 valid documents are required.");
      return;
    }

    state.analysis.isRunning = true;
    els.analysisDoneActions.classList.add("d-none");
    els.analysisStagePill.textContent = "Processing Locally in Browser";
    els.analysisMainHeading.textContent = "Analysing Uploaded Submissions";
    els.analysisMainSubtext.textContent =
      "Running text normalization, sentence segmentation, TF-IDF weighting, and cosine similarity.";

    for (let s = 0; s < 6; s++) setAnalysisStageState(s, "pending", "Waiting...");
    setAnalysisProgress(0, "Starting local pipeline...");
    switchWorkspacePage("analysis");

    // Stage 1: Reading documents
    setAnalysisStageState(0, "running", `Inspecting ${state.uploadedDocs.length} uploaded files...`);
    setAnalysisProgress(10, `Reading ${state.uploadedDocs.length} documents...`);
    await delayFrame(160);
    setAnalysisStageState(0, "done", `Read ${state.uploadedDocs.length} documents (${flaggedRecords.length} flagged).`);

    // Stage 2: Extracting text
    setAnalysisStageState(1, "running", `Validating extracted text across ${validRecords.length} valid files...`);
    setAnalysisProgress(24, "Verifying extracted PDF, DOCX, and TXT text...");
    await delayFrame(160);
    const totalWords = validRecords.reduce((acc, r) => acc + r.wordCount, 0);
    setAnalysisStageState(1, "done", `Extracted ${totalWords.toLocaleString()} total words from ${validRecords.length} documents.`);

    // Stage 3: Preparing text (normalization, sentence segmentation, tokenization, TF-IDF)
    setAnalysisStageState(2, "running", "Normalizing text, segmenting sentences, and building TF-IDF vectors...");
    setAnalysisProgress(42, "Preparing tokens and corpus TF-IDF weights...");
    await delayFrame(140);

    const preparedDocs = validRecords.map((rec) => engine.prepareDocument(rec));
    engine.buildCorpusTfIdf(preparedDocs);
    const totalSentences = preparedDocs.reduce((acc, d) => acc + d.sentences.length, 0);
    setAnalysisStageState(2, "done", `Prepared ${preparedDocs.length} documents (${totalSentences} segmented sentences).`);

    // Stage 4: Comparing document pairs (Cosine Similarity)
    const totalPairs = (preparedDocs.length * (preparedDocs.length - 1)) / 2;
    const rawPairs = [];
    let compared = 0;

    setAnalysisStageState(3, "running", `Comparing 0 of ${totalPairs} unique pairs...`);
    for (let i = 0; i < preparedDocs.length; i++) {
      for (let j = i + 1; j < preparedDocs.length; j++) {
        const cosine = engine.cosineSimilarity(preparedDocs[i], preparedDocs[j]);
        rawPairs.push({ docA: preparedDocs[i], docB: preparedDocs[j], cosine });
        compared++;
        const pct = 48 + Math.round((compared / Math.max(1, totalPairs)) * 22);
        setAnalysisProgress(pct, `Comparing pair ${compared}/${totalPairs}: ${preparedDocs[i].name} vs ${preparedDocs[j].name}`);
        setAnalysisStageState(3, "running", `Computed cosine similarity for ${compared} of ${totalPairs} pairs...`);
        await delayFrame(70);
      }
    }
    setAnalysisStageState(3, "done", `Computed TF-IDF cosine similarity for all ${totalPairs} pairs.`);

    // Stage 5: Identifying matching passages
    setAnalysisStageState(4, "running", "Identifying matching sentences and passage excerpts...");
    const pairs = [];
    for (let k = 0; k < rawPairs.length; k++) {
      const pairResult = engine.compareDocumentPair(rawPairs[k].docA, rawPairs[k].docB);
      pairs.push(pairResult);
      const pct = 72 + Math.round(((k + 1) / Math.max(1, rawPairs.length)) * 18);
      setAnalysisProgress(pct, `Scanning passages in pair ${k + 1}/${rawPairs.length}...`);
      await delayFrame(60);
    }

    const totalPassages = pairs.reduce((acc, p) => acc + p.matchingPassageCount, 0);
    setAnalysisStageState(4, "done", `Identified ${totalPassages} matching passages across ${pairs.length} pairs.`);

    // Stage 6: Preparing results
    setAnalysisStageState(5, "running", "Ranking document pairs and updating dashboard statistics...");
    setAnalysisProgress(95, "Finalizing results and history...");
    await delayFrame(150);

    pairs.sort((a, b) => b.similarity - a.similarity || b.matchingPassageCount - a.matchingPassageCount);
    const counts = {
      high: pairs.filter((p) => p.category === "high").length,
      moderate: pairs.filter((p) => p.category === "moderate").length,
      low: pairs.filter((p) => p.category === "low").length,
    };

    const session = getActiveSession();
    const storage = window.TRACE && window.TRACE.Storage;
    const topSim = pairs.length > 0 ? `${pairs[0].similarity.toFixed(1)}%` : "0.0%";
    const nowIso = new Date().toISOString();
    const completedDisplay = new Date().toLocaleString();
    const batchLabel = `${validRecords.length} Documents (${validRecords
      .map((d) => d.name)
      .slice(0, 2)
      .join(", ")}${validRecords.length > 2 ? "..." : ""})`;

    const serializablePairs = pairs.map((p) => ({
      id: p.id,
      docAId: p.docA.id,
      docBId: p.docB.id,
      docAName: p.docAName,
      docBName: p.docBName,
      docAWordCount: p.docA.wordCount,
      docBWordCount: p.docB.wordCount,
      similarity: p.similarity,
      category: p.category,
      matchingPassageCount: p.matchingPassageCount,
      linkedPassages: p.linkedPassages,
      matchingExcerpts: p.matchingExcerpts,
    }));

    const analysisRecord = {
      id: `run-${Date.now()}`,
      accountId: session ? session.id : "guest",
      batchLabel,
      createdAt: Date.now(),
      completedAt: completedDisplay,
      uploadedIso: nowIso,
      totalSubmissions: state.uploadedDocs.length,
      validCount: validRecords.length,
      flaggedCount: flaggedRecords.length,
      docIds: validRecords.map((d) => d.id),
      docNames: validRecords.map((d) => d.name),
      counts,
      topSimilarity: topSim,
      pairs: serializablePairs,
    };

    if (session && storage) {
      try {
        await storage.saveAnalysis(session.id, analysisRecord);
        state.savedAnalyses = await storage.getAnalysesByAccount(session.id);
        state.history = storage.getAnalysisMetaList(session.id);
      } catch (err) {
        showToast(`Warning: could not persist analysis (${(err && err.message) || "storage error"}).`);
      }
    }

    state.activeAnalysisId = analysisRecord.id;
    state.analysis = {
      isRunning: false,
      totalSubmissions: state.uploadedDocs.length,
      validCount: validRecords.length,
      flaggedCount: flaggedRecords.length,
      pairs,
      counts,
    };
    state.selectedPairIndex = 0;
    state.activePassageIndex = 0;

    renderAllWorkspacePanels();

    setAnalysisStageState(5, "done", `Results ready — ${pairs.length} pairs ranked.`);
    setAnalysisProgress(100, `Complete: ${counts.high} High, ${counts.moderate} Moderate, ${counts.low} Low similarity pairs.`);
    els.analysisStagePill.textContent = "Analysis Complete";
    els.analysisMainHeading.textContent = "Similarity Results Ready for Review";
    els.analysisMainSubtext.textContent = `${validRecords.length} valid documents compared across ${pairs.length} unique pairs.`;
    els.analysisDoneActions.classList.remove("d-none");
  }

  function categoryBadgeMeta(category) {
    if (category === "high") {
      return { label: "High", badgeClass: "badge-tier-high", color: "#ef4444", symbol: "▲" };
    }
    if (category === "moderate") {
      return { label: "Moderate", badgeClass: "badge-tier-mod", color: "#f59e0b", symbol: "●" };
    }
    return { label: "Low", badgeClass: "badge-tier-low", color: "#10b981", symbol: "✓" };
  }

  function renderAllWorkspacePanels() {
    renderUploadedFilesList();
    renderDashboardStats();
    renderResultsTable();
    renderComparisonPage();
    renderHistoryTable();
  }

  function renderDashboardStats() {
    const totalSubmissions = state.uploadedDocs.length;
    const validCount = state.uploadedDocs.filter((d) => d.status === "ready").length;
    const flaggedCount = totalSubmissions - validCount;
    const { pairs, counts } = state.analysis;
    const reviewCount = counts.high + counts.moderate;

    els.kpiTotalSubmissions.textContent = String(totalSubmissions);
    els.kpiSubmissionsMeta.textContent =
      totalSubmissions === 0
        ? "No files uploaded yet"
        : `${validCount} valid · ${flaggedCount} flagged`;

    els.kpiPairsCompared.textContent = String(pairs.length);
    els.kpiPairsMeta.textContent =
      pairs.length === 0 ? "Requires at least 2 valid files" : "All unique pairs compared";

    els.kpiPairsReview.textContent = String(reviewCount);
    els.kpiReviewMeta.textContent = `${counts.high} High · ${counts.moderate} Moderate`;

    els.kpiAttentionFiles.textContent = String(flaggedCount);
    els.kpiAttentionMeta.textContent =
      flaggedCount === 0 ? "No unreadable/empty files" : "Excluded from similarity scoring";

    // Donut chart
    els.donutTotalValue.textContent = String(pairs.length);
    const r = 72;
    const circumference = 2 * Math.PI * r;
    const tiers = [
      { key: "high", label: "High (>=60%)", count: counts.high, color: "#ef4444" },
      { key: "moderate", label: "Moderate (30–59%)", count: counts.moderate, color: "#f59e0b" },
      { key: "low", label: "Low (<30%)", count: counts.low, color: "#10b981" },
    ];

    if (pairs.length === 0) {
      els.dashboardDonutSvg.innerHTML = `<circle cx="100" cy="100" r="${r}" fill="none" stroke="var(--border-subtle)" stroke-width="24"></circle>`;
    } else {
      let offset = 0;
      const circles = [];
      for (const tier of tiers) {
        if (tier.count === 0) continue;
        const dash = (tier.count / pairs.length) * circumference;
        circles.push(
          `<circle class="donut-segment" data-jump-filter="${tier.key}" cx="100" cy="100" r="${r}" stroke="${tier.color}" stroke-dasharray="${dash} ${circumference}" stroke-dashoffset="${-offset}"></circle>`
        );
        offset += dash;
      }
      els.dashboardDonutSvg.innerHTML = circles.join("");
    }

    els.dashboardDonutLegend.innerHTML = tiers
      .map((tier) => {
        const pct = pairs.length === 0 ? 0 : Math.round((tier.count / pairs.length) * 100);
        return `
          <button type="button" class="trace-legend-btn" data-jump-filter="${tier.key}">
            <span class="d-inline-flex align-items-center gap-2">
              <span style="width:10px;height:10px;border-radius:3px;background:${tier.color};display:inline-block;"></span>
              <span>${tier.label}</span>
            </span>
            <span class="font-mono">${tier.count} (${pct}%)</span>
          </button>
        `;
      })
      .join("");

    // Ranked pairs preview
    if (pairs.length === 0) {
      els.dashboardRankedPairs.innerHTML =
        `<div class="trace-surface-2 p-4 text-center small trace-muted">Upload at least 2 valid files and run analysis to see ranked pairs.</div>`;
    } else {
      els.dashboardRankedPairs.innerHTML = pairs
        .slice(0, 5)
        .map((pair, idx) => {
          const meta = categoryBadgeMeta(pair.category);
          return `
            <button type="button" class="trace-ranked-btn" data-inspect-pair="${idx}">
              <div class="d-flex justify-content-between align-items-center gap-2 mb-1 small">
                <span class="fw-semibold text-truncate">#${idx + 1} · ${escapeHtml(pair.docAName)} ↔ ${escapeHtml(pair.docBName)}</span>
                <span class="font-mono fw-bold">${pair.similarity.toFixed(1)}%</span>
              </div>
              <div class="progress" style="height: 6px;">
                <div class="progress-bar" style="width: ${pair.similarity}%; background: ${meta.color};"></div>
              </div>
            </button>
          `;
        })
        .join("");
    }

    // Recent Analyses on Dashboard
    if (state.history.length === 0) {
      els.dashboardRecentBody.innerHTML =
        `<tr><td colspan="6" class="text-center py-3 small trace-muted">No completed analyses saved for this account yet.</td></tr>`;
    } else {
      els.dashboardRecentBody.innerHTML = state.history
        .slice(0, 5)
        .map(
          (h) => `
          <tr>
            <td class="fw-semibold">${escapeHtml(h.batchLabel)}</td>
            <td class="font-mono">${h.validCount}</td>
            <td class="font-mono">${h.pairsCompared}</td>
            <td class="font-mono">${h.reviewCount}</td>
            <td class="small trace-muted">${escapeHtml(h.completedAt)}</td>
            <td class="text-end">
              <div class="d-inline-flex gap-1">
                <button type="button" class="btn btn-trace-glass btn-sm px-2 py-0" data-load-analysis="${escapeHtml(h.id)}">Load</button>
                <button type="button" class="btn btn-trace-glass btn-sm px-2 py-0" data-delete-analysis="${escapeHtml(h.id)}" aria-label="Delete analysis">&times;</button>
              </div>
            </td>
          </tr>
        `
        )
        .join("");
    }

    // Saved Submissions List on Dashboard
    if (els.dashboardSavedDocsList) {
      if (state.uploadedDocs.length === 0) {
        els.dashboardSavedDocsList.innerHTML =
          `<div class="trace-surface-2 p-3 text-center small trace-muted">No submissions stored for this account yet.</div>`;
      } else {
        els.dashboardSavedDocsList.innerHTML = state.uploadedDocs
          .slice(0, 6)
          .map((doc) => {
            const dateStr = doc.uploadedAt
              ? new Date(doc.uploadedAt).toLocaleDateString()
              : "Saved";
            const badgeClass =
              doc.status === "ready" ? "badge-tier-low" : "badge-tier-mod";
            return `
              <div class="trace-surface-2 px-3 py-2 d-flex align-items-center justify-content-between gap-2">
                <div class="min-w-0">
                  <div class="font-mono small fw-semibold text-truncate" title="${escapeHtml(doc.name)}">${escapeHtml(doc.name)}</div>
                  <div class="small trace-muted">${escapeHtml(doc.typeLabel)} · ${escapeHtml(doc.sizeLabel)} · ${escapeHtml(dateStr)}</div>
                </div>
                <span class="trace-status-badge ${badgeClass}">${escapeHtml(doc.status === "ready" ? `${doc.wordCount}w` : doc.statusLabel)}</span>
              </div>
            `;
          })
          .join("");
      }
    }
  }

  function renderResultsTable() {
    const { pairs, counts } = state.analysis;
    els.resCountAll.textContent = String(pairs.length);
    els.resCountHigh.textContent = String(counts.high);
    els.resCountMod.textContent = String(counts.moderate);
    els.resCountLow.textContent = String(counts.low);

    document.querySelectorAll("[data-result-filter]").forEach((btn) => {
      btn.classList.toggle(
        "is-active",
        btn.getAttribute("data-result-filter") === state.resultsFilter
      );
    });

    const query = state.resultsSearch.trim().toLowerCase();
    const filtered = pairs
      .map((pair, index) => ({ pair, index }))
      .filter(({ pair }) => {
        if (state.resultsFilter !== "all" && pair.category !== state.resultsFilter) return false;
        if (query) {
          return `${pair.docAName} ${pair.docBName}`.toLowerCase().includes(query);
        }
        return true;
      });

    if (filtered.length === 0) {
      els.resultsTableBody.innerHTML = "";
      els.resultsEmptyNotice.classList.remove("d-none");
      els.resultsEmptyNotice.textContent =
        pairs.length === 0
          ? "Upload at least 2 valid documents and click Analyse Submissions to compute results."
          : "No document pairs match the selected filter or search.";
      return;
    }

    els.resultsEmptyNotice.classList.add("d-none");
    els.resultsTableBody.innerHTML = filtered
      .map(({ pair, index }) => {
        const meta = categoryBadgeMeta(pair.category);
        return `
          <tr>
            <td class="font-mono fw-bold">#${index + 1}</td>
            <td class="font-mono small">${escapeHtml(pair.docAName)}</td>
            <td class="font-mono small">${escapeHtml(pair.docBName)}</td>
            <td>
              <div class="d-flex align-items-center gap-2">
                <div class="progress flex-grow-1" style="height: 7px;">
                  <div class="progress-bar" style="width: ${pair.similarity}%; background: ${meta.color};"></div>
                </div>
                <span class="font-mono fw-bold small" style="min-width: 52px;">${pair.similarity.toFixed(1)}%</span>
              </div>
            </td>
            <td>
              <span class="trace-status-badge ${meta.badgeClass}">
                <span aria-hidden="true">${meta.symbol}</span> ${meta.label}
              </span>
            </td>
            <td class="font-mono small">${pair.matchingPassageCount} ${pair.matchingPassageCount === 1 ? "passage" : "passages"}</td>
            <td class="text-end">
              <button type="button" class="btn btn-trace-primary btn-sm px-3" data-inspect-pair="${index}">
                View Comparison
              </button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function renderAnnotatedPane(doc, linkedPassages, side) {
    const spans = linkedPassages
      .map((p) => {
        const r = side === "A" ? p.rangeA : p.rangeB;
        return { start: r.start, end: r.end, passage: p };
      })
      .sort((a, b) => a.start - b.start);

    let html = "";
    let cursor = 0;

    for (const span of spans) {
      if (span.start < cursor) continue;
      if (span.start > cursor) {
        html += escapeHtml(doc.text.slice(cursor, span.start));
      }
      const slice = escapeHtml(doc.text.slice(span.start, span.end));
      const p = span.passage;
      html += `<mark class="passage-mark ${p.colorClass}" data-passage-id="${p.id}" data-side="${side}" title="Passage #${p.number} (${p.matchScore}% match) — click to jump"><span class="passage-tag">[#${p.number}]</span>${slice}</mark>`;
      cursor = span.end;
    }

    if (cursor < doc.text.length) {
      html += escapeHtml(doc.text.slice(cursor));
    }
    return html;
  }

  function renderComparisonPage() {
    const pairs = state.analysis.pairs;
    if (pairs.length === 0) {
      els.comparePairSelect.innerHTML = `<option value="">No pairs analysed yet</option>`;
      els.compareScoreBadge.textContent = "0.0%";
      els.compareScoreBadge.className = "trace-status-badge badge-tier-low";
      els.comparePairTitle.textContent = "No pair selected";
      els.comparePairMeta.textContent = "0 matching passages";
      els.compareDocAName.textContent = "—";
      els.compareDocBName.textContent = "—";
      els.compareDocAWords.textContent = "0 words";
      els.compareDocBWords.textContent = "0 words";
      els.compareDocABody.textContent = "Run a similarity analysis to compare documents side by side.";
      els.compareDocBBody.textContent = "Run a similarity analysis to compare documents side by side.";
      els.passageJumpPills.innerHTML = "";
      els.passageCounterLabel.textContent = "0 / 0";
      els.prevPassageBtn.disabled = true;
      els.nextPassageBtn.disabled = true;
      els.compareExcerptsList.textContent = "No matching passages to display.";
      return;
    }

    if (state.selectedPairIndex >= pairs.length) state.selectedPairIndex = 0;
    els.comparePairSelect.innerHTML = pairs
      .map(
        (p, idx) =>
          `<option value="${idx}" ${idx === state.selectedPairIndex ? "selected" : ""}>#${idx + 1}: ${escapeHtml(p.docAName)} ↔ ${escapeHtml(p.docBName)} (${p.similarity.toFixed(1)}%)</option>`
      )
      .join("");

    const pair = pairs[state.selectedPairIndex];
    const meta = categoryBadgeMeta(pair.category);

    els.compareScoreBadge.textContent = `${pair.similarity.toFixed(1)}% · ${meta.label}`;
    els.compareScoreBadge.className = `trace-status-badge ${meta.badgeClass}`;
    els.comparePairTitle.textContent = `${pair.docAName}  ↔  ${pair.docBName}`;
    els.comparePairMeta.textContent = `${pair.matchingPassageCount} matching ${pair.matchingPassageCount === 1 ? "passage" : "passages"} identified`;

    els.compareDocAName.textContent = pair.docAName;
    els.compareDocAWords.textContent = `${pair.docA.wordCount} words`;
    els.compareDocBName.textContent = pair.docBName;
    els.compareDocBWords.textContent = `${pair.docB.wordCount} words`;

    els.compareDocABody.innerHTML = renderAnnotatedPane(pair.docA, pair.linkedPassages, "A");
    els.compareDocBBody.innerHTML = renderAnnotatedPane(pair.docB, pair.linkedPassages, "B");

    if (pair.linkedPassages.length === 0) {
      els.passageJumpPills.innerHTML =
        `<span class="small trace-muted">No individual sentences met the passage-matching threshold between these two documents.</span>`;
      els.passageCounterLabel.textContent = "0 / 0";
      els.prevPassageBtn.disabled = true;
      els.nextPassageBtn.disabled = true;
      els.compareExcerptsList.textContent = "No matching sentence excerpts identified.";
      return;
    }

    if (state.activePassageIndex >= pair.linkedPassages.length) state.activePassageIndex = 0;
    els.prevPassageBtn.disabled = false;
    els.nextPassageBtn.disabled = false;

    els.passageJumpPills.innerHTML = pair.linkedPassages
      .map(
        (p, idx) =>
          `<button type="button" class="btn btn-sm trace-jump-pill ${idx === state.activePassageIndex ? "is-active" : ""}" data-jump-passage="${idx}">Passage #${p.number} (${p.matchScore}%)</button>`
      )
      .join("");

    els.compareExcerptsList.innerHTML = pair.matchingExcerpts
      .map(
        (ex, idx) => `
        <div class="trace-surface-2 p-2 px-3">
          <div class="d-flex justify-content-between align-items-center mb-1">
            <span class="fw-bold font-mono">Passage #${ex.number}</span>
            <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" data-jump-passage="${idx}">Focus in panes</button>
          </div>
          <div class="small"><strong>Doc A:</strong> "${escapeHtml(ex.excerptA)}"</div>
          <div class="small"><strong>Doc B:</strong> "${escapeHtml(ex.excerptB)}"</div>
        </div>
      `
      )
      .join("");

    focusMatchingPassage(state.activePassageIndex, "both");
  }

  function focusMatchingPassage(index, scrollTarget = "both") {
    const pair = state.analysis.pairs[state.selectedPairIndex];
    if (!pair || pair.linkedPassages.length === 0) return;

    const total = pair.linkedPassages.length;
    state.activePassageIndex = ((index % total) + total) % total;
    const passage = pair.linkedPassages[state.activePassageIndex];

    els.passageCounterLabel.textContent = `${state.activePassageIndex + 1} / ${total}`;

    document.querySelectorAll("[data-jump-passage]").forEach((btn) => {
      btn.classList.toggle(
        "is-active",
        Number(btn.getAttribute("data-jump-passage")) === state.activePassageIndex
      );
    });

    document.querySelectorAll(".passage-mark").forEach((mark) => {
      mark.classList.toggle("is-focused", mark.getAttribute("data-passage-id") === passage.id);
    });

    if (scrollTarget === "both" || scrollTarget === "A") {
      const mA = els.compareDocABody.querySelector(`[data-passage-id="${passage.id}"]`);
      if (mA) mA.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    if (scrollTarget === "both" || scrollTarget === "B") {
      const mB = els.compareDocBBody.querySelector(`[data-passage-id="${passage.id}"]`);
      if (mB) mB.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function renderHistoryTable() {
    if (state.history.length === 0) {
      els.historyTableBody.innerHTML =
        `<tr><td colspan="7" class="text-center py-4 small trace-muted">No completed analyses recorded for this demo account yet.</td></tr>`;
      return;
    }

    els.historyTableBody.innerHTML = state.history
      .map(
        (item) => `
        <tr>
          <td class="fw-semibold">${escapeHtml(item.batchLabel)}</td>
          <td class="font-mono">${item.validCount}</td>
          <td class="font-mono">${item.pairsCompared}</td>
          <td class="font-mono">${item.reviewCount}</td>
          <td class="font-mono fw-bold">${escapeHtml(item.topSimilarity)}</td>
          <td class="small trace-muted">${escapeHtml(item.completedAt)}</td>
          <td class="text-end">
            <div class="d-inline-flex gap-1">
              <button type="button" class="btn btn-trace-primary btn-sm px-2 py-0" data-load-analysis="${escapeHtml(item.id)}">Load</button>
              <button type="button" class="btn btn-trace-glass btn-sm px-2 py-0" data-delete-analysis="${escapeHtml(item.id)}" aria-label="Delete analysis">&times;</button>
            </div>
          </td>
        </tr>
      `
      )
      .join("");
  }

  /* ========================================================================
     5B. LILY — BUILT-IN RULE-BASED TRACE PRODUCT GUIDE
     ======================================================================== */
  function appendLilyMessage(sender, text) {
    if (!els.lilyMessages) return;
    const bubble = document.createElement("div");
    bubble.className = `lily-msg ${sender === "user" ? "lily-msg-user" : "lily-msg-bot"}`;
    bubble.textContent = text;
    els.lilyMessages.appendChild(bubble);
    els.lilyMessages.scrollTop = els.lilyMessages.scrollHeight;
  }

  function setLilyDrawerOpen(isOpen) {
    if (!els.lilyHelperDrawer || !els.lilyHelperToggleBtn) return;
    els.lilyHelperDrawer.classList.toggle("d-none", !isOpen);
    els.lilyHelperDrawer.setAttribute("aria-hidden", isOpen ? "false" : "true");
    els.lilyHelperToggleBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    if (isOpen && els.lilyChatInput) {
      els.lilyChatInput.focus();
    }
  }

  function getLilyReply(rawQuestion) {
    const q = String(rawQuestion || "").toLowerCase().trim();
    if (!q) {
      return "Ask me anything about uploading PDF/DOCX/TXT files, why files are skipped, similarity scoring, passage review, or analysis history.";
    }

    // Theme switching action
    if (
      q.includes("dark") ||
      q.includes("light") ||
      q.includes("theme") ||
      q.includes("mode")
    ) {
      if (q.includes("switch") || q.includes("toggle") || q.includes("change")) {
        toggleTheme();
        const active = document.documentElement.getAttribute("data-theme") || "dark";
        return `Switched to Violet Dusk ${active === "light" ? "Light Mode" : "Dark Mode"}. You can also toggle anytime from the sun/moon icon in the top bar or in Settings.`;
      }
      return "TRACE supports Violet Dusk Dark Mode and Light Mode. Click the sun/moon button in the top bar (or ask me to 'Switch Dark / Light mode') to toggle immediately.";
    }

    // Scoring & human review disclaimer
    if (
      q.includes("score") ||
      q.includes("scoring") ||
      q.includes("calculate") ||
      q.includes("tf-idf") ||
      q.includes("cosine") ||
      q.includes("plagiarism") ||
      q.includes("percent")
    ) {
      return "TRACE normalizes extracted text, segments sentences, removes common filler words, and computes TF-IDF cosine similarity across every unique document pair (High >=60%, Moderate 30–59%, Low <30%). Scores are indicators for professor human review, never automatic proof of plagiarism.";
    }

    // Skipped / empty / short / unreadable files
    if (
      q.includes("skip") ||
      q.includes("empty") ||
      q.includes("short") ||
      q.includes("unreadable") ||
      q.includes("fail") ||
      q.includes("error") ||
      q.includes("ignored")
    ) {
      return "Files are skipped or flagged if they are 0 bytes, exceed the 10 MB limit, use an unsupported format (only PDF, DOCX, and TXT are accepted), or contain zero extractable words (such as scanned image-only PDFs). Duplicate files are also skipped automatically.";
    }

    // Reviewing passages / side-by-side comparison
    if (
      q.includes("passage") ||
      q.includes("review") ||
      q.includes("compare") ||
      q.includes("highlight") ||
      q.includes("side")
    ) {
      return "Open Similarity Results and click 'View Comparison' on any pair (or click a pair on the Dashboard). Matching sentences are highlighted in both panels—click any highlighted passage or use Prev/Next Passage to jump directly to its counterpart.";
    }

    // Upload instructions
    if (
      q.includes("upload") ||
      q.includes("pdf") ||
      q.includes("docx") ||
      q.includes("txt") ||
      q.includes("file") ||
      q.includes("limit")
    ) {
      return "Go to Upload Submissions and drag-and-drop or browse PDF, DOCX, or TXT files (up to 10 MB each). Extraction runs 100% locally in your browser using PDF.js, Mammoth.js, and FileReader. At least 2 valid documents are required to run an analysis.";
    }

    // History, persistence & accounts
    if (
      q.includes("history") ||
      q.includes("save") ||
      q.includes("persist") ||
      q.includes("logout") ||
      q.includes("sign out") ||
      q.includes("account") ||
      q.includes("demo")
    ) {
      return "Uploaded files and completed analyses are saved locally per demo account using IndexedDB and localStorage. Signing out keeps your saved files and history intact for when you sign back in, and Demo Account A and Account B remain strictly isolated.";
    }

    return "I'm Lily, TRACE's built-in rule-based guide. Try asking about: (1) how similarity scoring works, (2) why files are skipped, (3) how to review highlighted passages, (4) uploading PDF/DOCX/TXT files, or (5) saved analysis history and demo accounts.";
  }

  function handleLilyQuestion(questionText) {
    const clean = String(questionText || "").trim();
    if (!clean) return;
    appendLilyMessage("user", clean);
    const reply = getLilyReply(clean);
    appendLilyMessage("bot", reply);
  }

  function initLilyHelper() {
    if (!els.lilyMessages) return;
    els.lilyMessages.innerHTML = "";
    appendLilyMessage(
      "bot",
      "Hi! I'm Lily, TRACE's built-in product guide. Pick a quick question below or type a keyword like scoring, skipped files, passages, or history."
    );
  }

  /* ========================================================================
     6. EVENT BINDING & BOOTSTRAP
     ======================================================================== */
  function bindEvents() {
    // Theme toggle buttons & Settings buttons
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", toggleTheme);
    });

    document.querySelectorAll("[data-set-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyTheme(btn.getAttribute("data-set-theme"), true);
      });
    });

    // Landing & Auth navigation
    document.querySelectorAll("[data-open-auth]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const panel = btn.getAttribute("data-open-auth") || "signin";
        if (getActiveSession() && panel === "signin") {
          enterProtectedWorkspace("dashboard");
        } else {
          showAuthView(panel);
        }
      });
    });

    let isTransitioningWorkspace = false;
    document.querySelectorAll("[data-enter-workspace]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-enter-workspace") || "dashboard";
        const reducedMotion =
          window.matchMedia &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        if (
          reducedMotion ||
          !els.landingView ||
          els.landingView.classList.contains("d-none")
        ) {
          enterProtectedWorkspace(target);
          return;
        }

        if (isTransitioningWorkspace) return;
        isTransitioningWorkspace = true;
        els.landingView.classList.add("is-entering-workspace");

        setTimeout(() => {
          els.landingView.classList.remove("is-entering-workspace");
          isTransitioningWorkspace = false;
          enterProtectedWorkspace(target);
        }, 420);
      });
    });

    document.querySelectorAll("[data-return-landing]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        showLandingView();
      });
    });

    document.querySelectorAll("[data-auth-nav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchAuthPanel(btn.getAttribute("data-auth-nav") || "signin");
      });
    });

    // Workspace page navigation
    document.querySelectorAll("[data-page]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchWorkspacePage(btn.getAttribute("data-page") || "dashboard");
      });
    });

    // Demo auto-fill credentials (Account A & Account B)
    if (els.fillDemoCredsBtn) {
      els.fillDemoCredsBtn.addEventListener("click", () => {
        switchAuthPanel("signin");
        els.signInEmail.value = DEFAULT_DEMO_ACCOUNTS[0].email;
        els.signInPassword.value = DEFAULT_DEMO_ACCOUNTS[0].demoCode;
        showAuthAlert(
          "info",
          "Account A credentials filled. Click Sign In to enter Dr. Maya Lin's workspace."
        );
      });
    }

    if (els.fillDemoCredsBBtn) {
      els.fillDemoCredsBBtn.addEventListener("click", () => {
        switchAuthPanel("signin");
        els.signInEmail.value = DEFAULT_DEMO_ACCOUNTS[1].email;
        els.signInPassword.value = DEFAULT_DEMO_ACCOUNTS[1].demoCode;
        showAuthAlert(
          "info",
          "Account B credentials filled. Click Sign In to enter Prof. Alan Brooks's isolated workspace."
        );
      });
    }

    // Show / Hide password toggles
    document.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
      btn.addEventListener("click", () => handleTogglePassword(btn));
    });

    // Auth forms
    if (els.signInForm) els.signInForm.addEventListener("submit", handleSignInSubmit);
    if (els.signUpForm) els.signUpForm.addEventListener("submit", handleSignUpSubmit);
    if (els.forgotForm) els.forgotForm.addEventListener("submit", handleForgotSubmit);

    // Sign Out buttons
    document.querySelectorAll("[data-sign-out]").forEach((btn) => {
      btn.addEventListener("click", handleSignOut);
    });

    // Phase 2: Upload Drop Zone & File Selection (guarded against synthetic click bubbling)
    if (els.uploadFileInput) {
      els.uploadFileInput.addEventListener("click", (e) => e.stopPropagation());
      els.uploadFileInput.addEventListener("change", (e) => {
        handleFilesSelected(e.target.files);
        els.uploadFileInput.value = "";
      });
    }

    if (els.browseFilesBtn) {
      els.browseFilesBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        els.uploadFileInput.click();
      });
    }

    if (els.uploadDropZone) {
      els.uploadDropZone.addEventListener("click", (e) => {
        if (e.target === els.uploadFileInput) return;
        els.uploadFileInput.click();
      });

      els.uploadDropZone.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          els.uploadFileInput.click();
        }
      });

      els.uploadDropZone.addEventListener("dragover", (e) => {
        e.preventDefault();
        els.uploadDropZone.classList.add("is-dragover");
      });

      els.uploadDropZone.addEventListener("dragleave", () => {
        els.uploadDropZone.classList.remove("is-dragover");
      });

      els.uploadDropZone.addEventListener("drop", (e) => {
        e.preventDefault();
        els.uploadDropZone.classList.remove("is-dragover");
        if (e.dataTransfer && e.dataTransfer.files) {
          handleFilesSelected(e.dataTransfer.files);
        }
      });
    }

    if (els.uploadedFilesList) {
      els.uploadedFilesList.addEventListener("click", async (e) => {
        const btn = e.target.closest("[data-remove-doc]");
        if (!btn) return;
        const idx = Number(btn.getAttribute("data-remove-doc"));
        if (!Number.isInteger(idx) || !state.uploadedDocs[idx]) return;

        const doc = state.uploadedDocs[idx];
        const session = getActiveSession();
        const storage = window.TRACE && window.TRACE.Storage;

        if (session && storage) {
          try {
            await storage.deleteSubmissionCascade(session.id, doc.id);
            await restoreAccountWorkspace(session.id);
            showToast(`Deleted "${doc.name}" and updated related comparisons.`);
            return;
          } catch (err) {
            showToast(`Delete failed: ${(err && err.message) || "Storage error"}`);
          }
        }

        state.uploadedDocs.splice(idx, 1);
        renderAllWorkspacePanels();
      });
    }

    if (els.clearAllFilesBtn) {
      els.clearAllFilesBtn.addEventListener("click", async () => {
        const session = getActiveSession();
        const storage = window.TRACE && window.TRACE.Storage;
        if (session && storage) {
          for (const doc of [...state.uploadedDocs]) {
            await storage.deleteSubmissionCascade(session.id, doc.id);
          }
          await restoreAccountWorkspace(session.id);
        } else {
          state.uploadedDocs = [];
          renderAllWorkspacePanels();
        }
        els.extractionStatusBox.classList.add("d-none");
        showUploadNotice("");
        showToast("Cleared uploaded submissions for this account.");
      });
    }

    if (els.runAnalysisBtn) {
      els.runAnalysisBtn.addEventListener("click", runActualSimilarityAnalysis);
    }

    // Dashboard donut / legend jump to filtered results
    const handleFilterJump = (e) => {
      const target = e.target.closest("[data-jump-filter]");
      if (!target) return;
      state.resultsFilter = target.getAttribute("data-jump-filter") || "all";
      renderResultsTable();
      switchWorkspacePage("results");
    };
    if (els.dashboardDonutSvg) els.dashboardDonutSvg.addEventListener("click", handleFilterJump);
    if (els.dashboardDonutLegend) els.dashboardDonutLegend.addEventListener("click", handleFilterJump);

    // Results filters & filename search
    document.querySelectorAll("[data-result-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.resultsFilter = btn.getAttribute("data-result-filter") || "all";
        renderResultsTable();
      });
    });

    if (els.resultsSearchInput) {
      els.resultsSearchInput.addEventListener("input", (e) => {
        state.resultsSearch = e.target.value || "";
        renderResultsTable();
      });
    }

    // Open Pair Comparison from Dashboard or Results table (delegated once on workspace)
    if (els.workspaceShellView) {
      els.workspaceShellView.addEventListener("click", (e) => {
        const inspectBtn = e.target.closest("[data-inspect-pair]");
        if (inspectBtn) {
          const idx = Number(inspectBtn.getAttribute("data-inspect-pair"));
          if (Number.isInteger(idx) && state.analysis.pairs[idx]) {
            state.selectedPairIndex = idx;
            state.activePassageIndex = 0;
            renderComparisonPage();
            switchWorkspacePage("compare");
          }
          return;
        }

        const jumpBtn = e.target.closest("[data-jump-passage]");
        if (jumpBtn) {
          const pIdx = Number(jumpBtn.getAttribute("data-jump-passage"));
          if (Number.isInteger(pIdx)) focusMatchingPassage(pIdx, "both");
          return;
        }

        const loadAnalysisBtn = e.target.closest("[data-load-analysis]");
        if (loadAnalysisBtn) {
          const id = loadAnalysisBtn.getAttribute("data-load-analysis");
          const found = state.savedAnalyses.find((a) => a.id === id);
          if (found) {
            hydrateAnalysisIntoActiveView(found);
            renderAllWorkspacePanels();
            switchWorkspacePage("results");
            showToast("Loaded saved analysis results.");
          }
          return;
        }

        const deleteAnalysisBtn = e.target.closest("[data-delete-analysis]");
        if (deleteAnalysisBtn) {
          const id = deleteAnalysisBtn.getAttribute("data-delete-analysis");
          const session = getActiveSession();
          const storage = window.TRACE && window.TRACE.Storage;
          if (session && storage && id) {
            storage.deleteAnalysis(session.id, id).then(async () => {
              if (state.activeAnalysisId === id) state.activeAnalysisId = null;
              await restoreAccountWorkspace(session.id);
              showToast("Deleted analysis record.");
            });
          }
        }
      });
    }

    if (els.comparePairSelect) {
      els.comparePairSelect.addEventListener("change", (e) => {
        state.selectedPairIndex = Number(e.target.value) || 0;
        state.activePassageIndex = 0;
        renderComparisonPage();
      });
    }

    if (els.prevPassageBtn) {
      els.prevPassageBtn.addEventListener("click", () => {
        focusMatchingPassage(state.activePassageIndex - 1, "both");
      });
    }

    if (els.nextPassageBtn) {
      els.nextPassageBtn.addEventListener("click", () => {
        focusMatchingPassage(state.activePassageIndex + 1, "both");
      });
    }

    // Click any highlighted passage in Doc A to jump to counterpart in Doc B (and vice versa)
    const handlePassageSpanClick = (e) => {
      const mark = e.target.closest("[data-passage-id]");
      if (!mark) return;
      const pid = mark.getAttribute("data-passage-id");
      const side = mark.getAttribute("data-side");
      const pair = state.analysis.pairs[state.selectedPairIndex];
      if (!pair) return;
      const pIdx = pair.linkedPassages.findIndex((p) => p.id === pid);
      if (pIdx !== -1) {
        focusMatchingPassage(pIdx, side === "A" ? "B" : "A");
      }
    };
    if (els.compareDocABody) els.compareDocABody.addEventListener("click", handlePassageSpanClick);
    if (els.compareDocBBody) els.compareDocBBody.addEventListener("click", handlePassageSpanClick);

    if (els.confirmClearAccountDataBtn) {
      els.confirmClearAccountDataBtn.addEventListener("click", async () => {
        const session = getActiveSession();
        const storage = window.TRACE && window.TRACE.Storage;
        if (!session || !storage) return;
        try {
          await storage.clearAccountData(session.id);
          clearInMemoryWorkspaceState();
          showToast("Cleared all saved submissions and results for this account.");
        } catch (err) {
          showToast(`Unable to clear data: ${(err && err.message) || "Storage error"}`);
        }
      });
    }

    // Lily Helper Widget controls
    if (els.lilyHelperToggleBtn) {
      els.lilyHelperToggleBtn.addEventListener("click", () => {
        const isCurrentlyHidden =
          els.lilyHelperDrawer && els.lilyHelperDrawer.classList.contains("d-none");
        setLilyDrawerOpen(Boolean(isCurrentlyHidden));
      });
    }

    if (els.lilyHelperCloseBtn) {
      els.lilyHelperCloseBtn.addEventListener("click", () => setLilyDrawerOpen(false));
    }

    if (els.lilyChipsContainer) {
      els.lilyChipsContainer.addEventListener("click", (e) => {
        const chip = e.target.closest("[data-lily-question]");
        if (!chip) return;
        handleLilyQuestion(chip.getAttribute("data-lily-question"));
      });
    }

    if (els.lilyChatForm) {
      els.lilyChatForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = els.lilyChatInput ? els.lilyChatInput.value : "";
        if (els.lilyChatInput) els.lilyChatInput.value = "";
        handleLilyQuestion(text);
      });
    }

    document.addEventListener("keydown", (e) => {
      if (
        e.key === "Escape" &&
        els.lilyHelperDrawer &&
        !els.lilyHelperDrawer.classList.contains("d-none")
      ) {
        setLilyDrawerOpen(false);
      }
    });

    // Protect against hash-based unauthenticated navigation attempts
    window.addEventListener("hashchange", () => {
      const hash = window.location.hash.replace(/^#/, "").toLowerCase();
      if (Object.prototype.hasOwnProperty.call(PAGE_TITLES, hash)) {
        enterProtectedWorkspace(hash);
      }
    });
  }

  // =========================================================================
  // 14. First-Load Canvas Intro ("TRACE" — 3-Stage Ring, Burst & Reveal)
  // =========================================================================

  function hideTraceIntroImmediately() {
    const overlay = els.traceIntroOverlay || document.getElementById("traceIntroOverlay");
    if (!overlay) return;
    overlay.classList.add("is-fading", "is-done");
  }

  function runTraceParticleIntro() {
    const overlay = els.traceIntroOverlay || document.getElementById("traceIntroOverlay");
    const canvas = els.traceIntroCanvas || document.getElementById("traceIntroCanvas");
    const wordmark = els.traceIntroWordmark || document.getElementById("traceIntroWordmark");
    const skipBtn = els.traceIntroSkipBtn || document.getElementById("traceIntroSkipBtn");
    if (!overlay || !canvas) return;

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      hideTraceIntroImmediately();
      return;
    }

    let ctx = null;
    try {
      ctx = canvas.getContext("2d");
    } catch (_) {
      ctx = null;
    }
    if (!ctx) {
      hideTraceIntroImmediately();
      return;
    }

    const width = Math.max(window.innerWidth || 0, 320);
    const height = Math.max(window.innerHeight || 0, 320);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = width / 2;
    const cy = height / 2;
    const baseRadius = Math.max(82, Math.min(width, height) * 0.165);
    const maxBurstReach = Math.hypot(width, height) * 0.56;

    const PARTICLE_COUNT = 260;
    const STAGE_1_END_MS = 800; // Revolving luminous particle circle (0ms - 800ms)
    const STAGE_2_END_MS = 1750; // Radial burst + glowing "TRACE" reveal (800ms - 1750ms)
    const FADE_MS = 450; // Smooth overlay fade into landing view (1750ms - 2200ms)

    const palette = ["#935073", "#F6DBC0", "#F8F4E9"];

    const particles = Array.from({ length: PARTICLE_COUNT }, (_, index) => {
      const baseAngle = (index / PARTICLE_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      const radialOffset = (Math.random() - 0.5) * 22;
      const angularSpeed = 1.65 + (Math.random() - 0.5) * 0.7; // rad/sec
      const burstSpeed = maxBurstReach * (0.42 + Math.random() * 0.65);
      return {
        angle: baseAngle,
        angularSpeed,
        orbitRadius: baseRadius + radialOffset,
        radius: 1.4 + Math.random() * 2.1,
        glowRadius: 6 + Math.random() * 7,
        color: palette[index % palette.length],
        twinklePhase: Math.random() * Math.PI * 2,
        burstSpeed,
        burstAngleOffset: (Math.random() - 0.5) * 0.42,
        driftX: (Math.random() - 0.5) * 44,
        driftY: -18 - Math.random() * 48,
        burstStartX: cx,
        burstStartY: cy,
        burstStartAngle: baseAngle,
      };
    });

    let rafId = 0;
    let startTime = 0;
    let lastTime = 0;
    let finished = false;
    let burstTriggered = false;
    let fadeStarted = false;
    let fadeTimer = 0;

    function cleanupListeners() {
      overlay.removeEventListener("click", handleSkipClick);
      if (skipBtn) skipBtn.removeEventListener("click", handleSkipClick);
    }

    function finishIntro(immediate) {
      if (finished) return;
      finished = true;
      cleanupListeners();

      if (immediate) {
        if (rafId) cancelAnimationFrame(rafId);
        if (fadeTimer) clearTimeout(fadeTimer);
        overlay.classList.add("is-fading");
        window.setTimeout(() => {
          overlay.classList.add("is-done");
        }, 180);
        return;
      }

      if (!fadeStarted) {
        fadeStarted = true;
        overlay.classList.add("is-fading");
      }
      fadeTimer = window.setTimeout(() => {
        if (rafId) cancelAnimationFrame(rafId);
        overlay.classList.add("is-done");
      }, FADE_MS);
    }

    function handleSkipClick(event) {
      if (event && typeof event.stopPropagation === "function") {
        event.stopPropagation();
      }
      finishIntro(true);
    }

    overlay.addEventListener("click", handleSkipClick);
    if (skipBtn) skipBtn.addEventListener("click", handleSkipClick);

    function easeOutQuart(t) {
      return 1 - Math.pow(1 - t, 4);
    }

    function renderFrame(timestamp) {
      if (finished) return;
      if (!startTime) {
        startTime = timestamp;
        lastTime = timestamp;
      }

      const elapsed = timestamp - startTime;
      const dt = Math.min(0.05, Math.max(0, (timestamp - lastTime) / 1000));
      lastTime = timestamp;

      // Trigger Stage 2 outward radial burst & glowing "TRACE" reveal at 800ms
      if (!burstTriggered && elapsed >= STAGE_1_END_MS) {
        burstTriggered = true;
        if (wordmark) wordmark.classList.add("is-visible");
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.burstStartX = cx + Math.cos(p.angle) * p.orbitRadius;
          p.burstStartY = cy + Math.sin(p.angle) * p.orbitRadius;
          p.burstStartAngle = p.angle + p.burstAngleOffset;
        }
      }

      // Trigger Stage 3 smooth fade into #landingView at 1750ms (done at 2200ms)
      if (!fadeStarted && elapsed >= STAGE_2_END_MS) {
        fadeStarted = true;
        overlay.classList.add("is-fading");
        fadeTimer = window.setTimeout(() => {
          finished = true;
          cleanupListeners();
          if (rafId) cancelAnimationFrame(rafId);
          overlay.classList.add("is-done");
        }, FADE_MS);
      }

      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      const ringProgress = Math.min(1, elapsed / STAGE_1_END_MS);
      const burstElapsed = Math.max(0, elapsed - STAGE_1_END_MS);
      const burstDuration = STAGE_2_END_MS - STAGE_1_END_MS;
      const burstProgress = burstTriggered
        ? Math.min(1.35, burstElapsed / burstDuration)
        : 0;
      const burstEase = easeOutQuart(Math.min(1, burstProgress));

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        let x;
        let y;
        let alpha;

        if (!burstTriggered) {
          p.angle += p.angularSpeed * dt;
          const wobble = Math.sin(elapsed * 0.008 + p.twinklePhase) * 3.5;
          const r = p.orbitRadius + wobble;
          x = cx + Math.cos(p.angle) * r;
          y = cy + Math.sin(p.angle) * r;
          const entryFade = Math.min(1, ringProgress / 0.25);
          const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 0.012 + p.twinklePhase);
          alpha = entryFade * twinkle;
        } else {
          const travel = p.burstSpeed * burstEase;
          const sparkArc = p.burstStartAngle + 0.14 * burstEase;
          x = p.burstStartX + Math.cos(sparkArc) * travel + p.driftX * burstProgress;
          y = p.burstStartY + Math.sin(sparkArc) * travel + p.driftY * burstProgress;
          alpha = Math.max(0, 0.92 * (1 - Math.min(1, burstProgress * 0.85)));
        }

        if (alpha <= 0.01) continue;

        // Soft additive radial halo
        ctx.globalAlpha = alpha * 0.26;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, p.glowRadius, 0, Math.PI * 2);
        ctx.fill();

        // Crisp glowing particle core
        ctx.globalAlpha = alpha * 0.9;
        ctx.beginPath();
        ctx.arc(x, y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      if (!finished) {
        rafId = requestAnimationFrame(renderFrame);
      }
    }

    rafId = requestAnimationFrame(renderFrame);
  }

  async function init() {
    cacheElements();
    initTheme();
    initLilyHelper();
    getDemoAccounts(); // Ensure predefined demo professors exist
    bindEvents();

    // Check URL hash or persistent demo session
    const hash = window.location.hash.replace(/^#/, "").toLowerCase();
    const session = getActiveSession();

    if (Object.prototype.hasOwnProperty.call(PAGE_TITLES, hash)) {
      hideTraceIntroImmediately();
      await enterProtectedWorkspace(hash);
      return;
    }

    if (session) {
      updateSessionUI();
      await restoreAccountWorkspace(session.id);
    } else {
      renderAllWorkspacePanels();
    }
    showLandingView();
    runTraceParticleIntro();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
