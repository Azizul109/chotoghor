"use client";

// Last-resort boundary: replaces the whole page (layout included), so it brings its own <html>.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "6rem 1rem" }}>
        <h1>Something went wrong</h1>
        <p>Please try again in a moment.</p>
        <button onClick={reset} style={{ padding: "0.75rem 1.5rem", borderRadius: 999, border: 0, background: "#1f3a5f", color: "#fff", fontWeight: 600 }}>Try again</button>
      </body>
    </html>
  );
}
