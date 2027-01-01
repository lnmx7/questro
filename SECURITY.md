# QUESTRO — Security, Licensing & Compatibility

Copyright © lnmx. All rights reserved.

## Protection included in this release

- A license server (hosted separately, not inside this package) is now **required** for the extension to function. `license-client.js`, imported by `sw.js`, checks in with that server on install, on browser startup, and every 15 minutes via `chrome.alarms`.
- The server can put the extension into: normal operation, maintenance (custom message), a full kill switch, or a ban (by IP or per-install fingerprint).
- When the server reports anything other than normal operation, or cannot be reached at all, the extension blocks its own network calls to discord.com (`chrome.declarativeNetRequest` dynamic rule) and `license-gate.js` shows a full-page notice to the user. The extension is fail-closed: no server reachable means no functionality, by design.
- On every successful check, the client re-hashes its own core files (SHA-256, via the Web Crypto API) and compares them against the manifest the server sends. A mismatch is reported to the server, the extension's local storage is cleared, and the extension locks itself until reinstalled from a clean copy.
- `integrity.json` in this package still lists SHA-256 digests for every file under `ext/`, for manual verification before installing.

## Important limitation — please read before relying on this

Browser extensions cannot delete, overwrite, or "restore" their own installed package files at runtime; the browser enforces that the installed files are read-only, on every Chromium-based browser, regardless of obfuscation or any code included here. "Automatic repair" is therefore implemented as: **detect → disable → direct the user to reinstall a clean copy** — not as silent file replacement. Anyone claiming an extension can silently rewrite its own files from within itself is describing something the Manifest V3 extension model does not allow.

This is tamper *detection and response*, not tamper-proofing. A sufficiently determined person who can edit the extension's own files can also, in principle, edit `license-client.js` itself to stop it from checking in at all — at that point enforcement depends entirely on the server, and on that person not bothering to go further, not on anything client-side. No client-side mechanism can make that impossible.

## Compatibility

- Requires `chrome.alarms` (new permission added in this release) and `chrome.declarativeNetRequest` dynamic rules, both supported on current Chrome, Brave and recent Kiwi Browser builds. Kiwi's Manifest V3 API support has historically lagged behind Chrome; test this release on the specific Kiwi version you intend to support before shipping.
- No change to the original UI, settings, or quest-completion behavior.
- Before first use, set the real license server URL in `license-client.js` (`SERVER_URL`) and add that domain to `host_permissions` in `manifest.json`.

## Release process

1. Deploy the license server (see the separate server package) and set its real domain in `license-client.js` and `manifest.json`.
2. After any change to `ext/`, regenerate `integrity.json` and push the same file hashes to the server via `tools/gen-manifest.js` so the client's self-check has something current to compare against.
3. Verify the ZIP's external SHA-256 sidecar through a trusted, independent channel before distributing.
