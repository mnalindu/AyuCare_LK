# Phone test (for the owner)

Tick each line. If something is wrong, tell Claude Code: `/v3-fix <what you saw>`. When a line is good, tell Claude Code which check you confirm, and it records it with `step.mjs owner`.

## Before
- [ ] Phone and PC on the same Wi-Fi, `npx expo start` running, or the preview APK installed
- [ ] Small phone or large font tested once

## Not changed
- [ ] Opening animation, landing page, search, hospital picker look as before
- [ ] Sign-in looks as before, without the doctor switch
- [ ] Ayu button and chat look as before

## Patient path
- [ ] Choose hospital, sign in, open the hospital page, call and directions work
- [ ] Doctor page shows today's waiting time
- [ ] Book, get a reminder, cancel, book again
- [ ] Visit pass opens, and reception can read it
- [ ] Queue changes when staff call the next patient (about 10 seconds)
- [ ] After the visit: record, prescription and bill appear without doing anything
- [ ] Send the prescription to the pharmacy, see it become Ready, see the second bill
- [ ] Print a bill or save it as PDF
- [ ] Medicine reminder arrives with the app closed
- [ ] Lab report appears after release
- [ ] Add a family member, staff approve, switch profile, switch back

## Privacy
- [ ] App lock asks after one minute in the background
- [ ] The app switcher hides health pages
- [ ] Lock-screen notifications show no illness, medicine or amount
- [ ] After sign-out, nothing of the old user can be seen, also in airplane mode
- [ ] Switching hospital shows nothing from the first hospital

## Bad conditions
- [ ] Airplane mode: last data visible, buttons that change data are off
- [ ] Very slow internet: no double booking when tapping twice
- [ ] Sinhala and Tamil: checked by a native reader
