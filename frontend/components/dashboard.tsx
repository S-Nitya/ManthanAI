import { Table } from "./results";
import type { Overview } from "@/lib/api";
import { ArrowUpRight, ChartColumn, Table2, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Button } from "./ui/button";
export function Dashboard({ data: d }: { data: Overview }) {
  const missing = d.stats.filter((s) => Number(s.Missing) > 0);
  return (
    <div className="grid gap-5 min-w-0">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          ["Rows", d.rows],
          ["Columns", d.columns.length],
          ["Numeric", d.numeric.length],
          ["Categorical / other", d.columns.length - d.numeric.length],
        ].map(([k, v]) => (
          <div className="panel metric" key={k}>
            <p className="caption">{k}</p>
            <strong>{v.toLocaleString("en-US")}</strong>
          </div>
        ))}
      </div>
      <section className="panel flex flex-wrap justify-between items-center gap-4">
        <div>
          <h3>
            <ShieldCheck /> Data quality
          </h3>
          <p>
            {d.missing.toLocaleString()} missing{" "}
            {d.missing === 1 ? "value" : "values"} across {missing.length}{" "}
            {missing.length === 1 ? "column" : "columns"} · {d.duplicates}{" "}
            duplicate {d.duplicates === 1 ? "row" : "rows"}
          </p>
          {missing.length > 0 && (
            <p className="caption">
              {missing
                .slice(0, 4)
                .map((s) => s.Column + " (" + s.Missing + ")")
                .join(", ")}
            </p>
          )}
        </div>
        <Button variant="accent" asChild>
          <Link href="/analyst">
            Ask AI Analyst <ArrowUpRight size={16} />
          </Link>
        </Button>
      </section>
      <section className="panel min-w-0">
        <h3>
          <Table2 /> Dataset preview
        </h3>
        <p className="caption mb-4">First {d.preview.length} rows</p>
        <Table rows={d.preview} />
      </section>
      <section className="panel min-w-0">
        <h3 className="mb-4">
          <ChartColumn /> Summary statistics
        </h3>
        <Table rows={d.stats} />
      </section>
    </div>
  );
}
