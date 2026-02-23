"use client";

import { useState } from "react";

type ShortenResponse = {
  code: string;
  longUrl: string;
  clicks: number;
  createdAt: string;
  expiresAt: string | null;
  shortUrl: string;
  error?: string;
};

export default function Home() {
  const [longUrl, setLongUrl] = useState("");
  const [expiryMinutes, setExpiryMinutes] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ShortenResponse | null>(null);
  const [copied, setCopied] = useState(false);

  async function shorten() {
    setLoading(true);
    setResult(null);
    setCopied(false);

    try {
      const expiresInMinutes =
        expiryMinutes.trim() === "" ? undefined : Number(expiryMinutes.trim());

      const res = await fetch("/api/shorten", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ longUrl, expiresInMinutes }),
      });

      const data = (await res.json()) as ShortenResponse;

      if (!res.ok) {
        setResult({
          code: "",
          longUrl: "",
          clicks: 0,
          createdAt: "",
          expiresAt: null,
          shortUrl: "",
          error: data.error ?? "Request failed",
        });
        return;
      }

      setResult(data);
    } catch {
      setResult({
        code: "",
        longUrl: "",
        clicks: 0,
        createdAt: "",
        expiresAt: null,
        shortUrl: "",
        error: "Network error",
      });
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    if (!result?.shortUrl) return;
    await navigator.clipboard.writeText(result.shortUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-xl rounded-2xl border p-6 space-y-4">
        <h1 className="text-2xl font-semibold">URL Shortener</h1>

        <div className="space-y-2">
          <label className="text-sm font-medium">Long URL</label>
          <input
            className="w-full rounded-lg border px-3 py-2"
            placeholder="https://example.com/very/long/link"
            value={longUrl}
            onChange={(e) => setLongUrl(e.target.value)}
          />
          <p className="text-xs text-gray-500">Include https://</p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Expiry in minutes (optional)</label>
          <input
            className="w-full rounded-lg border px-3 py-2"
            placeholder="e.g. 60"
            value={expiryMinutes}
            onChange={(e) => setExpiryMinutes(e.target.value)}
            inputMode="numeric"
          />
        </div>

        <button
          className="w-full rounded-lg bg-black text-white py-2 disabled:opacity-50"
          disabled={loading || longUrl.trim().length === 0}
          onClick={shorten}
        >
          {loading ? "Shortening..." : "Shorten URL"}
        </button>

        {result?.error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm">
            {result.error}
          </div>
        )}

        {result?.shortUrl && (
          <div className="rounded-lg border p-4 space-y-2">
            <div className="text-sm font-medium">Short URL</div>

            <div className="flex items-center gap-2">
              <a className="underline break-all" href={result.shortUrl} target="_blank" rel="noreferrer">
                {result.shortUrl}
              </a>
              <button className="rounded-md border px-2 py-1 text-sm" onClick={copy}>
                {copied ? "Copied" : "Copy"}
              </button>
            </div>

            <div className="text-xs text-gray-600 break-all">Long URL: {result.longUrl}</div>
            <div className="text-xs text-gray-600">
              Expires: {result.expiresAt ? new Date(result.expiresAt).toLocaleString() : "Never"}
            </div>

            <div className="text-xs text-gray-600">
              Stats:{" "}
              <code className="bg-gray-100 px-1 rounded">/api/stats/{result.code}</code>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}