import React from "react";
import { ListGroup, Form } from "react-bootstrap";
import { FiEdit3, FiX } from "react-icons/fi";

export default function AisleItem({
  aisle,
  deleteAisle,
  updateAisle,
  currentAisle,
  setCurrentAisle,
  editAisleTitle,
  setEditAisleTitle,
}) {
  const isEditing = currentAisle?._id === aisle._id;

  const handleDelete = () => {
    if (
      window.confirm("Mer il é fou ! Voulez-vous vraiment supprimer ce rayon ?")
    ) {
      deleteAisle(aisle._id);
    }
  };

  const handleEdit = () => {
    setCurrentAisle(aisle);
    setEditAisleTitle(aisle.title);
  };

  const handleCancelEdit = () => {
    setCurrentAisle(null);
    setEditAisleTitle("");
  };

  const handleSubmitEdit = (e) => {
    e.preventDefault();
    updateAisle(aisle._id, { title: editAisleTitle });
  };

  return (
    <ListGroup.Item className="d-flex align-items-center justify-content-between">
      {!isEditing ? (
        <>
          {/* Mode normal - affichage du titre */}
          <div className="d-flex align-items-center gap-2">
            <span>{aisle.title}</span>
            {aisle.isDefault && (
              <span className="aisle-badge">Par défaut</span>
            )}
          </div>

          <div className="item-actions">
            <button
              type="button"
              className="item-action"
              onClick={handleEdit}
              aria-label="Renommer le rayon"
              title={
                aisle.isDefault
                  ? "Renommer (le rayon par défaut ne peut pas être supprimé)"
                  : "Renommer"
              }
            >
              <FiEdit3 />
            </button>
            {!aisle.isDefault && (
              <button
                type="button"
                className="item-action item-action--danger"
                onClick={handleDelete}
                aria-label="Supprimer le rayon"
                title="Supprimer"
              >
                <FiX />
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          {/* Mode édition - formulaire inline */}
          <Form
            onSubmit={handleSubmitEdit}
            className="inline-edit-form flex-grow-1"
          >
            <div className="inline-edit-form__fields">
              <Form.Control
                type="text"
                required
                value={editAisleTitle}
                onChange={(e) => setEditAisleTitle(e.target.value)}
                placeholder="Nom du rayon"
                autoFocus
                className="inline-edit-form__input"
              />
            </div>
            <div className="inline-edit-form__actions">
              <button
                type="submit"
                className="btn btn-success btn-sm text-nowrap"
              >
                Valider
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm text-nowrap"
                onClick={handleCancelEdit}
              >
                Annuler
              </button>
            </div>
          </Form>
        </>
      )}
    </ListGroup.Item>
  );
}
