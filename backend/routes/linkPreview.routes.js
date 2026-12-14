const { rateLimit } = require("express-rate-limit");
const { requireAuth } = require("../middlewares/auth.middleware.js");

// 20 aperçus par minute et par utilisateur
const linkPreviewLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  keyGenerator: (req) => `user:${req.userId}`,
  message: { success: false, message: "Trop de requêtes, réessayez dans une minute" },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = (app) => {
  const linkPreview = require("../controllers/linkPreview.controller.js");

  const router = require("express").Router();

  router.use(requireAuth);
  router.get("/", linkPreviewLimiter, linkPreview.preview);

  app.use("/api/link-preview", router);
};
