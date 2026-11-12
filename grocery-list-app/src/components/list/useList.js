import { useState, useEffect, useCallback, useRef } from "react";
import { toast } from "react-toastify";

import ListDataService from "../../services/list.service";
import ProductDataService from "../../services/product.service";
import AisleDataService from "../../services/aisle.service";
import MagasinDataService from "../../services/magasin.service";

// Durée du surlignage d'un produit fraîchement ajouté (doit rester alignée
// sur l'animation `just-added` de _list-view.scss)
const HIGHLIGHT_DURATION = 1400;

// Ne conserver que les noms personnalisés des produits encore dans la liste
const pruneCustomNames = (products = [], customNames = {}) => {
  const ids = new Set(
    (products || []).map((p) => (typeof p === "string" ? p : p._id))
  );
  return Object.fromEntries(
    Object.entries(customNames || {}).filter(([id]) => ids.has(id))
  );
};

export default function useList({ listId, userId }) {
  // States
  const [list, setList] = useState(null);
  const [aisles, setAisles] = useState([]);
  const [dbProducts, setDbProducts] = useState([]);
  const [magasins, setMagasins] = useState([]);
  const [productsToDisplay, setProductsToDisplay] = useState([]);
  const [rayonList, setRayonList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [listDeleted, setListDeleted] = useState(false);

  // Ref to always have the most recent list state (for handling rapid clicks)
  const listRef = useRef(list);

  // Version de la liste telle que le serveur l'a renvoyée en dernier.
  // Chaque écriture l'annonce ; le serveur refuse celles qui partent d'un état
  // périmé, pour qu'un appareil resté ouvert ne puisse plus écraser la liste.
  const versionRef = useRef(null);
  // Les écritures partent une par une : chacune doit connaître la version
  // renvoyée par la précédente, sinon elle entrerait en conflit avec elle-même.
  const saveChain = useRef(Promise.resolve());

  // Update listRef whenever list changes
  useEffect(() => {
    listRef.current = list;
  }, [list]);

  // Produits ajoutés à l'instant : surlignés brièvement, ce qui remplace
  // la notification d'ajout (l'effet est déjà visible dans la liste)
  const [recentlyAdded, setRecentlyAdded] = useState(() => new Set());
  const highlightTimers = useRef(new Map());

  const markRecentlyAdded = useCallback((productId) => {
    const timers = highlightTimers.current;
    clearTimeout(timers.get(productId));
    setRecentlyAdded((prev) => new Set(prev).add(productId));
    timers.set(
      productId,
      setTimeout(() => {
        timers.delete(productId);
        setRecentlyAdded((prev) => {
          const next = new Set(prev);
          next.delete(productId);
          return next;
        });
      }, HIGHLIGHT_DURATION)
    );
  }, []);

  // Nettoyer les minuteurs de surlignage au démontage
  useEffect(() => {
    const timers = highlightTimers.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  // Helper function to prepare list data for backend (strip populated objects)
  const prepareListForBackend = useCallback((listData) => {
    // Only send the fields that should be updated
    return {
      _id: listData._id,
      title: listData.title,
      user: listData.user,
      // Convert products to just IDs (backend expects array of ObjectIds)
      products: listData.products.map((p) =>
        typeof p === "string" ? p : p._id
      ),
      // Convert magasin to just ID
      magasin:
        typeof listData.magasin === "string"
          ? listData.magasin
          : listData.magasin?._id,
      // Convert customProducts rayons to just IDs
      customProducts: (listData.customProducts || []).map((cp) => {
        const customProduct = {
          title: cp.title,
          rayon: typeof cp.rayon === "string" ? cp.rayon : cp.rayon?._id,
          link: cp.link || undefined,
          price: cp.price ?? undefined,
        };
        // Only include _id if it's not a temporary ID
        if (cp._id && !cp._id.startsWith("temp-")) {
          customProduct._id = cp._id;
        }
        return customProduct;
      }),
      // Include productCustomNames (Map of productId -> customName),
      // en écartant les entrées des produits qui ne sont plus dans la liste
      productCustomNames: pruneCustomNames(
        listData.products,
        listData.productCustomNames
      ),
      checkedProducts: listData.checkedProducts || [],
      hasAisles: listData.hasAisles,
    };
  }, []);

  // Fetch list
  const fetchList = useCallback(async () => {
    if (!listId) return;

    try {
      const response = await ListDataService.get(listId);
      const listData = response.data;

      // Hydrate products with customNames from productCustomNames Map
      if (listData.productCustomNames && listData.products) {
        listData.products = listData.products.map(product => {
          const customName = listData.productCustomNames[product._id];
          return customName ? { ...product, customName } : product;
        });
      }

      setList(listData);
      // Version connue du serveur : toute écriture devra l'annoncer
      versionRef.current =
        typeof listData.__v === "number" ? listData.__v : null;
      return listData;
    } catch (e) {
      console.error("Error fetching list:", e);
      setError("Impossible de charger la liste");
      toast.error("Erreur lors du chargement de la liste", {
        position: "top-right",
      });
    }
  }, [listId]);

  // Fetch aisles
  const fetchAisles = useCallback(async () => {
    try {
      const response = await AisleDataService.getAllUserAisles();
      const aislesData = Array.isArray(response.data) ? response.data : [];
      setAisles(aislesData);
      return aislesData;
    } catch (e) {
      console.error("Error fetching aisles:", e);
      toast.error("Erreur lors du chargement des rayons", {
        position: "top-right",
      });
      return [];
    }
  }, []);

  // Fetch products from database
  const fetchDbProducts = useCallback(async () => {
    try {
      const response = await ProductDataService.getAllUserProducts();
      const products = Array.isArray(response.data) ? response.data : [];
      setDbProducts(products);
      return products;
    } catch (e) {
      console.error("Error fetching products:", e);
      toast.error("Erreur lors du chargement des produits", {
        position: "top-right",
      });
      return [];
    }
  }, []);

  // Fetch magasins
  const fetchMagasins = useCallback(async () => {
    try {
      const response = await MagasinDataService.findManyByCondition({});
      const magasinsData = Array.isArray(response.data) ? response.data : [];
      setMagasins(magasinsData);
      return magasinsData;
    } catch (e) {
      console.error("Error fetching magasins:", e);
      toast.error("Erreur lors du chargement des magasins", {
        position: "top-right",
      });
      return [];
    }
  }, []);

  // Order products by aisle based on magasin.rayonsOrder
  const orderProducts = useCallback((products, magasin, aislesData) => {
    if (!magasin || !magasin.rayonsOrder || !aislesData) {
      return [];
    }

    const rayonsOrder = magasin.rayonsOrder;
    const defaultAisle = aislesData.find((a) => a.isDefault);

    // Group products by aisle
    const productsByAisle = {};
    const rayonListTemp = [];

    products.forEach((product) => {
      // Gérer les produits avec rayon supprimé -> mettre dans rayon par défaut
      let aisleId = product.rayon?._id || product.rayon;
      const aisleExists = aislesData.find((a) => a._id === aisleId);

      if (!aisleExists && defaultAisle) {
        // Rayon supprimé ou inexistant -> utiliser le rayon par défaut
        aisleId = defaultAisle._id;
      }

      if (!productsByAisle[aisleId]) {
        productsByAisle[aisleId] = [];
      }
      productsByAisle[aisleId].push(product);
    });

    // Create rayonList sorted by rayonsOrder
    const orderedRayonList = [];

    rayonsOrder.forEach((rayonId) => {
      const aisle = aislesData.find((a) => a._id === rayonId);
      if (
        aisle &&
        productsByAisle[rayonId] &&
        productsByAisle[rayonId].length > 0
      ) {
        orderedRayonList.push({
          _id: aisle._id,
          title: aisle.title,
          products: productsByAisle[rayonId],
        });
      }
    });

    // Add aisles not in rayonsOrder (including orphaned products in default aisle)
    aislesData.forEach((aisle) => {
      if (
        !rayonsOrder.includes(aisle._id) &&
        productsByAisle[aisle._id] &&
        productsByAisle[aisle._id].length > 0
      ) {
        orderedRayonList.push({
          _id: aisle._id,
          title: aisle.title,
          products: productsByAisle[aisle._id],
        });
      }
    });

    return orderedRayonList;
  }, []);

  // Fetch all data
  const fetchAllData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [listData, aislesData, productsData, magasinsData] =
        await Promise.all([
          fetchList(),
          fetchAisles(),
          fetchDbProducts(),
          fetchMagasins(),
        ]);

      if (listData && aislesData && magasinsData) {
        // Find the magasin for this list
        const magasin = magasinsData.find(
          (m) => m._id === listData.magasin?._id || m._id === listData.magasin
        );

        // Order products by aisle - combiner products ET customProducts
        const regularProducts = listData.products || [];
        const customProducts = listData.customProducts || [];
        const allProducts = [...regularProducts, ...customProducts];

        const orderedRayonList = orderProducts(
          allProducts,
          magasin,
          aislesData
        );

        setRayonList(orderedRayonList);
        setProductsToDisplay(allProducts);
      }
    } catch (e) {
      console.error("Error fetching data:", e);
      setError("Erreur lors du chargement des données");
    } finally {
      setIsLoading(false);
    }
  }, [fetchList, fetchAisles, fetchDbProducts, fetchMagasins, orderProducts]);

  // Refetch list and reorder products
  const refetchList = useCallback(async () => {
    const listData = await fetchList();
    if (listData && magasins.length > 0 && aisles.length > 0) {
      const magasin = magasins.find(
        (m) => m._id === listData.magasin?._id || m._id === listData.magasin
      );

      // Combiner products ET customProducts
      const regularProducts = listData.products || [];
      const customProducts = listData.customProducts || [];
      const allProducts = [...regularProducts, ...customProducts];

      const orderedRayonList = orderProducts(allProducts, magasin, aisles);

      setRayonList(orderedRayonList);
      setProductsToDisplay(allProducts);
    }
  }, [fetchList, magasins, aisles, orderProducts]);

  // Enregistre la liste en annonçant la version chargée.
  // Renvoie true si l'écriture est passée, false si le serveur l'a refusée
  // parce que la liste avait changé ailleurs (la liste est alors rechargée).
  // Les autres erreurs sont relancées : les appelants les traitent déjà.
  const saveList = useCallback(
    (updatedList) => {
      const run = async () => {
        try {
          const response = await ListDataService.update(listId, {
            ...prepareListForBackend(updatedList),
            expectedVersion: versionRef.current,
          });
          if (typeof response.data?.__v === "number") {
            versionRef.current = response.data.__v;
          }
          return true;
        } catch (e) {
          const status = e.response?.status;

          if (status === 409) {
            toast.warning(
              "Cette liste a été modifiée sur un autre appareil. Elle vient d'être rechargée : vérifiez-la avant de refaire votre action.",
              { position: "top-right", autoClose: 10000 }
            );
            await refetchList();
            return false;
          }

          if (status === 428) {
            toast.error(
              "Cette page n'est plus à jour. Rechargez l'application avant de modifier la liste.",
              { position: "top-right", autoClose: false }
            );
            return false;
          }

          throw e;
        }
      };

      // On enchaîne sur l'écriture précédente, qu'elle ait réussi ou non
      const result = saveChain.current.then(run, run);
      // La chaîne elle-même ne doit jamais rester en échec
      saveChain.current = result.then(
        () => undefined,
        () => undefined
      );
      return result;
    },
    [listId, prepareListForBackend, refetchList]
  );

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // ==================== PRODUCT ACTIONS ====================

  // Toggle product checked state
  const toggleCheck = useCallback(
    async (productId) => {
      if (!listRef.current) return;

      try {
        // Use listRef.current to always get the most recent state (handles rapid clicks)
        const isCurrentlyChecked = listRef.current.checkedProducts.includes(productId);

        // Calculer updatedList avec listRef.current (état le plus récent)
        const updatedList = isCurrentlyChecked
          ? {
              // Uncheck: remove from checkedProducts
              ...listRef.current,
              checkedProducts: listRef.current.checkedProducts.filter(
                (id) => id !== productId
              ),
            }
          : {
              // Check: add to checkedProducts
              ...listRef.current,
              checkedProducts: [...listRef.current.checkedProducts, productId],
            };

        // Optimistic update
        setList(updatedList);

        // Backend update
        const saved = await saveList(updatedList);
        if (!saved) return;
      } catch (e) {
        console.error("Error toggling product:", e);
        toast.error("Erreur lors de la mise à jour du produit", {
          position: "top-right",
        });
        // Revert on error
        await refetchList();
      }
    },
    [listId, refetchList, saveList]
  );

  // Remove product from list
  const removeProductFromList = useCallback(
    async (productId, isCustomProduct = false) => {
      if (!list) return;

      try {
        // Calculer updatedList AVANT le setList
        const updatedList = isCustomProduct
          ? {
              ...list,
              customProducts: list.customProducts.filter(
                (p) => p._id !== productId
              ),
            }
          : {
              ...list,
              products: list.products.filter((p) => p._id !== productId),
              checkedProducts: list.checkedProducts.filter(
                (id) => id !== productId
              ),
              // Supprimer le nom personnalisé si le produit en avait un
              productCustomNames: (() => {
                const newCustomNames = { ...(list.productCustomNames || {}) };
                delete newCustomNames[productId];
                return newCustomNames;
              })(),
            };

        // Optimistic update
        setList(updatedList);

        // Update productsToDisplay for immediate UI feedback
        const newProductsToDisplay = isCustomProduct
          ? productsToDisplay.filter((p) => p._id !== productId)
          : productsToDisplay.filter((p) => p._id !== productId);

        setProductsToDisplay(newProductsToDisplay);

        // Recalculate rayonList with remaining products
        if (magasins.length > 0 && aisles.length > 0) {
          const magasin = magasins.find(
            (m) => m._id === list.magasin?._id || m._id === list.magasin
          );
          const newRayonList = orderProducts(newProductsToDisplay, magasin, aisles);
          setRayonList(newRayonList);
        }

        // Backend update
        const saved = await saveList(updatedList);
        if (!saved) return;

        toast.success("Produit retiré de la liste", {
          position: "top-right",
        });
      } catch (e) {
        console.error("Error removing product:", e);
        toast.error("Erreur lors de la suppression du produit", {
          position: "top-right",
        });
        // Revert on error
        await refetchList();
      }
    },
    [list, listId, userId, refetchList, saveList, magasins, aisles, orderProducts, productsToDisplay]
  );

  // Rename product (add customName), and for custom products optionally update link/price
  const renameProduct = useCallback(
    async (productId, newName, isCustomProduct = false, extra = {}) => {
      if (!list) return;
      const { link, price } = extra;

      try {
        let updatedList;

        // Optimistic update - utiliser la forme fonctionnelle
        setList((prevList) => {
          if (isCustomProduct) {
            // Update custom product title (and link/price if provided)
            updatedList = {
              ...prevList,
              customProducts: prevList.customProducts.map((p) =>
                p._id === productId
                  ? { ...p, title: newName, link, price }
                  : p
              ),
            };
          } else {
            // Add customName to regular product
            updatedList = {
              ...prevList,
              productCustomNames: {
                ...(prevList.productCustomNames || {}),
                [productId]: newName
              },
              products: prevList.products.map((p) =>
                p._id === productId ? { ...p, customName: newName } : p
              ),
            };
          }
          return updatedList;
        });

        // Backend update
        const saved = await saveList(updatedList);
        if (!saved) return;

        // Refetch to update display
        await refetchList();

        toast.success("Produit renommé", {
          position: "top-right",
        });
      } catch (e) {
        console.error("Error renaming product:", e);
        toast.error("Erreur lors du renommage du produit", {
          position: "top-right",
        });
        // Revert on error
        await refetchList();
      }
    },
    [list, listId, userId, refetchList, saveList]
  );

  // Add product to list
  const addProductToList = useCallback(
    async (productId) => {
      // Use listRef.current to always get the most recent state (handles rapid clicks)
      const currentList = listRef.current;
      if (!currentList) return;

      try {
        // Check if product already in list
        const alreadyInList = currentList.products.some(
          (p) => p._id === productId
        );

        if (alreadyInList) {
          // Check if product is checked
          const isChecked = currentList.checkedProducts.includes(productId);

          if (isChecked) {
            // Uncheck the product
            const updatedList = {
              ...currentList,
              checkedProducts: currentList.checkedProducts.filter(
                (id) => id !== productId
              ),
            };

            setList(updatedList);

            // Backend update
            const saved = await saveList(updatedList);
            if (!saved) return;

            // Refetch to update display
            await refetchList();

            toast.success("Produit décoché", {
              position: "top-right",
            });
            return;
          } else {
            // Product already in list and not checked
            toast.info("Ce produit est déjà dans la liste", {
              position: "top-right",
            });
            return;
          }
        }

        // Find the product in dbProducts
        const productToAdd = dbProducts.find((p) => p._id === productId);
        if (!productToAdd) {
          toast.error("Produit introuvable", {
            position: "top-right",
          });
          return;
        }

        // Optimistic update
        const updatedList = {
          ...currentList,
          products: [...currentList.products, productToAdd],
        };

        setList(updatedList);
        setProductsToDisplay((prev) => [...prev, productToAdd]);
        // Surlignage bref de la ligne ajoutée, à la place d'une notification
        markRecentlyAdded(productId);

        // Backend update
        const saved = await saveList(updatedList);
        if (!saved) return;

        // Increment times_added counter for this product
        try {
          await ProductDataService.update(
            productId,
            { $inc: { times_added: 1 } }
          );
        } catch (e) {
          console.error("Error incrementing times_added:", e);
          // Don't fail the whole operation if increment fails
        }

        // Refetch to update rayonList with proper ordering
        await refetchList();
      } catch (e) {
        console.error("Error adding product:", e);
        toast.error("Erreur lors de l'ajout du produit", {
          position: "top-right",
        });
        // Revert on error
        await refetchList();
      }
    },
    [
      listId,
      userId,
      dbProducts,
      refetchList,
      saveList,
      markRecentlyAdded,
    ]
  );

  // Add custom product to list (with option to also add to database)
  const addCustomProductToList = useCallback(
    async (productTitle, rayonId, alsoAddToDatabase = false, extra = {}) => {
      const { link, price } = extra;
      if (!list) return;

      try {
        if (alsoAddToDatabase) {
          // Create product in database first
          const response = await ProductDataService.create({
            title: productTitle,
            rayon: rayonId,
            user: userId,
          });

          const createdProduct = response.data.product;

          // Optimistic update - add the complete product object
          const updatedList = {
            ...list,
            products: [...list.products, createdProduct],
          };

          setList(updatedList);

          // Backend update
          const saved = await saveList(updatedList);
          if (!saved) return;

          // Update product counter (non-critical, don't fail if it errors)
          try {
            await ProductDataService.update(createdProduct._id, {
              times_added: 1,
            });
          } catch (err) {
            console.warn("Failed to update times_added counter:", err);
          }

          // Refetch products and list (non-critical, we already have the data)
          try {
            await fetchDbProducts();
            await refetchList();
          } catch (err) {
            console.warn("Failed to refetch after product creation:", err);
          }

          toast.success("Produit ajouté à la liste et à la base de données", {
            position: "top-right",
          });
        } else {
          // Add as custom product (not in database)
          const tempId = `temp-${Date.now()}`;

          const newCustomProduct = {
            _id: tempId,
            title: productTitle,
            rayon: rayonId,
            link: link || undefined,
            price: price ?? undefined,
          };

          // Optimistic update
          const updatedList = {
            ...list,
            customProducts: [...(list.customProducts || []), newCustomProduct],
          };

          setList(updatedList);

          // Backend update
          const saved = await saveList(updatedList);
          if (!saved) return;

          // Refetch to update rayonList with proper ordering
          // (pas de notification : le produit apparaît directement dans la liste)
          await refetchList();
        }
      } catch (e) {
        console.error("Error adding custom product:", e);
        toast.error("Erreur lors de l'ajout du produit", {
          position: "top-right",
        });
        // Revert on error
        await refetchList();
      }
    },
    [list, listId, userId, refetchList, saveList, fetchDbProducts]
  );

  // Delete all checked products
  const deleteAllCheckedProducts = useCallback(async () => {
    if (!list || list.checkedProducts.length === 0) return;

    try {
      // Calculate updated list BEFORE setState (avoid race condition)
      const remainingProducts = list.products.filter(
        (p) => !list.checkedProducts.includes(p._id)
      );
      const updatedList = {
        ...list,
        products: remainingProducts,
        customProducts: list.customProducts.filter(
          (p) => !list.checkedProducts.includes(p._id)
        ),
        checkedProducts: [],
        // Oublier les noms personnalisés des produits supprimés
        productCustomNames: pruneCustomNames(
          remainingProducts,
          list.productCustomNames
        ),
      };

      // Optimistic update
      setList(updatedList);
      setProductsToDisplay(updatedList.products);

      // Backend update
      const saved = await saveList(updatedList);
      if (!saved) return;

      // Refetch to update rayonList
      await refetchList();

      toast.success("Produits cochés supprimés", {
        position: "top-right",
      });
    } catch (e) {
      console.error("Error deleting checked products:", e);
      toast.error("Erreur lors de la suppression des produits cochés", {
        position: "top-right",
      });
      // Revert on error
      await refetchList();
    }
  }, [list, listId, userId, refetchList, saveList]);

  // Delete all products (clear list)
  const deleteAllProducts = useCallback(async () => {
    if (!list) return;

    try {
      // Calculate updated list BEFORE setState (avoid race condition)
      const updatedList = {
        ...list,
        products: [],
        checkedProducts: [],
        customProducts: [],
        // Oublier les noms personnalisés des produits supprimés
        productCustomNames: {},
      };

      // Optimistic update
      setList(updatedList);
      setProductsToDisplay([]);
      setRayonList([]);

      // Backend update
      const saved = await saveList(updatedList);
      if (!saved) return;

      toast.success("Liste vidée", {
        position: "top-right",
      });
    } catch (e) {
      console.error("Error clearing list:", e);
      toast.error("Erreur lors du vidage de la liste", {
        position: "top-right",
      });
      // Revert on error
      await refetchList();
    }
  }, [list, listId, userId, refetchList, saveList]);

  // ==================== LIST ACTIONS ====================

  // Update list title
  const updateListTitle = useCallback(
    async (newTitle) => {
      if (!list || !newTitle.trim()) return;

      try {
        // Calculate updated list BEFORE setState (avoid race condition)
        const updatedList = {
          ...list,
          title: newTitle,
        };

        // Optimistic update
        setList(updatedList);

        // Backend update
        const saved = await saveList(updatedList);
        if (!saved) return { success: false };

        toast.success("Titre mis à jour", {
          position: "top-right",
        });

        return { success: true };
      } catch (e) {
        console.error("Error updating title:", e);
        toast.error("Erreur lors de la mise à jour du titre", {
          position: "top-right",
        });
        // Revert on error
        await refetchList();
        return { success: false };
      }
    },
    [list, listId, userId, refetchList, saveList]
  );

  // Change list magasin
  const changeMagasin = useCallback(
    async (magasinId) => {
      if (!list) return;

      try {
        // Calculate updated list BEFORE setState (avoid race condition)
        const updatedList = {
          ...list,
          magasin: magasinId,
        };

        // Optimistic update
        setList(updatedList);

        // Backend update
        const saved = await saveList(updatedList);
        if (!saved) return;

        // Refetch to update product ordering based on new magasin
        await refetchList();

        toast.success("Magasin changé", {
          position: "top-right",
        });
      } catch (e) {
        console.error("Error changing magasin:", e);
        toast.error("Erreur lors du changement de magasin", {
          position: "top-right",
        });
        // Revert on error
        await refetchList();
      }
    },
    [list, listId, refetchList, saveList]
  );

  // Change list type (hasAisles: true = liste avancée/BDD, false = liste libre)
  const changeListType = useCallback(
    async (hasAisles) => {
      if (!list) return;

      try {
        const updatedList = {
          ...list,
          hasAisles,
        };

        // Si on passe en liste de courses sans magasin assigné, utiliser le magasin par défaut
        if (hasAisles && !list.magasin) {
          const defaultMagasin = magasins.find((m) => m.default);
          if (defaultMagasin) {
            updatedList.magasin = defaultMagasin._id;
          }
        }

        // Optimistic update
        setList(updatedList);

        // Backend update
        const saved = await saveList(updatedList);
        if (!saved) return;

        // Refetch pour recalculer rayonList avec le magasin éventuellement assigné
        await refetchList();

        toast.success("Type de liste changé", {
          position: "top-right",
        });
      } catch (e) {
        console.error("Error changing list type:", e);
        toast.error("Erreur lors du changement de type de liste", {
          position: "top-right",
        });
        // Revert on error
        await refetchList();
      }
    },
    [list, listId, magasins, refetchList, saveList]
  );

  // Delete list
  const deleteList = useCallback(async () => {
    try {
      await ListDataService.delete(listId);
      setListDeleted(true);
      toast.success("Liste supprimée", {
        position: "top-right",
      });
    } catch (e) {
      console.error("Error deleting list:", e);
      toast.error("Erreur lors de la suppression de la liste", {
        position: "top-right",
      });
    }
  }, [listId, userId]);

  return {
    // Data
    list,
    aisles,
    dbProducts,
    magasins,
    productsToDisplay,
    rayonList,
    isLoading,
    error,
    listDeleted,
    recentlyAdded,

    // Product Actions
    toggleCheck,
    removeProductFromList,
    renameProduct,
    addProductToList,
    addCustomProductToList,
    deleteAllCheckedProducts,
    deleteAllProducts,

    // List Actions
    updateListTitle,
    changeMagasin,
    changeListType,
    deleteList,
    refetchList,

    // Pour la navigation après suppression
    setListDeleted,
  };
}
