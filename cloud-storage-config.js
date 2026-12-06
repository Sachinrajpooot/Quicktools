/* Public browser configuration only. Never place OAuth client secrets or Dropbox app secrets here. */
window.Q24_CLOUD_CONFIG = Object.freeze({
  google: {
    // Google Cloud project number (Picker App ID)
    appId: "",
    // OAuth 2.0 Web Client ID; authorize https://quicktools24.in
    clientId: "",
    // Browser API key restricted to https://quicktools24.in/*
    apiKey: ""
  },
  dropbox: {
    // Dropbox Chooser App Key (not the app secret)
    appKey: ""
  }
});
