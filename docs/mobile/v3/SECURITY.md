# Security and privacy

Health data is the most sensitive data this app holds. These rules follow the control groups of OWASP MASVS (storage, crypto, auth, network, platform, code, resilience, privacy). They are engineering rules, not a legal opinion or a certificate.

**Law.** Key parts of Sri Lanka's Personal Data Protection Act No. 9 of 2022 start on 1 January 2027 (Gazette 2498/16 of 22 July 2026). Health data gets special protection there. Before real patients use the app, the hospital must supply the privacy notice, the legal basis or consent text, the retention periods and a contact person, with legal advice. Never write "compliant", "certified" or "100% secure" in the app or the documents.

## What must be true
### On the phone
1. Tokens, cache key and app-lock setting: only in `expo-secure-store`.
2. Query cache: AES-GCM with `expo-crypto` (`AESEncryptionKey`, `aesEncryptAsync`, `aesDecryptAsync`). New random key per sign-in. New nonce for each write (the library does this; do not pass a fixed nonce). Associated data = branch id and account id. Maximum age 24 hours. Delete key and file on sign-out, branch switch and account change.
3. Assistant chat, reminders and family profile choice: same encrypted store for signed-in users.
4. Never in AsyncStorage, logs, crash texts, notifications, URLs, query strings or the clipboard: names, numbers, dates of birth, diagnoses, medicines, results, amounts, tokens.
5. PDFs: create in the cache folder, share, then delete. Clean old ones at start.
6. Screen capture is blocked on health, bill and pass screens, and the app-switcher preview is hidden. The patient can turn this off.
7. No analytics, advertising or tracking package.

### Network
8. Release builds use HTTPS only (`assertSecureUrl` exists; keep it). The directory file too.
9. The token goes only to the base URL of its own branch. Never follow a URL from a reply or a notification with the token.
10. Replies are checked with zod. Deep links and push targets are checked against a fixed list.
11. Certificate pinning: not in v3. A wrong pin locks every patient out, and each hospital has its own certificate. Write this in the risk list.

### Server
12. Access is decided on the server for every request from the token and the profile link. Hidden buttons are not security.
13. Every query for patient data filters by `patientId`. Another patient's id gives 404.
14. Argon2id for passwords, hashed refresh and reset tokens, rotation with reuse detection, lockout, rate limits.
15. Validate with DTOs (`whitelist`, `forbidNonWhitelisted`). Prices, totals, status and ids of other people are never taken from the app.
16. One access log row for each read of a visit, prescription or lab report.
17. Secrets only in environment variables. Different secrets per branch and per purpose.
18. Logs without bodies, URLs with ids, emails or phone numbers.

### People and process
19. Test and demo data is synthetic. Never copy real patient data to a developer PC.
20. Family links need staff approval.
21. The assistant gives no medical advice and sends nothing to an AI service in v3.

## Checklist for step R01
Write the result and proof of each line in `docs/mobile/v3/SECURITY_REVIEW.md`.

| # | Check | How |
|---|---|---|
| 1 | No plain health data on the phone | Test that fills the app, then searches all AsyncStorage values for known names and numbers |
| 2 | Sign-out leaves nothing | Same search after sign-out |
| 3 | Changing id in every `/me` route | Automated test with two patients |
| 4 | Changing the profile header | Test with unlinked, pending, expired and revoked links |
| 5 | Staff token on patient routes and the reverse | Automated test |
| 6 | Token of branch A on branch B | Test with another `BRANCH_ID` and secret |
| 7 | Old refresh token used again | Session revoked |
| 8 | Guessing on claim, login, reset, short code | 429 or lock, same message |
| 9 | Draft and unsigned data | Never returned |
| 10 | Price or status sent by the app | Refused |
| 11 | Double tap and parallel requests | One booking, one order, one bill |
| 12 | Text with `<script>` in notes | Shown as text in app and PDF |
| 13 | Links and push with strange targets | Safe screen |
| 14 | Log output of a full test run | No personal data |
| 15 | Release build with mock, http or no directory | Refuses to start or to connect |
| 16 | Packages | `npm audit`, licences, no unused package |
| 17 | Permissions in app.json | Only used ones |
| 18 | Secrets in git history | Search the v3 branch |

If a serious problem is found, stop feature work, write the failing test first, then fix it.
