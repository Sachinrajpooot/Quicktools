(function () {
  "use strict";
  const config = window.Q24_CLOUD_CONFIG || {};
  const GOOGLE_SCOPE = "https://www.googleapis.com/auth/drive.file";
  let googleReady, dropboxReady;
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
      button.setAttribute("aria-hidden", button.hidden ? "true" : "false");
    });
  }
  function addFiles(input, files) {
    if (!files.length) return;
    const previous = input.multiple && input.id === "files"
      ? (window.q24MergeFiles || [])
      : [...input.files];
    const unique = [...previous];
    for (const file of files) {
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
      if (document.getElementById(id)) {
        const existing = document.getElementById(id);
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
  async function ensureGoogle() {
    if (!googleReady) googleReady = (async () => {
      await Promise.all([
        loadScript("https://accounts.google.com/gsi/client", "q24-google-identity"),
        loadScript("https://apis.google.com/js/api.js", "q24-google-api")
      ]);
      await new Promise((resolve, reject) => {
        if (!window.gapi) return reject(new Error("Google API SDK is unavailable."));
        window.gapi.load("picker", { callback: resolve, onerror: () => reject(new Error("Google Picker could not load.")) });
      });
      if (!window.google || !google.accounts || !google.accounts.oauth2 || !google.picker) throw new Error("Google Picker is not ready.");
    })();
    return googleReady;
  }
  async function openGoogle(input) {
    const c = config.google || {};
    await ensureGoogle();
    const token = await new Promise((resolve, reject) => {
      const client = google.accounts.oauth2.initTokenClient({
        client_id: c.clientId,
        scope: GOOGLE_SCOPE,
        callback: result => result && result.access_token ? resolve(result.access_token) : reject(new Error(result && result.error_description || "Google Drive authorization was not completed.")),
        error_callback: error => reject(new Error(error && error.message || "Google Drive authorization failed."))
      });
      client.requestAccessToken({ prompt: "consent" });
    });
    await new Promise((resolve, reject) => {
      const view = new google.picker.DocsView(google.picker.ViewId.DOCS)
        .setIncludeFolders(false)
        .setMimeTypes("application/pdf,image/jpeg,image/png");
      const picker = new google.picker.PickerBuilder()
        .addView(view)
        .setOAuthToken(token)
        .setDeveloperKey(c.apiKey)
        .setAppId(String(c.appId))
        .enableFeature(google.picker.Feature.MULTISELECT_ENABLED)
        .setTitle("Choose PDF or image files")
        .setCallback(async data => {
          if (data.action === google.picker.Action.CANCEL) return resolve();
          if (data.action !== google.picker.Action.PICKED) return;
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
            resolve();
          } catch (error) { reject(error); }
        });
      picker.build().setVisible(true);
    });
  }
  async function ensureDropbox() {
    if (!dropboxReady) dropboxReady = loadScript("https://www.dropbox.com/static/api/2/dropins.js", "q24-dropbox-chooser", { "data-app-key": config.dropbox.appKey });
    return dropboxReady;
  }
  async function openDropbox(input) {
    await ensureDropbox();
    if (!window.Dropbox || typeof window.Dropbox.choose !== "function") throw new Error("Dropbox Chooser is unavailable.");
    await new Promise((resolve, reject) => {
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
            resolve();
          } catch (error) { reject(error); }
        },
        cancel: resolve,
        linkType: "direct",
        multiselect: true,
        extensions: [".pdf", ".jpg", ".jpeg", ".png"],
        folderselect: false
      });
    });
  }
  async function open(provider, input) {
    if (!input) return;
    if (!configured(provider)) {
      setStatus(provider === "google" ? "Google Drive is not configured yet." : "Dropbox is not configured yet.");
      return;
    }
    try {
      setStatus("Connecting to " + (provider === "google" ? "Google Drive…" : "Dropbox…"));
      if (provider === "google") await openGoogle(input);
      else if (provider === "dropbox") await openDropbox(input);
    } catch (error) {
      setStatus((provider === "google" ? "Google Drive: " : "Dropbox: ") + (error && error.message || "Could not import selected files."));
    }
  }
  window.Q24CloudStorage = Object.freeze({ open, configured });
  syncButtons();
  new MutationObserver(syncButtons).observe(document.documentElement, { childList: true, subtree: true });
})();
