import Link from "next/link";
import { readFileSync } from "node:fs";
import {
  ArrowRight,
  ArrowUpRight,
  ChartNoAxesCombined,
  FileSpreadsheet,
  MessagesSquare,
  Sparkles,
  Layers3,
  UploadCloud,
  ChartPie,
} from "lucide-react";
import { Brand, repo } from "@/components/brand";
import { Button } from "@/components/ui/button";

function Preview() {
  const rows = readFileSync("public/restaurant.csv", "utf8")
    .trim()
    .split("\n")
    .slice(1)
    .map((r) => r.trim().split(","));
  const total = rows.reduce((s, r) => s + Number(r[0]), 0);
  const dinner = Math.round(
    (rows.filter((r) => r[5] === "Dinner").length / rows.length) * 100,
  );
  const bars = [1, 2, 3, 4, 5, 6].map((n) =>
    rows.filter((r) => +r[6] === n).reduce((s, r) => s + Number(r[0]), 0),
  );
  const high = Math.max(...bars);
  return (
    <div className="preview">
      <div className="flex justify-between items-center pb-5 border-b border-stone-100">
        <span className="flex items-center gap-2 font-semibold">
          <FileSpreadsheet size={18} color="#ea580c" />
          restaurant.csv
        </span>
        <span className="pill">Sample dataset</span>
      </div>
      <div className="grid sm:grid-cols-[1.5fr_1fr] gap-7 pt-6">
        <div>
          <p className="caption">Total billed by party size</p>
          <strong className="text-3xl tracking-tight">
            $
            {total.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </strong>
          <div className="bars">
            {bars.map((v, i) => (
              <div key={i} title={"$" + v.toFixed(2)}>
                <i
                  style={{
                    height: Math.max(2, (v / high) * 100) + "%",
                    background: v === high ? "#ea580c" : "#f9ba46",
                  }}
                />
                <span>{i + 1}</span>
              </div>
            ))}
          </div>
          <p className="caption text-center mt-7">Guests per table</p>
        </div>
        <div className="hidden sm:block border-l border-stone-100 pl-7">
          <p className="caption">Service breakdown</p>
          <div
            className="donut"
            style={{
              background: "conic-gradient(#f59e0b " + dinner + "%, #fde7be 0)",
            }}
          >
            <div>
              <b className="text-2xl">{rows.length}</b>
              <small>Tables</small>
            </div>
          </div>
          <div className="flex justify-center gap-4 text-xs">
            <span>● Dinner {dinner}%</span>
            <span>Lunch {100 - dinner}%</span>
          </div>
        </div>
      </div>
      <div className="insight">
        <Sparkles className="shrink-0 text-orange-600" size={19} />
        <span>
          Parties of {bars.indexOf(high) + 1} account for{" "}
          <b>{((high / total) * 100).toFixed(1)}%</b> of the total billed.
        </span>
      </div>
    </div>
  );
}
export default function Home() {
  return (
    <main className="landing">
      <header className="wrap flex justify-between items-center py-6">
        <Brand />
        <nav className="hidden md:flex gap-9 text-sm font-medium">
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <a href={repo}>
            GitHub <ArrowUpRight size={15} className="inline" />
          </a>
        </nav>
        <Button asChild>
          <Link href="/dashboard">
            Get Started <ArrowUpRight size={16} />
          </Link>
        </Button>
      </header>
      <section className="wrap hero">
        <div>
          <div className="eyebrow">
            <Sparkles size={15} /> AI DATA ANALYST
          </div>
          <h1>
            Turn your data into <em>meaningful insights.</em>
          </h1>
          <p>
            Upload a spreadsheet, ask a question in plain English, and explore
            the numbers behind each answer.
          </p>
          <div className="flex gap-3 flex-wrap">
            <Button variant="accent" asChild>
              <Link href="/dashboard">
                Get Started <ArrowRight size={18} />
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/dashboard?sample=1">Explore sample data</Link>
            </Button>
          </div>
        </div>
        <Preview />
      </section>
      <section id="features" className="wrap py-20">
        <h2>From rows to answers</h2>
        <div className="grid md:grid-cols-3 gap-5 mt-8">
          {[
            [
              Layers3,
              "Understand the dataset",
              "Check missing values, duplicate rows and numeric distributions before you start.",
            ],
            [
              MessagesSquare,
              "Ask a follow-up",
              "Compare groups, change the measure or narrow a ranking in the same conversation.",
            ],
            [
              ChartNoAxesCombined,
              "Explore the details",
              "Hover over values in six interactive chart types. Save a PNG or download the results.",
            ],
          ].map(([Icon, title, desc]) => (
            <article className="panel" key={String(title)}>
              <Icon className="accent" />
              <h3 className="mt-5">{String(title)}</h3>
              <p>{String(desc)}</p>
            </article>
          ))}
        </div>
      </section>
      <section id="how" className="bg-[#fde7be] py-16">
        <div className="wrap">
          <h2>How it works</h2>
          <div className="grid md:grid-cols-3 gap-6 mt-8">
            {[UploadCloud, Sparkles, ChartPie].map((Icon, i) => (
              <div key={i} className="flex items-center gap-3">
                <Icon />
                <b>
                  {i + 1}.{" "}
                  {
                    [
                      "Upload a CSV or Excel file",
                      "Ask about your data",
                      "Review the table and chart",
                    ][i]
                  }
                </b>
              </div>
            ))}
          </div>
        </div>
      </section>
      <footer className="wrap flex flex-wrap gap-5 items-center justify-between py-9">
        <Brand />
        <small>Your Data. Your Questions. Intelligent Insights.</small>
        <a href={repo}>
          GitHub <ArrowUpRight size={15} className="inline" />
        </a>
      </footer>
    </main>
  );
}
