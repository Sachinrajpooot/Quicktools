# Cloud storage picker integration requirements

QuickTools24 currently uses the browser's native file picker and drag-and-drop. On Android, the native picker may expose Google Drive, Dropbox or another installed document provider, depending on the device and installed apps. This is not the same as a direct in-page cloud chooser.

A direct cloud chooser must not be shown as if it works until its provider application is configured.

## Google Drive Picker

Required public application configuration:
- Google Cloud project number (Picker App ID)
- OAuth 2.0 Web Client ID with `https://quicktools24.in` authorized as a JavaScript origin
- Google Picker API enabled
- Google Drive API enabled
- Browser API key restricted to the QuickTools24 origin

The integration should request the narrowest practical Drive scope, let the visitor select files, then retrieve the selected file bytes using the authorized Drive API. Do not request full Drive access unless the feature requires it.

## Dropbox Chooser

Required public application configuration:
- Dropbox App Key
- QuickTools24 domain registered in the Dropbox app console
- Chooser enabled for the app

Use Dropbox Chooser to obtain a selected file URL and fetch the file with appropriate CORS handling. Do not expose an app secret in browser code.

## Security and UX rules

- Never commit OAuth client secrets, refresh tokens, or Dropbox app secrets.
- Public browser keys must be restricted to the QuickTools24 domain.
- Show provider buttons only when their configuration is present and validated.
- Keep the regular device picker and drag-and-drop available if a cloud provider is unavailable.
- Display a clear error when a provider cannot return or download a selected file.
- Do not claim that files stay on-device if the provider download or tool processing sends them elsewhere.

## Current status

The current design update improves the universal device picker and explains that installed cloud providers may appear in the native picker. Direct Google Drive Picker and Dropbox Chooser remain pending the public app configuration listed above; no non-working cloud buttons are displayed.
