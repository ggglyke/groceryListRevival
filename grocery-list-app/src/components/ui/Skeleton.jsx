import React from "react";

/**
 * Squelettes de chargement, cohérents avec le design des pages.
 * variant="lists" : cartes (page « Mes listes », sans conteneur)
 * variant="page"  : conteneur blanc avec un titre et des lignes (pages de gestion)
 */
function SkeletonCard() {
  return (
    <div className="sk-card">
      <div className="sk-col">
        <span className="sk-line" style={{ width: "55%", height: 15 }} />
        <span className="sk-line" style={{ width: "34%", height: 11 }} />
      </div>
      <span className="sk-line" style={{ width: 78, height: 26, borderRadius: 11 }} />
    </div>
  );
}

export default function Skeleton({ variant = "page", rows = 5 }) {
  if (variant === "lists") {
    return (
      <div className="container" aria-busy="true" aria-label="Chargement">
        <div className="row justify-content-center">
          <div className="col-sm-12 col-md-8 col-lg-6 mt-5 pt-2">
            <div className="sk-header">
              <span className="sk-line" style={{ width: 150, height: 28, borderRadius: 8 }} />
              <span className="sk-line" style={{ width: 150, height: 42, borderRadius: 12 }} />
            </div>
            <div className="sk-cards">
              {Array.from({ length: rows }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container" aria-busy="true" aria-label="Chargement">
      <div className="row justify-content-center">
        <div className="col-sm-12 col-md-8 col-lg-6 mt-5 list-container px-4 px-md-5 py-4">
          <span className="sk-line" style={{ width: 200, height: 28, borderRadius: 8 }} />
          <div className="sk-rows mt-4">
            {Array.from({ length: rows }).map((_, i) => (
              <span
                key={i}
                className="sk-line"
                style={{ height: 46, borderRadius: 12 }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
