"use client";

import { useEffect } from "react";

/**
 * Last resort, shown only when the whole site fails to start (the page's own
 * layout is gone, so this carries its own simple styles). Friendly, in the
 * shop's colours, with a way to try again.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Site failed to load:", error);
  }, [error]);

  const button = {
    display: "inline-block",
    padding: "12px 22px",
    borderRadius: 999,
    fontSize: 15,
    fontWeight: 600,
    textDecoration: "none",
    cursor: "pointer",
    border: "1px solid #3b2418",
  } as const;

  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#faf6f0", color: "#2a1a12", fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", padding: 24, boxSizing: "border-box" }}>
        <main style={{ maxWidth: 420, textAlign: "center" }}>
          <div aria-hidden style={{ width: 64, height: 64, margin: "0 auto", borderRadius: "50%", border: "2px solid #b8893b", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Georgia, serif", fontSize: 28, color: "#b8893b" }}>R</div>
          <p style={{ margin: "18px 0 0", fontSize: 12, letterSpacing: "0.2em", textTransform: "uppercase", color: "#8a6a4a" }}>Rudraksh Collection</p>
          <h1 style={{ margin: "10px 0 0", fontFamily: "Georgia, 'Times New Roman', serif", fontWeight: 500, fontSize: 28, lineHeight: 1.25 }}>Sorry, the shop didn&apos;t load</h1>
          <p style={{ margin: "12px 0 0", fontSize: 16, lineHeight: 1.55, color: "#6b5444" }}>
            Something went wrong on our side, not yours. Please try again in a moment. Your bag and wishlist are safe.
          </p>
          <div style={{ marginTop: 28, display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <button type="button" onClick={() => reset()} style={{ ...button, background: "#3b2418", color: "#fff" }}>Try again</button>
            {/* A plain link reloads the whole site, which clears whatever went wrong. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" style={{ ...button, background: "transparent", color: "#3b2418" }}>Go to home page</a>
          </div>
        </main>
      </body>
    </html>
  );
}
