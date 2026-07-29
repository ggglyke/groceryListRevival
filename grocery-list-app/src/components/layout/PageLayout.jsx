import React from "react";
import { Link } from "react-router-dom";

/**
 * Layout réutilisable pour toutes les pages principales
 * @param {Array} breadcrumbs - Tableau d'objets {label, path} pour le fil d'Ariane
 * @param {string} title - Titre optionnel de la page (si null, pas de titre affiché)
 * @param {React.ReactNode} children - Contenu de la page
 * @param {React.ReactNode} headerActions - Actions optionnelles à droite du titre
 * @param {string} error - Message d'erreur optionnel
 * @param {boolean} bare - Si vrai, pas de carte blanche (contenu directement sur le fond)
 */
export default function PageLayout({
  breadcrumbs = [],
  title,
  children,
  headerActions,
  error,
  bare = false,
  wide = false,
}) {
  // S'assurer que breadcrumbs est toujours un tableau
  const breadcrumbsArray = Array.isArray(breadcrumbs) ? breadcrumbs : [];

  // La carte blanche (ou rien en mode "bare") entoure uniquement le contenu ;
  // le fil d'Ariane est aligné au-dessus, dans la même colonne centrée.
  const cardClass = bare ? "pt-1" : "list-container px-4 px-md-5 py-4";

  // Largeur de colonne : étroite et centrée par défaut, ou pleine largeur
  // du conteneur ("wide", ex. table Admin) pour éviter le scroll horizontal.
  const colClass = wide
    ? "col-12 mt-4"
    : "col-sm-12 col-md-8 col-lg-6 mt-4";

  return (
    <div className="container">
      <div className="row justify-content-center">
        <div className={colClass}>
          {/* Fil d'Ariane, aligné avec le contenu */}
          <nav className="breadcrumbs mb-3 px-2" aria-label="Fil d'Ariane">
            <Link to="/">Accueil</Link>
            {breadcrumbsArray.map((crumb, index) => (
              <React.Fragment key={index}>
                <span className="breadcrumbs__sep" aria-hidden="true">
                  ›
                </span>
                {crumb.path ? (
                  <Link to={crumb.path}>{crumb.label}</Link>
                ) : (
                  <span className="breadcrumbs__current" aria-current="page">
                    {crumb.label}
                  </span>
                )}
              </React.Fragment>
            ))}
          </nav>

          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}

          {/* Contenu (carte blanche ou transparent) */}
          <div className={cardClass}>
            {(title || headerActions) && (
              <div className="d-flex justify-content-between align-items-center mb-4">
                {title && <h1 className="mb-0">{title}</h1>}
                {headerActions && <div>{headerActions}</div>}
              </div>
            )}

            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
