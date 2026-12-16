# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

DeskMind frontend: a React 19 + TypeScript + Vite SPA for a customer-support desk with AI features: ticket list, streamed ticket summary, RAG Q&A with citations, a tool-using agent, and refund approvals. It talks to a **separate backend project**. The README is still the Vite template boilerplate and has no project-specific information.

Code comments and all UI strings are in **French**. Keep new ones in French.

## Commands

```bash
npm run dev       # Vite dev server
npm run build     # tsc -b (type-check) && vite build
npm run lint      # eslint .
npm run preview   # serve the production build
npx tsc -b        # type-check only
```

There is no test framework or test script.

## Environment

Set in `.env.local` and typed in `src/vite-env.d.ts`:
- `VITE_API_URL`: base URL of the backend (a trailing slash is stripped).
- `VITE_DEV_TOKEN`: optional temporary bearer token, sent as `Authorization: Bearer …`. It stands in for real login until that exists.

## Architecture

### State split
- **Server data lives only in TanStack Query.** This includes the LLM streams.
- **UI state lives in plain `useState`** (current tab, selected ticket in `App.tsx`).
- There is no other store.

### HTTP layer (`src/lib/`)
- `api.ts`: `apiFetch` adds the auth header and throws `ApiError(status, body.error)` on non-2xx responses. `apiGet` and `apiPost` are thin JSON wrappers around it.
- `query-client.ts`: the defaults are a 30 s `staleTime`, no refetch on focus, and retries only for network errors and 5xx (never 4xx).
- `sse.ts`: `readSseEvents<T>(response)` is an async generator. It parses `data: <json>\n\n` frames from a POST response body, so it does **not** use `EventSource`.

### Streaming pattern (summary, ask, agent)
Each streaming feature follows the same recipe. Copy it when adding a new one:
1. `types.ts` defines a discriminated union `XStreamEvent` (always including `{ type: "error"; message }`) and an `XView` display state. The types are **hand-copied from the backend contract**, so keep them in sync manually.
2. `x-reducer.ts` is a **pure** `(view, event) => view` reducer with an `initialX` value.
3. `use-x-stream.ts`:
   - An async generator `POST`s via `apiFetch`, iterates `readSseEvents`, and **throws on `type: "error"`** so the query enters `isError`.
   - It is wired through `useQuery({ queryFn: experimental_streamedQuery({ streamFn, reducer, initialValue }) })`.
   - Options: `retry: false` and `staleTime: Infinity`. Summary and agent also use `enabled: false`, so an LLM call only runs on an explicit click.
   - The hook returns `start` (`refetch`) and `stop` (`queryClient.cancelQueries`). Cancelling aborts the fetch, and the backend then stops the LLM call.
- Ask is the exception: each question is its own query keyed `["ask", request.id]` with `gcTime: Infinity`, so the session history persists, and it starts immediately.

### Query keys
Keys are centralized in key factories:
- `ticketKeys` in `tickets/use-tickets.ts`. Summary and agent keys extend `ticketKeys.detail(id)`.
- `approvalKeys` in `approvals/use-approvals.ts`.

Invalidate by prefix. Examples:
- `approvalKeys.all` refreshes the approval queue, the per-ticket approvals panel, and the tab badge counter in `App.tsx` together.
- `AgentPanel` invalidates approvals when the agent's `proposeRefund` tool ran.
- `useDecideApproval` (a mutation) invalidates `onSettled`, which also covers a 409 when someone else decided first.

The pending approvals list polls every 30 s.

### Layout / mounting
- `App.tsx` keeps all three tab views **mounted** and toggles `hidden`. This is so switching tabs doesn't abort an in-flight stream or lose history. Preserve this.
- Per-ticket panels are keyed by ticket id, so no state leaks between tickets.

### Domain conventions
- Money arrives as integer **cents** (`amountHtCents`, `vatCents`, `amountTtcCents`). Convert only at display time via `formatCents` (fr-FR EUR).
- `Approval.canDecide` is computed server-side for the token's user. It is for display only, not authorization.
- Ask citations appear inline as `[docId#n]`. `splitCitations` turns only the IDs the backend returned in `citations` into numbered refs and drops the rest.

### Code layout and styling
- Code is organized by feature under `src/features/<feature>/`: components, hook, reducer, `types.ts`, and a `*.module.scss` file.
- Styling uses SCSS modules. Shared tokens live in `src/styles/_variables.scss`, imported with `@use "../../styles/variables" as *;`.

### TypeScript
- `tsconfig.app.json` is strict, with `noUncheckedIndexedAccess`, `verbatimModuleSyntax` (use `import type` for types), `erasableSyntaxOnly` (no enums or parameter properties), and `noUnusedLocals` / `noUnusedParameters`.
