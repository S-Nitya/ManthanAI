# ManthanAI 2.0

**Your Data. Your Questions. Intelligent Insights.**

Upload a spreadsheet, ask a question, and check the answer against the table and interactive chart. Start with **Explore sample data** to try the 244 restaurant bills bundled with the app.

[Open the live demo](https://manthanai-quy2.onrender.com/) on Render. The public API uses the local Pandas planner. If the API is asleep, allow it to start and retry the sample.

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

Developed by Nitya Singh.
