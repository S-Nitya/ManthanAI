import type { Data, Layout } from "plotly.js";
export type Row = Record<string, string | number | null>;
export type Overview = {
  name: string;
  rows: number;
  columns: string[];
  numeric: string[];
  missing: number;
  duplicates: number;
  preview: Row[];
  stats: Row[];
  ai: boolean;
};
export type Result = {
  answer: string;
  table: Row[];
  figure?: { data: Data[]; layout: Partial<Layout> };
  engine: string;
};
export type Turn = { question: string; result: Result };
const base = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/$/, "");
async function request<T>(
  path: string,
  body?: FormData | object,
  token?: string,
  method = body ? "POST" : "GET",
): Promise<T> {
  const form = body instanceof FormData;
  const headers = new Headers();
  if (token) headers.set("Authorization", "Bearer " + token);
  if (body && !form) headers.set("Content-Type", "application/json");
  const response = await fetch(base + path, {
    method,
    headers,
    body: form ? body : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(90000),
  }).catch(() => {
    throw Error(
      "Cannot reach the analytics service. It may be starting up. Try again shortly.",
    );
  });
  const data = await response.json().catch(() => null);
  if (response.status === 401) {
    sessionStorage.removeItem("session");
    sessionStorage.removeItem("turns");
    location.assign("/dashboard?expired=1");
  }
  if (!response.ok || !data)
    throw Error(
      typeof data?.detail === "string"
        ? data.detail
        : "Check the file or question and try again.",
    );
  return data;
}
export const api = {
  upload(file: File) {
    const form = new FormData();
    form.append("file", file);
    return request<Overview & { token: string }>("/upload", form);
  },
  get: (t: string) => request<Overview>("/dataset", undefined, t),
  clear: (t: string) => request("/dataset", undefined, t, "DELETE"),
  ask: (t: string, question: string) =>
    request<Result>("/chat", { question }, t),
  chart: (t: string, plan: object) => request<Result>("/chart", plan, t),
};
