const express = require("express");
const router = express.Router();

const authRoutes = require("./auth.routes");
const clientAuthRoutes = require("./clientAuth.routes");
const clientAddressRoutes = require("./clientAddress.routes");
const adminRoutes = require("./admin.routes");
const storeRoutes = require("./store.routes");
const publicRoutes = require("./public.routes");
const bannerRoutes = require("./banners.routes");
const storeSettingsRoutes = require("./storeSettings.routes");

const AuthController = require("../controllers/AuthController");
const authMiddleware = require("../middlewares/authMiddleware");

// Rotas de autenticaÇõÇœo (register, login)
router.use("/auth", authRoutes);
router.use("/auth/client", clientAuthRoutes);
router.use("/auth/client/addresses", clientAddressRoutes);

// Rotas do administrador
router.use("/admin", adminRoutes);

// Rotas da loja logada
router.use("/store", storeRoutes);
router.use("/store/settings", storeSettingsRoutes);
router.use("/app/settings", require("./appSettings.routes"));

// Rotas publicas para o app cliente
router.use("/public", publicRoutes);

// Banners (upload + listagem)
router.use("/banners", bannerRoutes);

// Dados do usuÇ­rio logado
router.get("/me", authMiddleware, AuthController.me);

module.exports = router;
