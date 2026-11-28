# Working on GettinHitched

Read this file and the current code before making changes. See README.md for setup and verification. CLAUDE.md contains project history and domain notes. Keep current code and checked-in documentation authoritative when historical notes differ.

- Make every change usable by the next person or agent. Check in shared contracts, migrations or schema changes, and any steps needed to run and verify your work. Avoid dependencies on personal directories, untracked files, or agent-specific knowledge stores.
- Apply these same instructions to every agent you delegate to. If you add instructions in a subdirectory, preserve this handoff requirement.
- Keep the Next.js web and Expo native journeys in sync. Reuse the API and the contracts in `packages/types` across platforms. Verify sign-in, event selection, and the normal entry points affected by your change.
- Design for older phone users first. Use plain labels, readable contrast, at least 48 px or dp for primary touch targets, and a visible path back. Keep primary actions prominent and preselect the current event. Put optional fields behind an explicit control.
- Scope reads and writes to the authenticated wedding and event. Keep personal codes tied to named collaborators and shared family codes tied to one wedding. Maintain one family profile per normalized phone number in each wedding. Returning sign-ins require a trusted session or a valid code. Use the shared authenticated Prisma client for application writes so code sign-ins are attributed in the activity log. Follow the audit transaction guidance in README.md when adding multi-write transactions.
