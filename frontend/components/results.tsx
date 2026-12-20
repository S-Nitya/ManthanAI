import { useEffect, useRef, useState } from "react";
import { Download, Sparkles } from "lucide-react";
import type { Result, Row } from "@/lib/api";

export function Table({ rows }: { rows: Row[] }) {
  if (!rows.length) return null;
  const columns = Object.keys(rows[0]);
  return (
    <div className="tablebox">
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {columns.map((c) => (
                <td key={c}>
                  {typeof r[c] === "number"
                    ? r[c].toLocaleString("en-US", { maximumFractionDigits: 5 })
                    : (r[c] ?? "—")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Chart({ figure }: { figure: NonNullable<Result["figure"]> }) {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const node = ref.current!;
    let disposed = false,
      cleanup = () => {};
    import("plotly.js-dist-min")
      .then(async (P) => {
        if (disposed) return;
        const axis = {
          automargin: true,
          gridcolor: "#f4eadc",
          zerolinecolor: "#f1e3cb",
        };
        const small = node.clientWidth < 500;
        await P.newPlot(
          node,
          structuredClone(figure.data),
          {
            ...figure.layout,
            autosize: true,
            height: small ? 360 : 410,
            margin: { l: 50, t: 84, b: 55, r: 25 },
            title: {
              ...(figure.layout.title as object),
              font: { size: small ? 13 : 17 },
              x: 0.04,
              y: 0.89,
            },
            font: { family: "Inter Variable, sans-serif", color: "#57534e" },
            xaxis: { ...axis, ...figure.layout.xaxis },
            yaxis: { ...axis, ...figure.layout.yaxis },
            legend: { orientation: "h" },
            hoverlabel: { bgcolor: "#fff8eb" },
          },
          {
            displaylogo: false,
            responsive: true,
            displayModeBar: true,
            modeBarButtonsToRemove: [
              "lasso2d",
              "select2d",
              "zoomIn2d",
              "zoomOut2d",
              "autoScale2d",
            ],
            toImageButtonOptions: {
              format: "png",
              filename: "manthan-chart",
              scale: 2,
            },
          },
        );
        if (disposed) {
          P.purge(node);
          return;
        }
        const observer = new ResizeObserver(() => {
          if (node.clientWidth) P.Plots.resize(node);
        });
        observer.observe(node);
        cleanup = () => {
          observer.disconnect();
          P.purge(node);
        };
      })
      .catch(() => {
        if (!disposed) setError(true);
      });
    return () => {
      disposed = true;
      cleanup();
    };
  }, [figure]);
  return error ? (
    <p>Chart unavailable. The calculated values are below.</p>
  ) : (
    <div className="w-full min-w-0 min-h-80 overflow-hidden" ref={ref} />
  );
}
export function Output({ result: r }: { result: Result }) {
  return (
    <article className="panel min-w-0">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Sparkles size={18} className="accent" />
        ManthanAI <span className="pill">{r.engine}</span>
      </div>
      <p className="my-4 text-stone-800">{r.answer}</p>
      {r.figure && <Chart figure={r.figure} />}
      <Table rows={r.table} />
      <a
        className="mt-4 inline-flex gap-2 items-center text-sm font-medium"
        download="analysis.json"
        href={
          "data:application/json;charset=utf-8," +
          encodeURIComponent(JSON.stringify(r.table))
        }
      >
        <Download size={16} />
        Download table
      </a>
    </article>
  );
}
