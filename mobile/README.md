# AyuCare Mobile (patients + doctors)

Expo SDK 58 + Expo Router + TypeScript. Rules: `CLAUDE.md`. Full guide: `../docs/mobile/README_A_TO_Z_MOBILE.md`.

```
npm install
npx expo start        # scan the QR code with Expo Go
npm run typecheck && npm run lint && npm test
```

Demo mode (default, no `.env`): tap **Continue as demo patient** or **Continue as demo doctor**.
Real backend: copy `.env.example` to `.env`, set `EXPO_PUBLIC_API_URL=http://<PC-IP>:3001/api/v1` and `EXPO_PUBLIC_USE_MOCK=false`, then `npx expo start -c`.

Routes live in `src/app/` (SDK 58 default). `/_gallery` shows every UI kit component in a dev build.
