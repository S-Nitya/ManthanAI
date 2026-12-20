import { useState } from "react";
import { api, type Overview, type Result } from "@/lib/api";
import { Output } from "./results";
import { Button } from "./ui/button";
export function Visualizations({
  data,
  token,
}: {
  data: Overview;
  token: string;
}) {
  const [type, setType] = useState("Bar"),
    [agg, setAgg] = useState(data.numeric.length ? "sum" : "count");
  const [x, setX] = useState(
      data.columns.find((c) =>
        /^(category|day|region|product|department)$/i.test(c),
      ) ||
        data.columns.find((c) => !data.numeric.includes(c)) ||
        data.columns[0],
    ),
    [y, setY] = useState(data.numeric[0]),
    [sx, setSx] = useState(data.numeric[1]);
  const [result, setResult] = useState<Result>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const heat = type === "Heatmap",
    scatter = type === "Scatter",
    hist = type === "Histogram",
    grouped = !heat && !scatter && !hist;
  async function draw() {
    setBusy(true);
    setError("");
    setResult(undefined);
    try {
      setResult(
        await api.chart(token, {
          operation: heat
            ? "correlation"
            : grouped
              ? "aggregate"
              : type.toLowerCase(),
          chart: grouped ? type.toLowerCase() : "bar",
          aggregation: grouped ? agg : "sum",
          metric: y,
          group: scatter ? sx : x,
          limit: 20,
        }),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function field(
    label: string,
    value: string,
    options: string[],
    change: (s: string) => void,
  ) {
    return (
      <label>
        {label}
        <select value={value} onChange={(e) => change(e.target.value)}>
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <div className="grid gap-5 min-w-0">
      <section className="panel">
        <div className="flex flex-wrap gap-2">
          {["Bar", "Line", "Pie", "Histogram", "Scatter", "Heatmap"].map(
            (t) => (
              <button
                className="chip"
                key={t}
                aria-pressed={type === t}
                onClick={() => {
                  setType(t);
                  setResult(undefined);
                  setError("");
                }}
              >
                {t}
              </button>
            ),
          )}
        </div>
        <div className="fields my-5">
          {grouped && field("Group by", x, data.columns, setX)}
          {scatter && field("X axis", sx, data.numeric, setSx)}
          {grouped &&
            field(
              "Calculation",
              agg,
              ["count", "sum", "mean", "median", "min", "max"],
              setAgg,
            )}
          {!heat &&
            (!grouped || agg !== "count") &&
            field(scatter ? "Y axis" : "Measure", y, data.numeric, setY)}
        </div>
        <p className="caption mb-4">
          {grouped
            ? "Shows up to 20 highest groups. Line charts sort these groups by label."
            : heat
              ? "Pearson correlation across all numeric columns."
              : scatter
                ? "Select two different numeric columns."
                : "Choose a numeric column."}
        </p>
        <Button variant="accent" onClick={draw} disabled={busy}>
          {busy ? "Calculating…" : "Create chart"}
        </Button>
        {error && <p role="alert">{error}</p>}
      </section>
      {result && <Output result={result} />}
    </div>
  );
}
