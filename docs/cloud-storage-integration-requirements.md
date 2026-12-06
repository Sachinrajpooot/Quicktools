# Cloud storage picker integration requirements

QuickTools24 currently uses the browser's native file picker and drag-and-drop. On Android, the native picker may expose Google Drive, Dropbox or another installed document provider, depending on the device and installed apps. This is not the same as a direct in-page cloud chooser.

A direct cloud chooser must not be shown as if it works until its provider application is configured.

## Google Drive Picker

Required public application configuration:
- Google Cloud project number (Picker App ID)
- OAuth 2.0 Web Client ID with `https://quicktools24.in` authorized as a JavaScript origin
- Google Picker API enabled
- Google Drive API enabled
- Browser API key restricted to the QuickTools24 origin and `https://docs.google.com/*` for the Picker iframe

The integration requests the narrow `drive.file` scope, lets the visitor select PDF/image files in Google Picker, then retrieves the selected file bytes using the visitor's OAuth access token. Do not request full Drive access. The browser API key must be restricted to the QuickTools24 website origin and, because Picker is hosted in an iframe, `https://docs.google.com/*`; restrict API usage to Google Picker API and Google Drive API.

## Dropbox Chooser

Required public application configuration:
- Dropbox App Key
- QuickTools24 domain registered in the Dropbox app console
- Chooser enabled for the app

Use Dropbox Chooser with `linkType: "direct"` to obtain a temporary direct download URL, fetch the selected file bytes immediately in the browser (Dropbox direct links support CORS), and pass the resulting File objects to the active tool. Do not expose an app secret in browser code.

## Security and UX rules

- Never commit OAuth client secrets, refresh tokens, or Dropbox app secrets.
- Public browser keys must be restricted to the QuickTools24 website and only the required APIs.
- Show provider buttons only when their configuration is present and validated.
- Keep the regular device picker and drag-and-drop available if a cloud provider is unavailable.
- Display a clear error when a provider cannot return or download a selected file.
- Do not claim that files stay on-device if the provider download or tool processing sends them elsewhere.

## Implementation status in PR #146

- The Google Picker and Dropbox Chooser integration code is now included in `cloud-storage.js`.
- The public configuration placeholders are in `cloud-storage-config.js`.
- Provider buttons are hidden unless the required public configuration values are present; the normal device picker and drag-and-drop remain available.
- Google Drive uses OAuth `drive.file`, filters to PDF/JPEG/PNG, downloads selected file bytes, and adds real File objects to the current tool.
- Dropbox uses Chooser direct links, downloads selected file bytes immediately, and adds real File objects to the current tool.
- No OAuth client secret, refresh token, Dropbox app secret, or access token is stored in the repository.
- Public configuration values are populated in this PR. Provider buttons will appear when the corresponding SDKs load. Google API-key restrictions and live-domain OAuth/Chooser testing are still required before enabling this integration on the production site.

## Configuration and verification status

The public values are now populated in `cloud-storage-config.js`. Do not add any client secret or access token.
1. Google Cloud project number (Picker App ID).
2. Google OAuth 2.0 Web Client ID.
3. Google browser API key.
4. Dropbox Chooser App Key.

Before production activation, confirm Google Picker API and Google Drive API are enabled; set OAuth Authorized JavaScript origins to `https://quicktools24.in` and `https://www.quicktools24.in` if both hostnames serve the site; restrict the browser API key to `https://quicktools24.in/*`, `https://www.quicktools24.in/*`, and `https://docs.google.com/*`; restrict its APIs to Google Picker API and Google Drive API; and confirm `quicktools24.in` is registered in Dropbox Chooser settings. Then test Google sign-in, file selection/download, Dropbox selection/download, and the active tool's file preview on the production domain. Never paste client secrets or Dropbox app secrets into the config file.
