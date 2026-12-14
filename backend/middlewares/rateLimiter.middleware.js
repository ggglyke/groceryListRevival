const { rateLimit } = require("express-rate-limit");

// Limiter général pour toutes les requêtes
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 2000, // Limite à 2000 requêtes par fenêtre par IP (usage normal intensif)
  message: "Trop de requêtes depuis cette IP, veuillez réessayer dans 15 minutes",
  standardHeaders: true, // Retourne les infos de rate limit dans les headers `RateLimit-*`
  legacyHeaders: false, // Désactive les headers `X-RateLimit-*`
});

// Limiter strict pour le login (protection brute force)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limite à 5 tentatives de login par IP
  message: "Trop de tentatives de connexion, veuillez réessayer dans 15 minutes",
  skipSuccessfulRequests: true, // Ne compte pas les requêtes réussies
  standardHeaders: true,
  legacyHeaders: false,
});

// Limiter pour le register (éviter spam d'inscriptions)
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 heure
  max: 10, // Limite à 10 inscriptions par heure par IP (permet usage familial/bureau)
  message: "Trop d'inscriptions depuis cette IP, veuillez réessayer dans 1 heure",
  standardHeaders: true,
  legacyHeaders: false,
});

// Limiter pour la demande de reset password (éviter le spam d'emails)
const forgotPasswordLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 heure
  max: 5, // Limite à 5 demandes par heure par IP
  message: "Trop de demandes de réinitialisation depuis cette IP, veuillez réessayer dans 1 heure",
  standardHeaders: true,
  legacyHeaders: false,
});

// Limiter pour le renvoi de l'email de vérification (éviter le spam d'emails)
const resendVerificationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 heure
  max: 5, // Limite à 5 demandes par heure par IP
  message: "Trop de demandes de renvoi depuis cette IP, veuillez réessayer dans 1 heure",
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  generalLimiter,
  loginLimiter,
  registerLimiter,
  forgotPasswordLimiter,
  resendVerificationLimiter,
};
