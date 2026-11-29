# GettinHitched

GettinHitched is a wedding planner with a Next.js web app, an Expo app for iOS and Android, and a shared TypeScript package. Read [AGENTS.md](AGENTS.md) before changing the project or delegating work.

## Run locally

1. Use Node 20.19.4 or later and pnpm 9. Run `pnpm install` from the repository root.
2. Copy `apps/web/.env.example` to `apps/web/.env`. Set `DATABASE_URL` to a local PostgreSQL database, set `AUTH_SECRET` to a random value, and set `AUTH_URL` and `NEXT_PUBLIC_APP_URL` to the local web address.
3. For a new local database, run `pnpm db:push` and `pnpm db:generate`. For an existing database, apply any pending SQL from `apps/web` in this order with `pnpm exec prisma db execute --schema prisma/schema.prisma --file prisma/sql/<filename>`. Apply [access codes](apps/web/prisma/sql/access-codes.sql), [family access](apps/web/prisma/sql/family-access.sql), and [expense families](apps/web/prisma/sql/expense-families.sql) once each, then regenerate Prisma Client. Apply the expense-family migration to the deployment database before publishing a build that uses it.
4. Run `pnpm --filter @gettinhitched/web dev`. For Expo, set `EXPO_PUBLIC_API_URL` in `apps/mobile/.env` to the address at which the phone or emulator can reach that server. Run `pnpm --filter @gettinhitched/mobile start`.

## Event and collaborator flows

- In **Settings → Access codes**, an owner or admin can issue one shared family code per wedding. An operator can also issue one for an existing wedding from `apps/web` with `node --env-file=.env --import tsx scripts/issue-family-code.ts "Partner one" "Partner two"`. The tool requires one exact match and leaves any active code in place. Share the code privately when it appears.
- To replace an existing wedding’s shared code, add `--replace-from-stdin` to that command and pass the new code through standard input. A custom code takes 8 to 32 letters or numbers and ignores case. Replacement keeps registered profiles and expires sessions signed in with the previous code. The command confirms the wedding without printing the new code.
- Family members start with their mobile number. Local numbers default to India. An international number can include its country code with `+`. A new number uses the code and supplies a name for the activity log. The server keeps one profile per normalized phone number in each wedding, and the stored name is reused on later sign-ins. A remembered session goes directly to Events. A signed-out or new device needs the family code again. Phone possession and names are self-reported in this rollout.
- Revoking the shared code ends sessions issued with it. A replacement code lets the same relatives sign back into their existing profiles. Personal codes remain available under **Other sign-in options** for individually named collaborators. Organizers can use their existing email or Google sign-in on web, or email on Expo.
- Public account creation is closed by default. Set `OPEN_REGISTRATION=true` on the server when opening enrollment, or for a disposable local integration run that creates fixture organizers. Existing organizers can still sign in during the family rollout.
- After sign-in, choose an event. **Add expense** opens the event’s form with two required fields, **Expense name** and **Amount**. Other fields are under **More details**. The **Guest list** supports searching, adding a guest by first name, confirmed removal, and recording invitation and RSVP status. The invitation and RSVP cards open a filtered list for that event.
- **Edit event** is available on the event plan and on its card in the Events list. Both platforms prefill the name, date and location. Open **More details** to change the event type, times or description.
- **Bulk add guests** on the guest list accepts one name per line, with blank lines ignored. The web sheet also has spreadsheet and CSV options. Each added guest has an activity entry when saved by an access-code collaborator.
- **Expenses** opens the wedding-wide expense list. It shows the amount paid by each named payer across events, plus payments with no payer recorded. Currency totals are separate, and pending items appear in the list without contributing to the amounts paid.
- **Filter by event** on All expenses accepts multiple events and updates the list, totals, and family summary. **Edit** on an expense opens its form. Under **Family payment and split**, choose the family that paid and whether the cost is split equally. Unsplit expenses belong to the paying family when one is selected. Older expenses stay unassigned until edited. The cost share includes pending amounts and stays separate from recorded payments. If a 50/50 split leaves an extra cent or paisa, it goes to the paying family, or to Partner 1 when the payer is unknown.
- **More → Activity log** on phone-sized web screens and Expo shows the latest 100 changes made through named access-code sessions. Each entry records the name at the time of the edit, action, record, submitted field names, and time. Legacy phone RSVP records marked `CONFIRMED` are displayed as attending.

## Shared code and verification

- Shared display rules and API contracts live in `packages/types/src/index.ts`. The event overview data is defined in `apps/web/src/lib/event-overview.ts`. Web and Expo expense and guest writes use the same server actions.
- Use `@/lib/db` for application writes. An access-code write and its activity entry commit together. The base Prisma client is for authentication and the audit implementation. Each ordinary application mutation is audited automatically. If adding an explicit multi-operation transaction for a user-facing edit, run its changes and an activity entry together on the same base-client transaction to keep rollback and attribution consistent.
- Run `pnpm --filter @gettinhitched/web exec tsc --noEmit --incremental false`, `pnpm --filter @gettinhitched/mobile exec tsc --noEmit`, and `pnpm --filter @gettinhitched/web build`. Run `pnpm --filter @gettinhitched/mobile exec expo export --platform ios --platform android` to check native bundling.
- To exercise the shared API flow, point a local web instance with `OPEN_REGISTRATION=true` at a disposable database and run `SMOKE_BASE_URL=http://127.0.0.1:3000 node apps/web/scripts/mobile-flow-smoke.mjs`. It creates fixture accounts, an event, and sample records in that database. On a phone-sized browser or Expo device, also check that you can open an event, save an expense, add and remove a guest, and see the edit in the activity log.

## Hosting and performance

- `apps/web/vercel.json` configures Vercel Functions to run in Singapore (`sin1`), alongside the current Neon database in AWS Singapore. If the database moves, update the function region with it. Check the live `x-vercel-id` response header on a dynamic endpoint such as `/api/mobile/auth/options` after deploying.
- Loading messages cover route navigation and native data refreshes. Auth and wedding lookups are shared during a single server render. Native only shares in-progress API reads and clears that tracking on sign-in changes and writes.
- The event overview counts guests, invitations, RSVPs, expenses, vendors, venues, and tasks in one database query. Run `apps/web/scripts/mobile-flow-smoke.mjs` against a disposable environment to verify counts and role checks after changing it.
