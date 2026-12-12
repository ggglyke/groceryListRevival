/**
 * Télécharge une page produit et en extrait le nom et le prix.
 *
 * Garde-fous : http(s) public uniquement, IP résolues vérifiées à chaque
 * connexion (redirections comprises), 3 redirections, 5 s, 2 Mo, HTML seulement.
 */
const axios = require("axios");
const dns = require("dns");
const http = require("http");
const https = require("https");
const { isPublicAddress, parsePublicHttpUrl } = require("../utils/ssrfGuard");
const { extractProductMetadata } = require("../utils/productMetadata");

const TIMEOUT_MS = 5000;
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 3;

class LinkPreviewError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = "LinkPreviewError";
    this.statusCode = statusCode;
  }
}

// Résolution DNS qui refuse toute adresse non publique
const safeLookup = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err);
    if (!addresses.length || addresses.some((a) => !isPublicAddress(a.address))) {
      return callback(new LinkPreviewError("Adresse non autorisée", 400));
    }
    if (options.all) return callback(null, addresses);
    return callback(null, addresses[0].address, addresses[0].family);
  });
};

const httpAgent = new http.Agent({ lookup: safeLookup });
const httpsAgent = new https.Agent({ lookup: safeLookup });

const decodeBody = (buffer, contentType) => {
  const head = buffer.subarray(0, 4096).toString("latin1");
  const charset =
    /charset=["']?([\w-]+)/i.exec(contentType || "")?.[1] ||
    /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1] ||
    "utf-8";
  try {
    return new TextDecoder(charset.toLowerCase()).decode(buffer);
  } catch {
    return new TextDecoder("utf-8").decode(buffer);
  }
};

/**
 * @param {string} rawUrl
 * @returns {Promise<{title: string|null, price: number|null}>}
 */
const fetchLinkPreview = async (rawUrl) => {
  const url = parsePublicHttpUrl(rawUrl);
  if (!url) throw new LinkPreviewError("URL invalide", 400);

  let response;
  try {
    response = await axios.get(url.href, {
      httpAgent,
      httpsAgent,
      proxy: false,
      timeout: TIMEOUT_MS,
      signal: AbortSignal.timeout(TIMEOUT_MS + 1000),
      maxRedirects: MAX_REDIRECTS,
      maxContentLength: MAX_BYTES,
      responseType: "arraybuffer",
      validateStatus: (status) => status >= 200 && status < 300,
      beforeRedirect: (options) => {
        const next = parsePublicHttpUrl(options.href);
        if (!next) throw new LinkPreviewError("Redirection non autorisée", 400);
      },
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
        "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.5",
      },
    });
  } catch (err) {
    if (err instanceof LinkPreviewError) throw err;
    if (err.cause instanceof LinkPreviewError) throw err.cause;
    console.warn(
      `[link-preview] ${url.hostname} : ${err.response ? `HTTP ${err.response.status}` : err.code || err.message}`
    );
    throw new LinkPreviewError("Page inaccessible", 502);
  }

  const contentType = String(response.headers["content-type"] || "");
  if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) {
    throw new LinkPreviewError("Le lien ne pointe pas vers une page web", 422);
  }

  const html = decodeBody(Buffer.from(response.data), contentType);
  return extractProductMetadata(html);
};

module.exports = { fetchLinkPreview, LinkPreviewError };
