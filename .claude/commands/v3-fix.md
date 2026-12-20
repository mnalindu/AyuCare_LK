---
description: Fix one problem with a test first
argument-hint: "<what is wrong, screen or error text>"
---
Problem: $ARGUMENTS

1. Find the cause. Say it in one or two sentences with file and line.
2. Write a test that shows the problem and fails.
3. Make the smallest fix. If it needs a frozen file, stop and ask the owner with the file name and reason.
4. Run the gate. Commit `fix(<area>): <what>`. Report in at most 5 lines, including what the owner should look at on the phone.
