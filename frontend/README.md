# YaadCha frontend

The frontend uses Next.js App Router, React, TypeScript, and Tailwind CSS. It
includes the public landing page, session-authenticated login, registration,
email-verification and password-reset flows, and a user dashboard for documents
and reminder history. Successful email verification signs the new user in and
redirects them directly to the dashboard.

The dashboard sections are separate pages: `/dashboard` (overview),
`/dashboard/documents`, `/dashboard/reminders`, and `/dashboard/settings`.
Staff catalog and reminder-rule management will be part of a separate admin
dashboard later; it is not included in the user dashboard.

Dashboard records and account settings use the backend APIs rather than local
sample records. The UI connects document types, user documents, reminder logs,
the current-user endpoint, account updates/deletion, and the existing
authentication/password-reset flows. The landing page also loads its supported
document catalog from the API and displays loading, empty, and error states.
Sidebar navigation opens the selected page instead of scrolling to a section
inside the overview.

## Development

Use Node.js 20.9 or newer and npm:

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`. Run `npm run lint` for linting, `npm run typecheck`
for TypeScript checks, and `npm run build` to verify a production build.

The frontend proxies `/api/*` requests to `BACKEND_URL`, which defaults to
`http://localhost:8000`. For a different deployment, set `BACKEND_URL` in
`frontend/.env.local` and set `DJANGO_CSRF_TRUSTED_ORIGINS` for the frontend
origin in the backend environment. The dashboard uses a fixed desktop sidebar
and keeps scrolling inside the main content pane; mobile navigation opens as a
fixed drawer. Document creation and renewal use the backend's AD/BS date API.
SMS is clearly marked as demo-only because no text messages are sent yet.

See [`src/README.md`](./src/README.md) for the source organization.
