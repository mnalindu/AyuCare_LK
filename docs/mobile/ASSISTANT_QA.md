# Helper assistant — manual QA checklist

Run on a real phone (Expo Go) in demo mode. Tick each line in light **and** dark mode.

## Launcher
- [ ] Helper button visible bottom-right on the landing page, patient tabs and doctor tabs.
- [ ] It sits above the bottom tab bar and never covers a tab.
- [ ] Hidden while the opening animation plays, while the chat is open, and while the keyboard is open on other screens.
- [ ] Drag it up and down; release near the left edge and it snaps left, near the right edge and it snaps right. Position is kept after closing and reopening the app.
- [ ] Intro bubble "Hi, I'm Ayu! Need help? Tap me." shows once on first launch, hides after about 6 s or on tap, and does not come back.
- [ ] Helper floats gently and blinks; with the phone's reduce-motion setting on it stays still.

## Chat panel
- [ ] Opens with a spring from the helper button; closes back into it. Android back button closes it. Reduce motion: simple fade.
- [ ] Welcome message and starter chips match the audience (signed out / patient / doctor).
- [ ] Send button disabled when the box is empty; long text wraps up to 4 lines; 500 character limit.
- [ ] Keyboard does not cover the input box.
- [ ] Menu → Rename assistant: try "Nimal" (accepted; header and greeting change, reply "Nice to meet you! I'm Nimal now.") and "R2-D2!" (rejected with a friendly message).
- [ ] Menu → Clear chat asks first, then empties the chat.
- [ ] Menu → About the assistant explains it uses the app's own help content and your data on this phone, gives no medical advice, and works offline.
- [ ] Long-press a message to see its time.
- [ ] Screen reader (TalkBack / VoiceOver) reads new assistant replies.

## Ten sample questions
| Ask | Expect |
| --- | --- |
| How do I book an appointment? | Booking steps (sign-in steps when signed out) + Open booking / Sign in |
| How do I cancel my appointment? | Cancel steps (signed out: sign in first) |
| What is my queue number? (patient) | Same number, status and wait as the Live queue screen + Open Live queue |
| How do I switch hospital? | Switch steps, says it signs you out of the old branch |
| How do I turn on dark mode? | Header sun/moon button or Profile → Appearance |
| How do I call the next patient? (doctor) | Queue tab → Call next patient steps |
| hw do i resheduel (typo, patient) | Reschedule answer |
| queue eka balanna kohomada (Singlish, patient) | Queue answer |
| What medicine should I take for fever? | "I can't give medical advice…" + booking action |
| I have chest pain | Emergency message only, with a Call 1990 button that opens the dialer |

- [ ] Action buttons under answers close the chat and open the right screen.
- [ ] An unrelated question (e.g. "what's the cricket score") gets "I'm not sure about that…" with topic chips.

## Data and privacy
- [ ] Chat history is separate per hospital branch and per user; signing out shows the guest chat; switching branch shows that branch's chat.
- [ ] Airplane mode: help answers still work; live answers show the last saved info or say you are offline.
- [ ] Doctor "next patient" answer shows first name and initial only.
