# TrackFlow backend

A **prototype FastAPI API** currently lives in `services/trackflow-api/app/`. It includes user authentication, profiles, suppliers, and CSV incident analysis/export. It is not yet the operational central API described by the architecture proposal.

The shared Python package used by the backend lives in `services/trackflow/` (incident analysis and local seed command). Its imports and project entry points are configured in the root `pyproject.toml`.

## Requirements

- Python **3.14**, specified by `.python-version` and required by `pyproject.toml`.
- [uv](https://docs.astral.sh/uv/) to create/manage the environment and install dependencies.

You do not need to create or activate a `venv` manually: `uv sync` creates the project environment in `.venv`, and `uv run` executes commands inside it.

## Local setup

From the repository root:

```bash
uv sync
cp .env.example .env
```

Edit `.env` and replace `TRACKFLOW_JWT_SECRET` with a private random secret. Generate one with:

```bash
uv run python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Paste the output directly into your local `.env`; do not share it or commit it. `.env.example` is a template containing example values only.

## Environment variables

For local development the API loads the root `.env` file. You may also define these variables in the process environment:

| Variable | Purpose | Default |
| --- | --- | --- |
| `TRACKFLOW_JWT_SECRET` | Sign/verify JWTs. Must be private; there is no fallback key. Needed to log in and access protected routes. | Required for authentication |
| `ACCESS_TOKEN_EXPIRES_MINUTES` | JWT lifetime in minutes; must be a positive integer. | `30` |
| `TRACKFLOW_USERS_DB_PATH` | TinyDB file for users and profiles. | `data/users.json` |
| `TRACKFLOW_SUPPLIERS_DB_PATH` | TinyDB file for suppliers. | `data/suppliers.json` |
| `TRACKFLOW_CORS_ORIGINS` | Comma-separated list of allowed browser origins. | `http://localhost:3000,http://127.0.0.1:3000` |

All backend processes that issue or validate tokens must use the same `TRACKFLOW_JWT_SECRET`. Never put a real secret in frontend code or a `NEXT_PUBLIC_*` variable.

## Run the backend

From the repository root, after configuring `.env`:

```bash
uv run uvicorn --app-dir services/trackflow-api app.main:app --env-file .env --reload --host 0.0.0.0 --port 8000
```

- API: <http://localhost:8000>
- Interactive OpenAPI docs: <http://localhost:8000/docs>
- Health check: <http://localhost:8000/>

`--reload` is for development only and should not be used in production.

Run backend tests with:

```bash
PYTHONPATH=services/trackflow-api uv run python -m unittest discover -s services/trackflow-api/tests/integration
```

Seed the local inventory database with the initial SKUs using `uv run seed`. The incident CSV helper remains in `scripts/analyze.py` and can be run from the repository root with `uv run python scripts/analyze.py <csv-file>`.

## API routes and compatibility

New routes should be published under `/api/v1`. Historical paths remain mounted so existing clients are not broken:

| Resource | Preferred versioned path | Compatible legacy path |
| --- | --- | --- |
| Suppliers | `/api/v1/suppliers` | `/suppliers` |
| Users and profiles | `/api/v1/users`, `/api/v1/profiles/me`, `/api/v1/auth/*` | `/users`, `/profiles/me`, `/auth/*` |
| Incident analysis and export | `/api/v1/incidents/analyze`, `/api/v1/incidents/results/export` | `/api/incidents/analyze`, `/api/incidents/results/export` |

Both paths for each resource use the same services, authorization, and response formats. Legacy paths have no removal date; do not remove them without an agreed migration and consumer-notification policy. The current backoffice still uses the legacy paths through its rewrites.

## Connect the backoffice

The backoffice is a separate app and must be run separately. Keep the API running in one terminal, then in another terminal run from `uis/backoffice`:

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. The Next.js server rewrites `/api/incidents/*` and `/api/suppliers/*` to `http://127.0.0.1:8000`. If the API runs elsewhere, set `TRACKFLOW_API_INTERNAL_URL` in the Next.js process environment. Protected API routes require authentication; wiring the backoffice user/session flow to that token is still pending.

## Backend structure and `docs/ARCHITECTURE_PROPOSAL.md`

The backend source now follows the proposal's application root and responsibility boundaries:

```text
services/trackflow-api/
├── app/
│   ├── main.py
│   ├── api/                 # shared dependencies and v1 routers
│   ├── domains/
│   │   ├── suppliers/       # domain models, application service, port, TinyDB adapter
│   │   ├── users/           # domain models, application service, port, TinyDB adapter
│   │   └── incidents/       # existing analysis application service
│   └── shared/security/     # authentication helpers
└── tests/integration/
```

The API still has one `create_app()` composition root and `/api/v1` routes, with historical aliases mounted for compatibility. Suppliers and users use the domain/application/ports/adapters layers; incident analysis is an existing application capability and is not represented as a logistics domain from the proposal. Inventory, shipments, returns, workers, and external integrations are not implemented. TinyDB remains prototype persistence, not a production database decision.

The directory name `trackflow-api` follows the proposal literally; because hyphens are not legal in Python import names, commands load the `app` package with Uvicorn's `--app-dir` option. Run commands from the repository root so existing relative data paths continue to work. The shared `services/trackflow/` utilities remain outside the API application, as they are not part of its import package.
