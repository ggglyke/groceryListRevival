import React from "react";
import { Form, InputGroup } from "react-bootstrap";
import { FaSearch } from "react-icons/fa";

import useProducts from "./useProducts";
import ProductForm from "./ProductForm";
import ProductList from "./ProductList";
import EmptyProducts from "./EmptyProducts";
import Skeleton from "../ui/Skeleton";
import PageLayout from "../layout/PageLayout";

export default function Products({ userId }) {
  const {
    products,
    filteredProducts,
    aisles,
    isLoading,
    error,
    currentProduct,
    setCurrentProduct,
    sortBy,
    createProduct,
    updateProduct,
    deleteProduct,
    deleteAllProducts,
    filterProducts,
    sortProducts,
  } = useProducts({ userId });

  if (!userId) return <Skeleton variant="page" />;

  if (isLoading) return <Skeleton variant="page" />;

  return (
    <PageLayout
      breadcrumbs={[{ label: "Produits", path: "/products" }]}
      title="Produits"
      headerActions={
        <span className="page-count">
          {products?.length || 0}{" "}
          {(products?.length || 0) > 1 ? "produits" : "produit"}
        </span>
      }
      error={error}
    >
      {/* Formulaire de création toujours visible */}
      <ProductForm aisles={aisles} createProduct={createProduct} />

      {/* Liste des produits ou état vide */}
      {!products || products.length < 1 ? (
        <EmptyProducts />
      ) : (
        <>
          {/* Barre de recherche toujours visible si des produits existent */}
          <InputGroup className="product-search my-3">
            <InputGroup.Text>
              <FaSearch />
            </InputGroup.Text>
            <Form.Control
              type="text"
              onChange={(e) => filterProducts(e.target.value)}
              placeholder="Rechercher un produit"
              aria-label="Rechercher un produit"
            />
          </InputGroup>

          {filteredProducts.length > 0 ? (
            <ProductList
              products={filteredProducts}
              deleteProduct={deleteProduct}
              currentProduct={currentProduct}
              updateProduct={updateProduct}
              aisles={aisles}
              onEdit={setCurrentProduct}
              onCancelEdit={() => setCurrentProduct(null)}
              sortProducts={sortProducts}
              sortBy={sortBy}
              deleteAllProducts={deleteAllProducts}
            />
          ) : (
            <p className="text-muted">
              Aucun produit ne correspond à votre recherche.
            </p>
          )}
        </>
      )}
    </PageLayout>
  );
}
