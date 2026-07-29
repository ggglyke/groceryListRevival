import React, { useState } from "react";
import { Form, Button, Dropdown } from "react-bootstrap";
import { FaCog } from "react-icons/fa";
import { BsExclamationTriangle } from "react-icons/bs";

export default function MagasinHeader({
  magasin,
  updateMagasinTitle,
  onDeleteMagasin,
}) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState(magasin?.title || "");

  const handleSubmitTitle = async (e) => {
    e.preventDefault();
    const trimmed = titleValue.trim();
    if (!trimmed) return;

    // Nom inchangé : on ferme sans toast
    if (trimmed === (magasin?.title || "")) {
      setEditingTitle(false);
      return;
    }

    const result = await updateMagasinTitle(trimmed);
    if (result?.success) {
      setEditingTitle(false);
    }
  };

  const handleCancelEdit = () => {
    setTitleValue(magasin?.title || "");
    setEditingTitle(false);
  };

  return (
    <>
      {editingTitle ? (
        <div className="list-hero list-hero--editing">
          <Form onSubmit={handleSubmitTitle} className="list-hero__edit">
            <Form.Control
              type="text"
              className="list-hero__edit-input"
              required
              value={titleValue}
              onChange={(e) => setTitleValue(e.target.value)}
              autoFocus
              aria-label="Nouveau nom pour le magasin"
              placeholder="Nom du magasin"
            />
            <div className="list-hero__edit-actions">
              <Button type="submit" variant="primary" size="sm">
                Mettre à jour
              </Button>
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={handleCancelEdit}
              >
                Annuler
              </Button>
            </div>
          </Form>
        </div>
      ) : (
        <div className="list-hero">
          <h1 className="mb-0">{magasin?.title}</h1>
          <Dropdown>
            <Dropdown.Toggle variant="outline-secondary" id="dropdown-basic">
              <FaCog />
            </Dropdown.Toggle>

            <Dropdown.Menu>
              <Dropdown.Item onClick={() => setEditingTitle(true)}>
                Renommer
              </Dropdown.Item>

              <Dropdown.Divider />

              <Dropdown.Item onClick={onDeleteMagasin}>
                <div className="text-danger d-flex align-items-center">
                  <BsExclamationTriangle className="me-1" />
                  Supprimer le magasin
                </div>
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        </div>
      )}
    </>
  );
}
