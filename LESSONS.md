# LESSONS

Concise log of errors hit in this project and their working fixes. Never repeat the anti-pattern.

| # | Anti-pattern | Fix |
|---|--------------|-----|
| 1 | Using `&&` in Windows PowerShell (causes ParserError in PS 5.1) | Use `;` to chain commands or run statements individually |
| 2 | Awaiting Firebase RTDB connection without race/fallback causes dead UI buttons if RTDB returns 404 or hangs | Synchronously initialize store with local backend (BroadcastChannel+localStorage), probe Firebase with 2.5s timeout, and execute optimistic local dispatches |
| 3 | Double-quoted PowerShell here-strings (`@"..."@`) interpolate `$var` in code files | Use single-quoted PowerShell here-strings (`@'...'@`) so that `$identifiers` are treated literally without variable expansion |
| 4 | Issuing multiple parallel `edit_file` calls targeting the same file on Windows causes `ERROR_USER_MAPPED_FILE` lock | Always batch multiple edits to the same file into a single `edit_file` call using the `Edits` array (max one `edit_file` call per file path per turn) |
| 5 | Replacing JSX event handlers with inline callbacks leaves local helper functions unused under `noUnusedLocals: true` (`TS6133`) | Remove or reuse local handler helpers in the same edit when replacing their JSX consumers |

- replace_file_content: line ranges can be off by one after earlier edits in the same file; re-view the file or anchor TargetContent on unique multi-line text, and always pass Instruction/Description/AllowMultiple/toolAction/toolSummary.
