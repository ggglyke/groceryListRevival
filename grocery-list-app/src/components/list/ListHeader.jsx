import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Form, Button, Dropdown } from "react-bootstrap";
import { FaCog, FaMapMarkerAlt } from "react-icons/fa";
import { BsExclamationTriangle } from "react-icons/bs";

export default function ListHeader({
  list,
  magasins,
  updateListTitle,
  changeMagasin,
  onChangeListType,
  onDeleteCheckedProducts,
  onDeleteAllProducts,
  onDeleteList,
}) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState(list?.title || "");

  const hasAisles = list?.hasAisles !== false;

  // Magasin courant (pour l'affichage sous le nom)
  const currentMagasinId = list?.magasin?._id || list?.magasin || "";
  const currentMagasin = magasins.find((m) => m._id === currentMagasinId);

  const handleSubmitTitle = async (e) => {
    e.preventDefault();
    const trimmed = titleValue.trim();
    if (!trimmed) return;

    // Nom inchangé : on ferme sans appeler l'update (évite un faux toast
    // "Titre mis à jour" quand seul le magasin a été modifié).
    if (trimmed === (list?.title || "")) {
      setEditingTitle(false);
      return;
    }

    const result = await updateListTitle(trimmed);
    if (result?.success) {
      setEditingTitle(false);
    }
  };

  const handleCancelEdit = () => {
    setTitleValue(list?.title || "");
    setEditingTitle(false);
  };

  const handleChangeMagasin = (e) => {
    changeMagasin(e.target.value);
  };

  if (editingTitle) {
    return (
      <div className="list-hero list-hero--editing">
        <Form onSubmit={handleSubmitTitle} className="list-hero__edit">
          <div className="list-hero__edit-field">
            <label className="list-hero__edit-label" htmlFor="listNewName">
              Nom de la liste
            </label>
            <Form.Control
              id="listNewName"
              type="text"
              className="list-hero__edit-input"
              required
              value={titleValue}
              onChange={(e) => setTitleValue(e.target.value)}
              autoFocus
              placeholder="Nom de la liste"
            />
          </div>

          {hasAisles && (
            <div className="list-hero__edit-field">
              <label className="list-hero__edit-label" htmlFor="listMagasin">
                Magasin
              </label>
              <Form.Select
                id="listMagasin"
                value={currentMagasinId}
                onChange={handleChangeMagasin}
              >
                {magasins.map((magasin) => (
                  <option value={magasin._id} key={magasin._id}>
                    {magasin.title}
                  </option>
                ))}
              </Form.Select>
              <Link to="/magasins" className="list-hero__edit-link">
                Gérer les magasins
              </Link>
            </div>
          )}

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
    );
  }

  return (
    <div className="list-hero">
      <div>
        <h1 className="mb-0">{list?.title}</h1>
        {hasAisles && currentMagasin && (
          <span className="list-hero__store">
            <FaMapMarkerAlt />
            {currentMagasin.title}
          </span>
        )}
      </div>
      <Dropdown align="end">
        <Dropdown.Toggle
          variant="outline-secondary"
          id="dropdown-basic"
          aria-label="Options de la liste"
        >
          <FaCog />
        </Dropdown.Toggle>

        <Dropdown.Menu>
          {list?.checkedProducts?.length > 0 && (
            <Dropdown.Item onClick={onDeleteCheckedProducts}>
              Supprimer les produits cochés
            </Dropdown.Item>
          )}

          {(list?.products?.length > 0 || list?.customProducts?.length > 0) && (
            <Dropdown.Item onClick={onDeleteAllProducts}>Vider</Dropdown.Item>
          )}

          <Dropdown.Item onClick={() => setEditingTitle(true)}>
            Modifier
          </Dropdown.Item>

          <Dropdown.Item onClick={onChangeListType}>
            {hasAisles
              ? "Passer en liste simple"
              : "Passer en liste de courses"}
          </Dropdown.Item>

          <Dropdown.Divider />

          <Dropdown.Item onClick={onDeleteList}>
            <div className="text-danger d-flex align-items-center">
              <BsExclamationTriangle className="me-1" />
              Supprimer la liste
            </div>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown>
    </div>
  );
}
