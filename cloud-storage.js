(function () {
  "use strict";
  const config = window.Q24_CLOUD_CONFIG || {};
  const GOOGLE_SCOPE = "https://www.googleapis.com/auth/drive.file";
  let googleLoadPromise, dropboxLoadPromise, googleLoaded = false, dropboxLoaded = false;
  const setStatus = message => {
    const node = document.getElementById("status");
    if (node) node.textContent = message;
  };
  const configured = key => key === "google"
    ? !!(config.google && config.google.appId && config.google.clientId && config.google.apiKey)
    : !!(config.dropbox && config.dropbox.appKey);
  function syncButtons() {
    document.querySelectorAll("[data-cloud-provider]").forEach(button => {
      const key = button.dataset.cloudProvider;
      button.hidden = !configured(key);
      button.disabled = !button.hidden && (key === "google" ? !googleLoaded : !dropboxLoaded);
      button.setAttribute("aria-hidden", button.hidden ? "true" : "false");
      if (!button.hidden && button.disabled) button.title = "Connecting to " + (key === "google" ? "Google Drive…" : "Dropbox…");
    });
  }
  function addFiles(input, files) {
    if (!files.length) return;
    const isMerge = input.multiple && document.getElementById("mtitle")?.textContent === "Merge PDF";
    const previous = !input.multiple ? [] : (isMerge ? (window.q24MergeFiles || []) : [...input.files]);
    const incoming = input.multiple ? files : files.slice(0, 1);
    const unique = [...previous];
    for (const file of incoming) {
      if (!unique.some(old => old.name === file.name && old.size === file.size && old.lastModified === file.lastModified)) unique.push(file);
    }
    const transfer = new DataTransfer();
    unique.forEach(file => transfer.items.add(file));
    input.files = transfer.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    setStatus(files.length + " file(s) added from cloud storage.");
  }
  function loadScript(src, id, attrs) {
    return new Promise((resolve, reject) => {
      const existing = document.getElementById(id);
      if (existing) {
        if (existing.dataset.loaded === "true") return resolve();
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", reject, { once: true });
        return;
      }
      const script = document.createElement("script");
      script.id = id;
      script.src = src;
      script.async = true;
      Object.entries(attrs || {}).forEach(([name, value]) => script.setAttribute(name, value));
      script.onload = () => { script.dataset.loaded = "true"; resolve(); };
      script.onerror = () => reject(new Error("Could not load the " + id + " provider SDK."));
      document.head.appendChild(script);
    });
  }
  function ensureGoogle() {
    if (!googleLoadPromise) googleLoadPromise = Promise.all([
      loadScript("https://accounts.google.com/gsi/client", "q24-google-identity"),
      loadScript("https://apis.google.com/js/api.js", "q24-google-api")
    ]).then(() => new Promise((resolve, reject) => {
      if (!window.gapi) return reject(new Error("Google API SDK is unavailable."));
      window.gapi.load("picker", { callback: resolve, onerror: () => reject(new Error("Google Picker could not load.")) });
    })).then(() => {
      if (!window.google || !google.accounts || !google.accounts.oauth2 || !google.picker) throw new Error("Google Picker is not ready.");
      googleLoaded = true;
      syncButtons();
    }).catch(error => { googleLoadPromise = null; setStatus("Google Drive: " + error.message); throw error; });
    return googleLoadPromise;
  }
  function ensureDropbox() {
    if (!dropboxLoadPromise) dropboxLoadPromise = loadScript(
      "https://www.dropbox.com/static/api/2/dropins.js",
      "q24-dropbox-chooser",
      { "data-app-key": config.dropbox.appKey }
    ).then(() => {
      if (!window.Dropbox || typeof window.Dropbox.choose !== "function") throw new Error("Dropbox Chooser is unavailable.");
      dropboxLoaded = true;
      syncButtons();
    }).catch(error => { dropboxLoadPromise = null; setStatus("Dropbox: " + error.message); throw error; });
    return dropboxLoadPromise;
  }
  function showGooglePicker(input, token) {
    const view = new google.picker.DocsView(google.picker.ViewId.DOCS)
      .setIncludeFolders(false)
      .setMimeTypes("application/pdf,image/jpeg,image/png");
    const picker = new google.picker.PickerBuilder()
      .addView(view)
      .setOAuthToken(token)
      .setDeveloperKey(config.google.apiKey)
      .setAppId(String(config.google.appId))
      .enableFeature(google.picker.Feature.MULTISELECT_ENABLED)
      .setTitle("Choose PDF or image files")
      .setCallback(async data => {
        if (data.action === google.picker.Action.CANCEL || data.action !== google.picker.Action.PICKED) return;
        try {
          const docs = data.docs || [];
          const files = await Promise.all(docs.map(async doc => {
            const response = await fetch("https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(doc.id) + "?alt=media", {
              headers: { Authorization: "Bearer " + token }
            });
            if (!response.ok) throw new Error("Could not download " + (doc.name || "a selected Drive file") + ".");
            const blob = await response.blob();
            return new File([blob], doc.name || "drive-file", { type: doc.mimeType || blob.type || "application/octet-stream", lastModified: Date.now() });
          }));
          addFiles(input, files);
        } catch (error) { setStatus("Google Drive: " + (error.message || "Could not import selected files.")); }
      });
    picker.build().setVisible(true);
  }
  function openGoogle(input) {
    // Call the OAuth popup synchronously inside the user's click handler.
    const client = google.accounts.oauth2.initTokenClient({
      client_id: config.google.clientId,
      scope: GOOGLE_SCOPE,
      callback: result => {
        if (result && result.access_token) showGooglePicker(input, result.access_token);
        else setStatus("Google Drive: " + (result && result.error_description || "Authorization was not completed."));
      },
      error_callback: error => setStatus("Google Drive: " + (error && error.message || "Authorization failed."))
    });
    client.requestAccessToken({ prompt: "consent" });
  }
  function openDropbox(input) {
    // Open Chooser synchronously inside the user's click handler to avoid popup blocking.
    window.Dropbox.choose({
      success: async entries => {
        try {
          const files = await Promise.all(entries.map(async entry => {
            const response = await fetch(entry.link);
            if (!response.ok) throw new Error("Could not download " + (entry.name || "a selected Dropbox file") + ".");
            const blob = await response.blob();
            return new File([blob], entry.name || "dropbox-file", { type: blob.type || "application/octet-stream", lastModified: Date.now() });
          }));
          addFiles(input, files);
        } catch (error) { setStatus("Dropbox: " + (error.message || "Could not import selected files.")); }
      },
      cancel: () => {},
      linkType: "direct",
      multiselect: true,
      extensions: [".pdf", ".jpg", ".jpeg", ".png"],
      folderselect: false
    });
  }
  function open(provider, input) {
    if (!input) return;
    if (!configured(provider)) {
      setStatus(provider === "google" ? "Google Drive is not configured yet." : "Dropbox is not configured yet.");
      return;
    }
    if (provider === "google") {
      if (!googleLoaded) { setStatus("Google Drive is still connecting. Please try again in a moment."); return; }
      setStatus("Opening Google Drive…");
      openGoogle(input);
    } else if (provider === "dropbox") {
      if (!dropboxLoaded) { setStatus("Dropbox is still connecting. Please try again in a moment."); return; }
      setStatus("Opening Dropbox…");
      openDropbox(input);
    }
  }
  window.Q24CloudStorage = Object.freeze({ open, configured });
  syncButtons();
  if (configured("google")) ensureGoogle().catch(() => {});
  if (configured("dropbox")) ensureDropbox().catch(() => {});
  new MutationObserver(syncButtons).observe(document.documentElement, { childList: true, subtree: true });
})();
