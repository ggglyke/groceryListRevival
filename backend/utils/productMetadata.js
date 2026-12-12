/**
 * Extraction du nom et du prix d'un produit depuis le HTML d'une page.
 *
 * Sources, par ordre de priorité :
 *   1. JSON-LD schema.org Product
 *   2. Microdonnées schema.org (itemprop)
 *   3. Open Graph (og:title, product:price:amount)
 *   4. <title> (nom uniquement)
 *
 * Un prix n'est retenu que s'il est en euros ou sans devise indiquée.
 */

const MAX_TITLE_LENGTH = 200;

const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  euro: "€",
};

const decodeEntities = (str) =>
  str.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      try {
        return String.fromCodePoint(n);
      } catch {
        return match;
      }
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? match;
  });

const cleanText = (value) => {
  if (typeof value !== "string") return null;
  const text = decodeEntities(value.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return null;
  return text.length > MAX_TITLE_LENGTH ? `${text.slice(0, MAX_TITLE_LENGTH - 1)}…` : text;
};

/**
 * Convertit un prix ("12,99", "1 234,56 €", "1,234.56", 7) en nombre, ou null.
 */
const parsePrice = (value) => {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) / 100 : null;
  }
  if (typeof value !== "string") return null;

  const raw = value.trim();
  if (raw.startsWith("-")) return null;

  let s = raw.replace(/[^\d.,]/g, "");
  if (!/\d/.test(s)) return null;

  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  if (lastComma !== -1 && lastDot !== -1) {
    // Le dernier séparateur est le séparateur décimal
    const decimalSep = lastComma > lastDot ? "," : ".";
    const thousandsSep = decimalSep === "," ? "." : ",";
    s = s.split(thousandsSep).join("").replace(decimalSep, ".");
  } else if (lastComma !== -1) {
    s = s.match(/,/g).length > 1 ? s.split(",").join("") : s.replace(",", ".");
  } else if (lastDot !== -1 && s.match(/\./g).length > 1) {
    s = s.split(".").join("");
  }

  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
};

const isAcceptedCurrency = (currency) =>
  currency == null || currency === "" || String(currency).trim().toUpperCase() === "EUR";

const priceIfEuro = (price, currency) => (isAcceptedCurrency(currency) ? parsePrice(price) : null);

// ---------- JSON-LD ----------

const hasProductType = (node) => {
  const types = Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]];
  return types.some((t) => typeof t === "string" && /(^|[/:])(Product|ProductGroup)$/.test(t));
};

const findProductNodes = (node, found = [], depth = 0) => {
  if (!node || typeof node !== "object" || depth > 10) return found;
  if (Array.isArray(node)) {
    node.forEach((child) => findProductNodes(child, found, depth + 1));
    return found;
  }
  if (hasProductType(node)) found.push(node);
  for (const value of Object.values(node)) {
    if (value && typeof value === "object") findProductNodes(value, found, depth + 1);
  }
  return found;
};

const priceFromOffers = (offers) => {
  const list = Array.isArray(offers) ? offers : [offers];
  for (const offer of list) {
    if (!offer || typeof offer !== "object") continue;
    const spec = Array.isArray(offer.priceSpecification)
      ? offer.priceSpecification[0]
      : offer.priceSpecification;
    const candidates = [
      [offer.price, offer.priceCurrency],
      [offer.lowPrice, offer.priceCurrency],
      [spec?.price, spec?.priceCurrency ?? offer.priceCurrency],
    ];
    for (const [price, currency] of candidates) {
      if (price == null) continue;
      const parsed = priceIfEuro(price, currency);
      if (parsed !== null) return parsed;
    }
    if (offer.offers) {
      const nested = priceFromOffers(offer.offers);
      if (nested !== null) return nested;
    }
  }
  return null;
};

const fromJsonLd = (html) => {
  const result = { title: null, price: null };
  const re = /<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = re.exec(html))) {
    let data;
    try {
      data = JSON.parse(match[1].trim());
    } catch {
      continue;
    }
    for (const product of findProductNodes(data)) {
      if (!result.title) result.title = cleanText(product.name);
      if (result.price === null && product.offers) result.price = priceFromOffers(product.offers);
      if (result.title && result.price !== null) return result;
    }
  }
  return result;
};

// ---------- Microdonnées ----------

const ATTR_RE = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;

const parseAttributes = (tag) => {
  const attrs = {};
  let m;
  ATTR_RE.lastIndex = 0;
  while ((m = ATTR_RE.exec(tag))) {
    attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? "";
  }
  return attrs;
};

// Valeur d'un itemprop : attribut content, sinon texte de l'élément
const itempropValue = (html, prop) => {
  const re = new RegExp(`<(\\w+)\\b([^>]*\\bitemprop\\s*=\\s*["']?${prop}["']?[^>]*)>`, "i");
  const m = re.exec(html);
  if (!m) return null;
  const attrs = parseAttributes(m[2]);
  if (attrs.content != null) return attrs.content;
  const rest = html.slice(m.index + m[0].length);
  const close = rest.search(new RegExp(`</${m[1]}\\s*>`, "i"));
  return close === -1 ? null : rest.slice(0, close);
};

const fromMicrodata = (html) => {
  if (!/itemtype\s*=\s*["']?https?:\/\/schema\.org\/Product/i.test(html)) {
    return { title: null, price: null };
  }
  const currency = itempropValue(html, "priceCurrency");
  const rawPrice = itempropValue(html, "price");
  return {
    title: cleanText(itempropValue(html, "name")),
    price: rawPrice == null ? null : priceIfEuro(decodeEntities(rawPrice.replace(/<[^>]*>/g, "")), currency),
  };
};

// ---------- Open Graph ----------

const fromOpenGraph = (html) => {
  const meta = {};
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = parseAttributes(tag);
    const key = (attrs.property || attrs.name || "").toLowerCase();
    if (key && attrs.content != null && !(key in meta)) meta[key] = attrs.content;
  }
  const amount = meta["product:price:amount"] ?? meta["og:price:amount"];
  const currency = meta["product:price:currency"] ?? meta["og:price:currency"];
  return {
    title: cleanText(meta["og:title"]),
    price: amount == null ? null : priceIfEuro(decodeEntities(amount), currency),
  };
};

// ---------- <title> ----------

const fromTitleTag = (html) => {
  const m = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return { title: m ? cleanText(m[1]) : null, price: null };
};

const extractProductMetadata = (html) => {
  const result = { title: null, price: null };
  if (typeof html !== "string" || !html) return result;

  for (const source of [fromJsonLd, fromMicrodata, fromOpenGraph, fromTitleTag]) {
    const found = source(html);
    if (!result.title && found.title) result.title = found.title;
    if (result.price === null && found.price !== null) result.price = found.price;
    if (result.title && result.price !== null) break;
  }
  return result;
};

module.exports = { extractProductMetadata, parsePrice };
