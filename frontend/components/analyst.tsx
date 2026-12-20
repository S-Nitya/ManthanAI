import { useState } from "react";
import { ArrowUp, Sparkles } from "lucide-react";
import { api, type Turn, type Overview } from "@/lib/api";
import { Output } from "./results";
import { Button } from "./ui/button";
export function Analyst({ data, token }: { data: Overview; token: string }) {
  const [turns, setTurns] = useState<Turn[]>(() =>
    JSON.parse(sessionStorage.getItem("turns") || "[]"),
  );
  const [q, setQ] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const dim =
    data.columns.find((c) =>
      /^(category|day|region|product|department)$/i.test(c),
    ) || data.columns.find((c) => !data.numeric.includes(c));
  const metric =
    data.numeric.find((c) => /^sales$/i.test(c)) || data.numeric[0];
  const hints = [
    "Summarize this dataset",
    "Find missing values",
    ...(dim
      ? [metric ? "Total " + metric + " by " + dim : "Count rows by " + dim]
      : []),
    ...(data.numeric.length > 1 ? ["Show correlations"] : []),
  ];
  async function ask(question: string) {
    if (!question.trim() || busy) return;
    setError("");
    setBusy(true);
    setQ(question);
    try {
      const result = await api.ask(token, question);
      if (sessionStorage.getItem("session") !== token) return;
      const next = [{ question, result }, ...turns].slice(0, 10);
      setTurns(next);
      setQ("");
      try {
        sessionStorage.setItem("turns", JSON.stringify(next));
      } catch {
        sessionStorage.removeItem("turns");
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid gap-5 min-w-0">
      <section className="panel">
        <h3 className="flex items-center gap-2">
          <Sparkles className="accent" size={20} />
          {turns.length ? "Ask a follow-up" : "What would you like to know?"}
        </h3>
        <form
          className="flex gap-2 my-4"
          onSubmit={(e) => {
            e.preventDefault();
            ask(q);
          }}
        >
          <input
            className="flex-1 min-w-0"
            aria-label="Question"
            placeholder="Ask about your data…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            maxLength={500}
            disabled={busy}
          />
          <Button
            variant="accent"
            aria-label="Send question"
            disabled={!q.trim() || busy}
          >
            <ArrowUp size={20} />
          </Button>
        </form>
        <div className="flex gap-2 flex-wrap">
          {hints.map((h) => (
            <button
              key={h}
              className="chip"
              disabled={busy}
              onClick={() => ask(h)}
            >
              {h}
            </button>
          ))}
        </div>
        <p className="caption mt-4">
          {data.ai
            ? "OpenAI receives your question, column names, types and previous plan."
            : "Local mode • Ask for totals, rankings, trends, missing values or correlations."}
        </p>
        {busy && <p role="status">Calculating…</p>}
        {error && <p role="alert">{error}</p>}
      </section>
      {turns.map(({ question, result }, i) => (
        <section key={turns.length - i + question} className="min-w-0">
          <p className="bubble">{question}</p>
          <Output result={result} />
        </section>
      ))}
    </div>
  );
}
