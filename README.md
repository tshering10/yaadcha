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

## Initial API endpoints

- `GET /api/document-types/` lists active document types; staff users can manage them.
- `GET`, `POST`, `PUT`, `PATCH`, and `DELETE /api/documents/` provide each authenticated user access to their own documents.
- `GET /api/reminder-logs/` shows the authenticated user's logs; staff can see all logs. Logs are read-only through the API.
- Reminder rules are currently admin-only at `/api/reminder-rules/`.
- `GET` and `PATCH /api/users/me/` read or update the authenticated user's profile.

API authentication uses Django sessions. User registration, login/logout endpoints, password reset, and renewal actions remain Phase 2 work.