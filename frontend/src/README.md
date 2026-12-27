# Source layout

- `app/` contains App Router routes, layouts, and global styles.
- `components/` contains shared UI components.
- `features/` groups feature-specific code by domain:
  - `auth/`
  - `dashboard/`
  - `documents/`
  - `landing/`
  - `settings/`
- `lib/` contains shared utilities and API integration.
- `types/` contains shared TypeScript types.

The public landing page follows the design system. Authenticated product screens
live under `features/dashboard/`; the dashboard shell keeps the desktop sidebar
fixed while the main pane scrolls independently. Overview, documents, reminders,
and settings each have a dedicated route under `app/dashboard/`. Public
document-type cards and authenticated user dashboard data are loaded from the
existing backend APIs. Staff catalog management is deferred to a separate admin
dashboard.
