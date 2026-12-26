# YaadCha (याद छ?)

A web app that reminds people in Nepal to renew their documents on time through email and SMS.

## Backend setup

The backend uses Django, Django REST Framework, and PostgreSQL. A custom email-based user model is in place before the first database migration.

### Run with Docker Compose

1. Copy `.env.example` to `.env` and set a secret key and database password for your environment.
2. From the repository root, start the services:

   ```powershell
   docker compose up --build
   ```

   The backend applies database migrations at startup and serves the admin at `http://localhost:8000/admin/`.
3. In a second terminal, create an admin account:

   ```powershell
   docker compose exec backend python manage.py createsuperuser
   ```

### Run locally

From the repository root, activate the backend virtual environment and install dependencies:

```powershell
.\backend\venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
python backend\manage.py migrate
python backend\manage.py createsuperuser
python backend\manage.py runserver
```

Local development uses SQLite by default. Docker Compose connects Django to PostgreSQL.

## Frontend setup

The frontend uses Next.js App Router, React, TypeScript, and Tailwind CSS. Use
Node.js 20.9 or newer. From the repository root:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. Run `npm run lint`, `npm run typecheck`, and
`npm run build` from `frontend/` to validate changes. The public landing page is
in place, as are login and registration with email verification and the
session-authenticated user dashboard. See the
[frontend README](./frontend/README.md) for the source structure.

## Initial API endpoints

- `GET /api/auth/csrf/` returns the CSRF token needed for session-authenticated browser requests.
- `POST /api/auth/register/` creates an account and emails a six-digit email-verification code. The optional phone field accepts Nepal mobile numbers and stores them in `+977` format.
- `POST /api/auth/verify-email/` accepts `email` and `code`; codes expire after 10 minutes and allow five attempts. Successful verification starts an authenticated session, so the frontend can send the user directly to the dashboard. `POST /api/auth/resend-verification/` sends a new code without disclosing account existence.
- `POST /api/auth/login/` and `POST /api/auth/logout/` create and end a Django session. Login requires a verified email.
- `POST /api/auth/password-reset/` requests a reset link; `POST /api/auth/password-reset-confirm/` accepts `uid`, `token`, and `new_password`.
- `DELETE /api/users/me/` deletes the authenticated account and its documents.
- `GET /api/document-types/` lists active document types; staff users can manage them.
- `GET`, `POST`, `PUT`, `PATCH`, and `DELETE /api/documents/` provide each authenticated user access to their own documents. `POST /api/documents/{id}/mark_renewed/` updates the expiry date and renewal timestamp.
- Reminder preferences are the user's `consent` profile field and each document's `channel`; SMS channels require consent.
- `GET /api/reminder-logs/` shows the authenticated user's logs; staff can see all logs. Logs are read-only through the API.
- Reminder rules are currently admin-only at `/api/reminder-rules/`.
- `GET` and `PATCH /api/users/me/` read or update the authenticated user's profile.
- Document create/update and the renewal action accept `expiry_date` in AD (`YYYY-MM-DD`) or `expiry_date_bs` in BS (`YYYY-MM-DD`); the database stores AD dates and responses include `expiry_date_bs_display`.

API authentication uses Django sessions and CSRF protection. Emails print to the backend console by default; configure SMTP values in `.env` to send them. Password-reset links target `FRONTEND_URL/reset-password`, where a frontend can collect the new password and submit the confirmation request.

Authenticated list endpoints use page-number pagination (`page` and optional `page_size`, capped at 100); responses include `count`, `next`, `previous`, and `results`. Documents can be filtered with `document_type` (ID), `channel` (`email`, `sms`, or `both`), and `expiry_status` (`upcoming`, `today`, or `overdue`). Reminder logs support `document` (ID), `channel`, `status`, and `expiry_status`.

Public authentication endpoints have IP-based rate limits: login and email verification allow 5 requests/minute; registration allows 5/hour; verification resend and password-reset requests allow 3/hour; password-reset confirmation allows 5/hour. Configure `REST_FRAMEWORK_NUM_PROXIES` to the number of trusted reverse proxies in front of Django so client IPs are identified correctly; it defaults to `0`.

Set `OPERATIONS_ALERT_EMAIL` to receive an email when reminder deliveries fail or the command stops unexpectedly. Configure SMTP for real delivery; otherwise Django's console backend prints the alert locally. Reminder delivery failures and unexpected command errors produce a non-zero command exit so the host scheduler can also detect them. If the recipient is unset, the command logs and reports that fact rather than implying an alert was sent.

### Run tests

From the repository root:

```powershell
cd backend
.\venv\Scripts\python.exe manage.py test accounts reminders.tests
```

## Reminder engine

Run the daily reminder command manually from the repository root:

```powershell
docker compose exec backend python manage.py send_due_reminders
```

It evaluates due dates in `Asia/Kathmandu`, emails verified active users, and records SMS reminders as `simulated` without sending a text. If multiple rules are due, it sends only the most recently due rule and marks older missed rules as skipped. Email delivery is attempted at most three times; retrying stops at that limit or after the document's expiry date changes. The database uniqueness constraint prevents duplicate logs and repeat sends after success.

Rules may use positive `days_before` values for pre-expiry reminders, zero for expiry day, or negative values for overdue reminders. The reminder admin lists job runs newest first with run time and failure count.

Schedule this command once daily with the host's scheduler (for example, Windows Task Scheduler or cron). Scheduling is not started by the web container itself. Email uses the configured Django backend: console output by default, or SMTP when configured in `.env`.

The frontend dashboard includes BS/AD expiry-date entry, renewal updates, and
an explicit SMS demo-mode label. SMS delivery itself remains simulated.