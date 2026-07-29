import React from "react";
import { FaPlus } from "react-icons/fa";

import EmptyState from "../ui/EmptyState";

export default function EmptyMagasins({ createMagasin }) {
  return (
    <div className="row d-flex justify-content-center">
      <div className="col-sm-12 col-md-8 col-lg-6 d-flex flex-column">
        <div className="empty-state d-flex flex-column align-items-center">
          <EmptyState />

          <h1 className="mt-5">C'est bien vide par ici.</h1>
          <p>Et si on commençait par...</p>
          <button onClick={createMagasin} className="btn btn-primary">
            <FaPlus /> Ajouter un magasin
          </button>
        </div>
      </div>
    </div>
  );
}
