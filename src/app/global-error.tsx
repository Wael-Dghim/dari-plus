"use client";

import { useEffect } from "react";

/**
 * Last-resort boundary: catches failures in the root layout itself, which means
 * neither the design system nor the fonts are guaranteed to be available. Styles
 * are therefore inline, and the copy is bilingual rather than dictionary-driven
 * — the i18n layer is one of the things that could have failed to load.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[dari] global error", error);
  }, [error]);

  return (
    <html lang="fr">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#f5f2ec",
          color: "#16130f",
          fontFamily: "Georgia, 'Times New Roman', serif",
          padding: "2rem",
          textAlign: "center",
        }}
      >
        <div style={{ maxWidth: "34rem" }}>
          <p
            style={{
              fontSize: "0.6875rem",
              letterSpacing: "0.24em",
              textTransform: "uppercase",
              color: "#9c7c4a",
              fontFamily: "system-ui, sans-serif",
            }}
          >
            DARI+
          </p>

          <h1 style={{ fontSize: "2.25rem", fontWeight: 300, margin: "1.5rem 0 0" }}>
            Quelque chose s&apos;est interrompu.
          </h1>
          <p style={{ fontSize: "1.5rem", fontWeight: 400, margin: "0.5rem 0 0", color: "#6d6459" }}>
            حدث انقطاع ما.
          </p>

          <p
            style={{
              margin: "1.5rem 0 0",
              lineHeight: 1.7,
              color: "#6d6459",
              fontFamily: "system-ui, sans-serif",
              fontSize: "0.9375rem",
            }}
          >
            Une erreur est survenue de notre côté. Vous pouvez réessayer.
            <br />
            وقع خطأ من جهتنا. يمكنك إعادة المحاولة.
          </p>

          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "2.5rem",
              padding: "0.9rem 2.25rem",
              backgroundColor: "#16130f",
              color: "#f5f2ec",
              border: "none",
              cursor: "pointer",
              fontSize: "0.75rem",
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              fontFamily: "system-ui, sans-serif",
            }}
          >
            Réessayer — إعادة المحاولة
          </button>
        </div>
      </body>
    </html>
  );
}
