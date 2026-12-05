# ProjectPulse AI demo data

This script creates a separate demo account and project-owned sample records. It never uses the currently logged-in user's account, deletes records, or updates matching rows.

## Database safety

- The script refuses to run unless `PROJECTPULSE_ALLOW_DEMO_SEED=1` is set for that command.
- It also refuses production-like `APP_ENV`, `ENVIRONMENT`, or `ENV` values.
- It accepts only local SQLite or PostgreSQL with a `localhost`, `127.0.0.1`, or `::1` host. Remote database hosts are rejected.
- Before starting a transaction, it checks that the existing tables and `projects.owner_id` column are present. It does not run migrations. If the ownership migration has not been applied, the script stops without writing rows.
- Confirm that the backend's existing `DATABASE_URL` points to your local development database before running it. Never set the opt-in flag for a production deployment.

## Run manually

From the `backend` directory, with the project's virtual environment and local `.env` already configured:

```sh
PROJECTPULSE_ALLOW_DEMO_SEED=1 .venv/bin/python -m scripts.seed_demo_data
```

The script is not run automatically by the application, migrations, or tests. On first creation it prompts for a local-only password twice; the password must be 8–128 characters. Only the password hash is stored. The password is not printed or saved in the repository. On later runs, the existing password is retained and is not prompted for again.

## Demo login credentials

- Email: `projectpulse.showcase@projectpulse.demo`
- Password: the local-only password entered interactively when that account is first created.

The reserved account name is `ProjectPulse AI Demo Account`. If the reserved email already belongs to a differently named account, the script refuses to proceed. It does not reset or replace an existing password.
The seeder only checks this showcase email; it does not rename, delete, or modify `demo@projectpulse.demo` or any other account.

## Idempotency and verification

Projects are matched by the demo user's owner ID and project name. Tasks, team members, risks, and expenses are matched by project and their stable demo identity (title/name/description). Existing matches are counted and left unchanged; missing records are created. All additions run in one transaction and are rolled back if an error occurs.

After seeding, sign in with the demo credentials and check Projects, Tasks, Team Members, Expenses, Risk Management, EVM, and Analytics. The script prints created/existing counts for each record type.

Task statuses use the API's supported values (`pending`, `in_progress`, `completed`, and `blocked`); project statuses use the existing project schema. Risk status and impact and expense category are free-form in the existing model, so the script uses readable values already displayed by the frontend. Probability values are illustrative fractions between 0 and 1; the model does not define a probability scale.
