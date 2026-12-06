/* Public browser configuration only. Never place OAuth client secrets or Dropbox app secrets here. */
window.Q24_CLOUD_CONFIG = Object.freeze({
  google: {
    // Google Cloud project number (Picker App ID)
    appId: "161654018245",
    // OAuth 2.0 Web Client ID; authorize https://quicktools24.in
    clientId: "161654018245-ernvkcen7hvbiikpv3ebveukh9qdn66g.apps.googleusercontent.com",
    // Browser API key restricted to https://quicktools24.in/*
    apiKey: "AIzaSyAMK4pO4GAEbjbrXcKe8Ff9e-gqXbtGZh4"
  },
  dropbox: {
    // Dropbox Chooser App Key (not the app secret)
    appKey: "gqxxjwbcg7qumi8"
  }
});
