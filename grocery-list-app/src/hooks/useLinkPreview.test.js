import { act, renderHook } from "@testing-library/react";
import { useState } from "react";
import useLinkPreview, { fillIfEmpty } from "./useLinkPreview";
import LinkPreviewService from "../services/linkPreview.service";

jest.mock("../services/linkPreview.service", () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));

const URL_A = "https://boutique.fr/produit-a";

const setup = (initial) =>
  renderHook(
    ({ link }) => {
      const [name, setName] = useState(initial.name);
      const [price, setPrice] = useState(initial.price);
      const preview = useLinkPreview(link, fillIfEmpty(setName, setPrice));
      return { name, setName, price, ...preview };
    },
    { initialProps: { link: "" } }
  );

const flush = async () => {
  await act(async () => {
    jest.advanceTimersByTime(600);
  });
  await act(async () => {});
};

beforeEach(() => {
  jest.useFakeTimers();
  LinkPreviewService.get.mockReset();
  LinkPreviewService.get.mockResolvedValue({
    data: { data: { title: "Lampe", price: 19.99 } },
  });
});

afterEach(() => jest.useRealTimers());

test("remplit nom et prix quand ils sont vides", async () => {
  const { result, rerender } = setup({ name: "", price: "" });
  rerender({ link: URL_A });
  await flush();
  expect(LinkPreviewService.get).toHaveBeenCalledWith(URL_A);
  expect(result.current.name).toBe("Lampe");
  expect(result.current.price).toBe("19.99");
  expect(result.current.loading).toBe(false);
});

test("ne remplace pas un champ déjà rempli", async () => {
  const { result, rerender } = setup({ name: "Ma lampe", price: "" });
  rerender({ link: URL_A });
  await flush();
  expect(result.current.name).toBe("Ma lampe");
  expect(result.current.price).toBe("19.99");
});

test("ne fait rien pour un lien invalide ni pour un lien déjà connu", async () => {
  const { result, rerender } = setup({ name: "", price: "" });
  rerender({ link: "boutique.fr/sans-protocole" });
  await flush();
  act(() => result.current.markAsFetched(URL_A));
  rerender({ link: URL_A });
  await flush();
  expect(LinkPreviewService.get).not.toHaveBeenCalled();
});

test("un échec laisse les champs intacts", async () => {
  LinkPreviewService.get.mockRejectedValue(new Error("502"));
  const { result, rerender } = setup({ name: "", price: "" });
  rerender({ link: URL_A });
  await flush();
  expect(result.current.name).toBe("");
  expect(result.current.loading).toBe(false);
});
