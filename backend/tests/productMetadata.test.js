const test = require("node:test");
const assert = require("node:assert/strict");
const { extractProductMetadata, parsePrice } = require("../utils/productMetadata");

test("JSON-LD Product avec offers objet", () => {
  const html = `<html><head><title>Boutique</title>
    <script type="application/ld+json">
      {"@context":"https://schema.org","@type":"Product","name":"Perceuse &amp; visseuse",
       "offers":{"@type":"Offer","price":"89.90","priceCurrency":"EUR"}}
    </script></head></html>`;
  assert.deepEqual(extractProductMetadata(html), { title: "Perceuse & visseuse", price: 89.9 });
});

test("JSON-LD dans un @graph avec offers tableau et AggregateOffer", () => {
  const html = `<script type="application/ld+json">
    {"@graph":[{"@type":"WebPage","name":"Page"},
      {"@type":["Product"],"name":"Lampe",
       "offers":[{"@type":"AggregateOffer","lowPrice":"19,99","priceCurrency":"EUR"}]}]}
  </script>`;
  assert.deepEqual(extractProductMetadata(html), { title: "Lampe", price: 19.99 });
});

test("JSON-LD dans un tableau racine, un bloc invalide est ignoré", () => {
  const html = `<script type="application/ld+json">{ cassé </script>
    <script type="application/ld+json">[{"@type":"Product","name":"Tapis","offers":{"price":45}}]</script>`;
  assert.deepEqual(extractProductMetadata(html), { title: "Tapis", price: 45 });
});

test("Prix dans une autre devise ignoré", () => {
  const html = `<script type="application/ld+json">
    {"@type":"Product","name":"Gadget","offers":{"price":"10","priceCurrency":"USD"}}</script>`;
  assert.deepEqual(extractProductMetadata(html), { title: "Gadget", price: null });
});

test("Microdonnées itemprop", () => {
  const html = `<div itemscope itemtype="https://schema.org/Product">
    <h1 itemprop="name">Chaise pliante</h1>
    <span itemprop="price" content="24.50">24,50 €</span>
    <meta itemprop="priceCurrency" content="EUR"></div>`;
  assert.deepEqual(extractProductMetadata(html), { title: "Chaise pliante", price: 24.5 });
});

test("Open Graph", () => {
  const html = `<meta property="og:title" content="Table basse" />
    <meta property="product:price:amount" content="129.00" />
    <meta property="product:price:currency" content="EUR" />`;
  assert.deepEqual(extractProductMetadata(html), { title: "Table basse", price: 129 });
});

test("Repli sur <title> pour le nom seulement", () => {
  const html = `<html><head><title>  Coussin   bleu | Ma Boutique </title></head></html>`;
  assert.deepEqual(extractProductMetadata(html), { title: "Coussin bleu | Ma Boutique", price: null });
});

test("Page sans données", () => {
  assert.deepEqual(extractProductMetadata("<html><body>rien</body></html>"), {
    title: null,
    price: null,
  });
});

test("Sources combinées : nom JSON-LD, prix Open Graph", () => {
  const html = `<script type="application/ld+json">{"@type":"Product","name":"Vase"}</script>
    <meta content="15.5" property="product:price:amount">`;
  assert.deepEqual(extractProductMetadata(html), { title: "Vase", price: 15.5 });
});

test("parsePrice gère les formats courants", () => {
  assert.equal(parsePrice("12,99"), 12.99);
  assert.equal(parsePrice("1 234,56 €"), 1234.56);
  assert.equal(parsePrice("1,234.56"), 1234.56);
  assert.equal(parsePrice("1.234,56"), 1234.56);
  assert.equal(parsePrice(7), 7);
  assert.equal(parsePrice("gratuit"), null);
  assert.equal(parsePrice("-3"), null);
});
