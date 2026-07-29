import React, { useState } from "react";
import { Form, Button } from "react-bootstrap";
import { FaPlus } from "react-icons/fa";
import "./AisleForm.scss";

export default function AisleForm({ createAisle }) {
  const [title, setTitle] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    const result = await createAisle({ title });
    if (result?.success) {
      setTitle(""); // Réinitialiser le formulaire après succès
    }
  };

  return (
    <div className="form-panel">
      <h2 className="form-panel__title">Ajouter un rayon</h2>
      <Form onSubmit={handleSubmit} className="product-form-row">
        <Form.Control
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nom du rayon"
          className="product-form-row__name"
        />
        <Button type="submit" variant="primary">
          <FaPlus /> Ajouter
        </Button>
      </Form>
    </div>
  );
}
