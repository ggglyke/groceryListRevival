const { fetchLinkPreview, LinkPreviewError } = require("../services/linkPreview.service");
const { handleError, handleSuccess } = require("../utils/errorHandler");

// GET /api/link-preview?url=...
exports.preview = async (req, res) => {
  const url = typeof req.query.url === "string" ? req.query.url : "";
  if (!url || url.length > 2048) {
    return res.status(400).json({ success: false, message: "URL invalide" });
  }

  try {
    const data = await fetchLinkPreview(url);
    return handleSuccess(res, data, "Aperçu du lien récupéré");
  } catch (err) {
    if (err instanceof LinkPreviewError) {
      console.warn(`[link-preview] ${err.message}`);
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    return handleError(err, res, "Récupération de l'aperçu du lien");
  }
};
