# START HERE (oyata witharai, Claude Code ekata nemei)

## 1. Danna kalin
1. PC eke `C:\Users\MSI\Projects\AyuCare_LK_Mobile` folder eka open karanna. Meka thama hari folder eka (`AyuCare_LK` nemei).
2. Terminal eke `git status` balanna. Commit karapu nathi dewal thiyenawanam commit karanna.
3. Zip eka **me folder ekatama** extract karanna (`mobile`, `backend`, `frontend` thiyena thana). `CLAUDE.md`, `mobile/CLAUDE.md`, `.claude/settings.json` replace karannada ahuwoth **Yes**.

## 2. Claude Code eka patan ganna
1. Claude desktop app, **Code** tab, **Open folder**, `AyuCare_LK_Mobile`.
2. **Aluth session ekak** ganna. Project hooks allow karannada ahuwoth allow karanna. E hooks walin thama landing page eka wage approved files wenas wena eka nawathwanne.
3. Meka paste karanna:

```
Read docs/mobile/v3/MASTER_PROMPT.md and do exactly what it says. Start with step S00.
```

## 3. Itapasse
| Mokakda one | Type karanna |
|---|---|
| Ilanga step eka | `/v3` |
| Okkoma digatama | `/v3 all` |
| Koheda inne balanna | `/v3 status` |
| Waradak hadanna | `/v3-fix bill eke total eka penne na` |
| Aththatama hari da balanna | `/v3-verify` |

Step 2k 3kata passe aluth session ekak ganna. Nawathuna thana idan eyama continue karanawa.

## 4. Oya karanna one dewal (Claude Code ekata karanna ba)
- Hama F step ekakma phone eken balanna (`PHONE_TEST.md`).
- Nalindu ta kiyanna: B steps waladi eyage backend eka **local** merge wenawa, aluth tables add wenawa. Push karanne oya.
- `git push` karanna. Mobile code eka thawama GitHub eke na, PC eke witharai.
- Backend tests walata `SPRINT02_TEST_DATABASE_URL` set karanna (wenama test database ekak).
- Release ekata: Expo account, Firebase key (push), HTTPS server ekak.
- Sinhala, Tamil text native kenek lawa balawanna.
- Privacy notice eka hospital eken / supervisor gen ganna.

## 5. Denagena inna
- F steps iwara unama app eka **demo data** walin wada. Real hospital system ekath ekka wada karanne I steps iwara unama.
- Pharmacy, bill, lab danata web app eke na. Backend eka B steps walin hadenawa, e unath **staff screens** web team eka hadanna one. List eka B08 step eke `WEB_TEAM_HANDOVER.md` ekata enawa.
