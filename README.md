# ManthanAI 2.0

**Your Data. Your Questions. Intelligent Insights.**

Upload a spreadsheet, ask a question, and check the answer against the table and interactive chart. Start with **Explore sample data** to try the 244 restaurant bills bundled with the app.

[Deploy the API on Render](https://dashboard.render.com/blueprint/new?repo=https://github.com/S-Nitya/ManthanAI) · [Import the UI on Vercel](https://vercel.com/new) · [Original notebook](ManthanAI.ipynb)

These are setup links. Public application URLs are pending hosting sign-in.

![ManthanAI landing page with calculated restaurant data](docs/landing.webp)

| Dataset dashboard | Analyst result |
| --- | --- |
| ![Overview and preview](docs/dashboard.webp) | ![Restaurant totals grouped by day](docs/restaurant.webp) |

[See the mobile Excel walkthrough result](docs/mobile.webp)

## Walkthrough

1. Open **Dashboard**. Drop a CSV, XLSX or XLS file onto the upload area. Review the preview, missing values, duplicate rows, numeric ranges and medians.
2. Open **AI Analyst**. For the restaurant sample, ask “Show the top 3 days by bill” and then “Now show the bottom 2”. For retail data with Category and Sales columns, try “Show me the top 5 categories by sales.”
3. In **Visualizations**, choose a bar, line, pie, histogram, scatter plot or correlation heatmap. Use the Plotly camera to save a PNG or download the displayed table as JSON.

## Architecture

```mermaid
flowchart TD
  UI["Next.js · React · TypeScript"] -->|REST| API["FastAPI · Pydantic"]
  API -->|Upload| Frame["Temporary Pandas DataFrame"]
  API -->|Question| Planner["LangChain + OpenAI or local parser"]
  Planner -->|Validated plan| Ops["Allowlisted Pandas and NumPy operations"]
  Frame --> Ops
  Ops --> Result["Computed explanation, table and Plotly figure"]
  Result --> UI
```

The original [notebook](ManthanAI.ipynb) and [development notes](0_Overview.md) document the first version. The app keeps the notebook's schema inspection, aggregation, grouping, filtering and chart workflow. Its unrestricted Python agent stays out of the web service. Never run that notebook on untrusted input.

- **Frontend** uses Next.js App Router, Inter, Tailwind CSS, a shadcn-style Radix Button, Lucide and dynamically loaded Plotly.js. Routes are `/`, `/dashboard`, `/analyst` and `/visualizations`.
- **Backend** uses FastAPI on Uvicorn. The model chooses a typed operation with column names, filters, sorting and aggregation. Pandas calculates the answer. The model cannot run Python, import modules or call a shell. The question and previous plan determine follow-ups.
- **AI mode** sends the question, schema and previous plan (which can include filter values) to OpenAI. The app does not attach the file or sample rows to prompts. With no key, a rule-based parser handles supported patterns locally. If the provider fails, the service attempts that parser and labels the fallback. Complex phrasing may require rewording. Verify the chosen measure and grouping in the result.
- **Data policy** uses a random bearer token in tab session storage. The browser remembers the latest ten answers. The server holds the dataset and last successful plan in one worker's memory. Sessions expire after 30 idle minutes, with cleanup every minute. Restarts clear all datasets. Delete or replace the dataset to clear the conversation. Use non-sensitive files.
- **Limits** include 5 MiB per upload, first worksheet only, 50,000 rows, 60 columns, 4,096 characters per text cell, 20 MiB per parsed frame and 96 MiB across up to 24 sessions. CSV expects a comma delimiter and UTF-8 or Latin-1. Use unique headers. A workbook with unsupported formatting can be exported to CSV. Rankings omit null group keys. Counts refer to rows. A single order can span multiple rows. Monthly results cover up to 120 months. Scatter plots sample at most 1,500 points.

## Run locally

Use Python 3.12 and Node.js 22 or 24. From the repository root, in one terminal run

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements-dev.txt
cd backend
python -m uvicorn app.main:app --port 8000
```

On Windows PowerShell activate with `.venv\Scripts\Activate.ps1`. To enable AI, provide `OPENAI_API_KEY` in the **backend process environment only** before starting Uvicorn. Optional settings are listed in [backend/.env.example](backend/.env.example). The default model is `gpt-4o-mini`. Do not paste keys into the repository, frontend, logs or chat.

In a second terminal from the repository root run

```bash
cd frontend
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) and [FastAPI docs](http://localhost:8000/docs). The API URL defaults to http://localhost:8000. Use the same hostname as the configured frontend origin.

## HTTP interface

| Method and path | Purpose |
| --- | --- |
| GET /health | Service status and key configuration flag |
| POST /upload | Multipart field `file`. Returns overview and session token |
| GET /dataset | Overview, preview and per-column statistics |
| GET /statistics | Missing counts, types, unique values and numeric summaries |
| POST /chat | JSON question, e.g. `{"question":"Find missing values"}` |
| POST /chart | Typed plan, e.g. `{"operation":"aggregate","group":"Day","metric":"Bill","chart":"bar"}` |
| DELETE /dataset | Drop current session |

All routes except health and upload in this table require `Authorization: Bearer <token>`. A 401 means the dataset must be uploaded again.

## Verify changes

Run the following from the root with the Python environment active. For the browser test start both services as above without a key. Set `CHROMIUM` to a local Chromium executable if using a system browser.

```bash
(cd backend && python -m unittest -v)
(cd frontend && npm run check && npm run build)
python -m playwright install chromium
python tests/browser.py
```

The browser test checks all six chart types and uploads generated CSV and XLSX fixtures with known totals, checks the ranked table and bars, follows up with the bottom two groups, visits the chart builder and returns to the conversation. The fixture is used only for tests.

## Deploy from main

1. Import the existing repository on [Vercel](https://vercel.com/new). Select `main` as production branch, Next.js and root directory `frontend`. Note the assigned production origin.
2. In [Render Blueprints](https://dashboard.render.com/blueprints), connect this repository on `main`. [render.yaml](render.yaml) specifies the free web service, `backend` root, Python build, health path and single worker. Set `FRONTEND_ORIGIN` to the exact Vercel origin without a trailing slash and enter `OPENAI_API_KEY` as a secret. For a keyless deployment omit the key entry. Set a provider budget before enabling paid inference. The app caps chat at 30 requests per minute across this worker. Add per-client rate limiting before advertising a high-traffic public endpoint.
3. Set the Vercel production variable `NEXT_PUBLIC_API_URL` to the Render HTTPS origin without a trailing slash. Redeploy the frontend so Next.js includes it at build time. Never set an OpenAI key on Vercel.
4. Check the Render `/health` endpoint, then test all four routes. Run the CSV and Excel walkthrough, confirm the **OpenAI + Pandas** badge and verify a follow-up. The health flag indicates key presence only. A sleeping service may take time to start.

The sample CSV uses the Tips dataset bundled with Plotly Express, with renamed headers. The landing preview computes its statistics from [the same file](frontend/public/restaurant.csv).

Developed by Nitya Singh.
