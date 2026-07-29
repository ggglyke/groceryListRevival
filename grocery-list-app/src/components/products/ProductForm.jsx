import React, { useState } from "react";
import { Form, Button } from "react-bootstrap";
import { FaPlus } from "react-icons/fa";
import "./ProductForm.scss";

export default function ProductForm({ aisles, createProduct }) {
  const [productData, setProductData] = useState({
    title: "",
    aisleId: "",
  });

  // Trier les rayons par ordre alphabétique
  const sortedAisles = [...aisles].sort((a, b) =>
    a.title.localeCompare(b.title, "fr", { sensitivity: "base" })
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!productData.title || !productData.aisleId) {
      return;
    }
    const result = await createProduct(productData);
    if (result?.success) {
      setProductData({ title: "", aisleId: "" });
    }
  };

  return (
    <div className="form-panel">
      <h2 className="form-panel__title">Ajouter un produit</h2>
      <Form onSubmit={handleSubmit} className="product-form-row">
        <Form.Control
          type="text"
          placeholder="Nom du produit"
          value={productData.title}
          onChange={(e) =>
            setProductData({ ...productData, title: e.target.value })
          }
          required
          className="product-form-row__name"
        />
        <Form.Select
          value={productData.aisleId}
          onChange={(e) =>
            setProductData({ ...productData, aisleId: e.target.value })
          }
          required
          aria-label="Rayon"
          className="product-form-row__aisle"
        >
          <option value="">Rayon</option>
          {sortedAisles.map((aisle) => (
            <option key={aisle._id} value={aisle._id}>
              {aisle.title}
            </option>
          ))}
        </Form.Select>
        <Button type="submit" variant="primary">
          <FaPlus /> Ajouter
        </Button>
      </Form>
    </div>
  );
}
