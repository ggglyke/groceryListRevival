import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Form, Button, Dropdown } from "react-bootstrap";
import { FaCog } from "react-icons/fa";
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

  const handleSubmitTitle = async (e) => {
    e.preventDefault();
    if (!titleValue.trim()) return;

    const result = await updateListTitle(titleValue);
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

  return (
    <>
      {/* Titre et actions */}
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
              aria-label="Nouveau nom pour la liste"
              placeholder="Nom de la liste"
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
          <div>
            <h1 className="mb-0">{list?.title}</h1>
            <span className="list-hero__sub">
              {hasAisles ? "Liste de courses" : "Liste simple"}
            </span>
          </div>
          <Dropdown>
            <Dropdown.Toggle variant="outline-secondary" id="dropdown-basic">
              <FaCog />
            </Dropdown.Toggle>

            <Dropdown.Menu>
              {list?.checkedProducts?.length > 0 && (
                <Dropdown.Item onClick={onDeleteCheckedProducts}>
                  Supprimer les produits cochés
                </Dropdown.Item>
              )}

              {(list?.products?.length > 0 ||
                list?.customProducts?.length > 0) && (
                <Dropdown.Item onClick={onDeleteAllProducts}>
                  Vider
                </Dropdown.Item>
              )}

              <Dropdown.Item onClick={() => setEditingTitle(true)}>
                Renommer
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
      )}

      {/* Sélection du magasin (liste avancée uniquement) */}
      {hasAisles && (
        <div className="my-4">
          <Form>
            <Form.Group controlId="selectShop">
              <Form.Label className="fw-bold">Magasin :</Form.Label>
              <Form.Select
                aria-label="Sélectionner un magasin"
                value={list?.magasin?._id || list?.magasin || ""}
                onChange={handleChangeMagasin}
              >
                {magasins.map((magasin) => (
                  <option value={magasin._id} key={magasin._id}>
                    {magasin.title}
                  </option>
                ))}
              </Form.Select>
              <span className="text-small muted ps-2">
                <Link to="/magasins">Gérer les magasins</Link>
              </span>
            </Form.Group>
          </Form>
        </div>
      )}
    </>
  );
}
