"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, -apple-system, sans-serif",
          color: "#18181b",
          background: "#fafafa",
        }}
      >
        <main style={{ maxWidth: 520, padding: 24, textAlign: "center" }}>
          <p style={{ margin: 0, fontSize: 14, color: "#71717a" }}>Something went wrong</p>
          <h1 style={{ margin: "8px 0 0", fontSize: 24 }}>The site hit an unexpected error</h1>
          <p style={{ margin: "12px 0 0", fontSize: 14, color: "#52525b" }}>
            Reload the page. If the problem continues, come back later.
          </p>
          <div style={{ marginTop: 24, display: "flex", justifyContent: "center", gap: 12 }}>
            <button
              type="button"
              onClick={reset}
              style={{
                borderRadius: 8,
                border: "none",
                background: "#18181b",
                color: "#ffffff",
                padding: "10px 16px",
                fontSize: 14,
                cursor: "pointer",
              }}
            >
              Try again
            </button>
            <a
              href="/"
              style={{
                borderRadius: 8,
                border: "1px solid #d4d4d8",
                background: "#ffffff",
                color: "#3f3f46",
                padding: "10px 16px",
                fontSize: 14,
                textDecoration: "none",
              }}
            >
              Go home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
