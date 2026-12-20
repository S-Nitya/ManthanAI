"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  ChartPie,
  MessagesSquare,
  UploadCloud,
  FileSpreadsheet,
  Trash2,
  ArrowUpRight,
  LoaderCircle,
} from "lucide-react";
import { api, type Overview } from "@/lib/api";
import { Brand, repo } from "./brand";
import { Dashboard } from "./dashboard";
import { Analyst } from "./analyst";
import { Visualizations } from "./visualizations";
import { Button } from "./ui/button";
const pages = {
  dashboard: { title: "Dashboard", Icon: LayoutDashboard },
  analyst: { title: "AI Analyst", Icon: MessagesSquare },
  visualizations: { title: "Visualizations", Icon: ChartPie },
};
export default function Workspace({ page }: { page: keyof typeof pages }) {
  const [data, setData] = useState<Overview>(),
    [token, setToken] = useState(""),
    [busy, setBusy] = useState(true),
    [error, setError] = useState(""),
    [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null),
    started = useRef(false);
  function reset() {
    setData(undefined);
    setToken("");
    sessionStorage.removeItem("session");
    sessionStorage.removeItem("turns");
  }
  async function clear() {
    setBusy(true);
    try {
      await api.clear(token);
      reset();
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function upload(file?: File) {
    setBusy(true);
    setError("");
    try {
      if (!file) {
        const r = await fetch("/restaurant.csv");
        if (!r.ok) throw Error("Sample not available");
        file = new File([await r.blob()], "restaurant.csv");
      }
      if (
        !/\.(csv|xlsx?)$/i.test(file.name) ||
        file.size > 5242880 ||
        !file.size
      )
        throw Error("Choose a nonempty CSV, XLSX or XLS up to 5 MiB.");
      const old = sessionStorage.getItem("session");
      const d = await api.upload(file);
      if (old) await api.clear(old).catch(() => {});
      reset();
      sessionStorage.setItem("session", d.token);
      setToken(d.token);
      setData(d);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const query = new URLSearchParams(location.search);
    if (query.has("sample") || query.has("expired"))
      history.replaceState(null, "", location.pathname);
    if (query.has("sample")) {
      void upload();
      return;
    }
    if (query.has("expired"))
      setError("Your session expired. Please upload the dataset again.");
    const key = sessionStorage.getItem("session");
    if (!key) {
      setBusy(false);
      return;
    }
    setToken(key);
    api
      .get(key)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setBusy(false));
  }, []);
  return (
    <div className="workspace">
      <aside>
        <Brand />
        <nav>
          {Object.entries(pages).map(([id, { title, Icon }]) => (
            <Link
              key={id}
              href={"/" + id}
              aria-current={page === id ? "page" : undefined}
            >
              <Icon size={19} />
              {title}
            </Link>
          ))}
        </nav>
        <a href={repo} className="source">
          View on GitHub <ArrowUpRight size={15} />
        </a>
      </aside>
      <main>
        <header className="flex justify-between items-center flex-wrap gap-3 mb-7">
          <div className="min-w-0">
            <h2>{pages[page].title}</h2>
            {data && (
              <p className="flex gap-2 items-center text-sm mt-1">
                <FileSpreadsheet size={16} />
                {data.name}
              </p>
            )}
          </div>
          {data && (
            <div className="flex gap-2">
              <Button
                disabled={busy}
                variant="outline"
                onClick={() => input.current?.click()}
              >
                <UploadCloud size={17} />
                Replace file
              </Button>
              <Button
                disabled={busy}
                className="px-3"
                aria-label="Delete dataset"
                title="Delete dataset"
                variant="outline"
                onClick={clear}
              >
                <Trash2 size={17} />
              </Button>
            </div>
          )}
        </header>
        <input
          type="file"
          hidden
          ref={input}
          accept=".csv,.xlsx,.xls"
          onChange={(e) => {
            const f = e.currentTarget.files?.[0];
            if (f) void upload(f);
            e.currentTarget.value = "";
          }}
        />
        {error && <p role="alert">{error}</p>}
        {busy ? (
          <div className="panel flex gap-3" role="status">
            <LoaderCircle className="animate-spin" />
            Opening workspace…
          </div>
        ) : !data ? (
          <section className="panel text-center">
            <div
              className={"drop " + (drag ? "drag" : "")}
              onDragOver={(e) => {
                e.preventDefault();
                setDrag(true);
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDrag(false);
                if (e.dataTransfer.files[0])
                  void upload(e.dataTransfer.files[0]);
              }}
            >
              <UploadCloud size={42} className="accent mx-auto mb-4" />
              <h3 className="justify-center">Drop a spreadsheet here</h3>
              <p>CSV, XLSX or XLS · 5 MiB max · First sheet only</p>
              <Button
                className="my-5"
                variant="accent"
                onClick={() => input.current?.click()}
              >
                Choose file
              </Button>
              <br />
              <button className="underline text-sm" onClick={() => upload()}>
                Try the restaurant sample
              </button>
            </div>
            <p className="caption mt-5">
              Up to 50,000 rows and 60 columns. Sessions expire after 30 minutes
              of inactivity. Use non-sensitive data.
            </p>
          </section>
        ) : page === "dashboard" ? (
          <Dashboard data={data} />
        ) : page === "analyst" ? (
          <Analyst data={data} token={token} />
        ) : (
          <Visualizations data={data} token={token} />
        )}
      </main>
    </div>
  );
}
