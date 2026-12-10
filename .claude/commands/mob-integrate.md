---
description: Switch a mobile feature from the mock adapter to the real backend API
argument-hint: [auth | patient | doctor | queue]
---

Integrate mobile area `$ARGUMENTS` with the real backend.

1. Check the backend actually has the endpoints: read `backend/src` controllers (read only) and, if available, the Swagger spec. Compare to `docs/mobile/BACKEND_REQUIREMENTS.md`. List what exists, what is missing and what differs (field names, enum values, status codes). If endpoints are missing, stop and print the exact list for the backend member; do not invent endpoints and do not edit `backend/`.
2. For endpoints that exist: update only `src/api/<area>.ts` (real adapter) and `src/types`/zod schemas so responses are mapped to the app's types in one place. Screens and components must not change. Keep mock implementations working.
3. Add contract tests with sample payloads copied from the backend DTOs/Swagger examples (no real personal data).
4. Run the gate inside `mobile/`. Commit `feat(mobile): integrate <area> API`. Never push, never read `.env*`.
5. Tell the user how to test: backend running on the PC, `EXPO_PUBLIC_API_URL=http://<PC-IP>:3001/api/v1`, `EXPO_PUBLIC_USE_MOCK=false`, phone on the same Wi-Fi, firewall allows port 3001, then restart `npx expo start -c`. List the manual checks that prove sync with the web portal (book on phone → visible on web; call next on web → visible on phone within about 10 s).
