import React, { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";

import useMagasin from "./useMagasin";
import MagasinHeader from "./MagasinHeader";
import AisleOrderList from "./AisleOrderList";
import Skeleton from "../ui/Skeleton";
import PageLayout from "../layout/PageLayout";

export default function Magasin({ userId }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    magasin,
    aisles,
    isLoading,
    error,
    magasinDeleted,
    updateAisleOrder,
    updateMagasinTitle,
    deleteMagasin,
  } = useMagasin({
    magasinId: id,
    userId,
  });

  const handleDragEnd = (result) => {
    // Si pas de destination (dropped outside), on ne fait rien
    if (!result.destination) return;

    const sourceIndex = result.source.index;
    const destinationIndex = result.destination.index;

    // Si même position, on ne fait rien
    if (sourceIndex === destinationIndex) return;

    // Créer le nouveau tableau d'IDs dans le bon ordre
    const aisleIds = aisles.map((aisle) => aisle._id);
    const [movedId] = aisleIds.splice(sourceIndex, 1);
    aisleIds.splice(destinationIndex, 0, movedId);

    // Sauvegarder le nouvel ordre
    updateAisleOrder(aisleIds);
  };

  // Alternative accessible au glisser-déposer : monter / descendre un rayon
  const handleMove = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= aisles.length) return;

    const aisleIds = aisles.map((aisle) => aisle._id);
    const [movedId] = aisleIds.splice(index, 1);
    aisleIds.splice(target, 0, movedId);

    updateAisleOrder(aisleIds);
  };

  // Redirect to magasins list after deletion
  useEffect(() => {
    if (magasinDeleted) {
      navigate("/magasins");
    }
  }, [magasinDeleted, navigate]);

  if (!userId) return <Skeleton variant="page" />;
  if (isLoading) return <Skeleton variant="page" />;

  return (
    <PageLayout
      breadcrumbs={[
        { label: "Magasins", path: "/magasins" },
        { label: magasin?.title || "Chargement..." },
      ]}
      error={error}
    >
      <MagasinHeader
        magasin={magasin}
        updateMagasinTitle={updateMagasinTitle}
        onDeleteMagasin={deleteMagasin}
      />
      <AisleOrderList
        aisles={aisles}
        onDragEnd={handleDragEnd}
        onMove={handleMove}
      />
    </PageLayout>
  );
}
