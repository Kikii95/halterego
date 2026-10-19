"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="fr">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#0b0f1a",
          color: "#f5f6fa",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div style={{ textAlign: "center", padding: "1.5rem", maxWidth: "20rem" }}>
          <h1 style={{ fontSize: "1.125rem", margin: "0 0 0.5rem" }}>Erreur inattendue</h1>
          <p style={{ fontSize: "0.875rem", opacity: 0.7, margin: "0 0 1.25rem" }}>
            L&apos;application a rencontré un problème.
          </p>
          <button
            onClick={reset}
            style={{
              minHeight: 44,
              padding: "0 1.25rem",
              borderRadius: "0.6rem",
              border: "none",
              background: "#8b8bff",
              color: "#0b0f1a",
              fontWeight: 600,
            }}
          >
            Recharger
          </button>
        </div>
      </body>
    </html>
  );
}
