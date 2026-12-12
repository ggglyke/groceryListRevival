import { useCallback, useEffect, useRef, useState } from "react";
import LinkPreviewService from "../services/linkPreview.service";

const isHttpUrl = (value) => {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
};

/**
 * Récupère le nom et le prix d'une page produit dès qu'un lien valide est saisi
 * (après un court délai), et transmet le résultat à onResult({ title, price }).
 * Les échecs sont silencieux : l'utilisateur saisit simplement à la main.
 *
 * markAsFetched(url) évite une requête pour un lien déjà connu (ex. ouverture
 * du mode édition d'un élément qui a déjà un lien).
 */
export default function useLinkPreview(link, onResult, delay = 500) {
  const [loading, setLoading] = useState(false);
  const lastUrlRef = useRef(null);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  useEffect(() => {
    const url = (link || "").trim();
    if (!isHttpUrl(url) || url === lastUrlRef.current) return undefined;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await LinkPreviewService.get(url);
        if (!cancelled) onResultRef.current(response.data?.data || {});
      } catch {
        // Site bloqué ou inaccessible : on laisse la saisie manuelle
      } finally {
        if (!cancelled) {
          lastUrlRef.current = url;
          setLoading(false);
        }
      }
    }, delay);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      setLoading(false);
    };
  }, [link, delay]);

  const markAsFetched = useCallback((url) => {
    lastUrlRef.current = (url || "").trim() || null;
  }, []);

  return { loading, markAsFetched };
}

// Remplit uniquement les champs encore vides au moment de la réponse
export const fillIfEmpty = (setName, setPrice) => ({ title, price }) => {
  if (title) setName((prev) => (prev.trim() ? prev : title));
  if (typeof price === "number") {
    setPrice((prev) => (prev === "" || prev == null ? String(price) : prev));
  }
};
