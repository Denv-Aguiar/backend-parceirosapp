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
const pharmacyRoutes = require("./pharmacy.routes");
const publicPharmacyRoutes = require("./public.pharmacy.routes");
const serviceRoutes = require("./service.routes");
const publicServiceRoutes = require("./public.service.routes");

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

// Rotas públicas de farmácia (para clientes verem produtos)
router.use("/public/pharmacy", publicPharmacyRoutes);

// Banners (upload + listagem)
router.use("/banners", bannerRoutes);

// Rotas de farmácia (categorias e produtos específicos - protegidas)
router.use("/pharmacy", pharmacyRoutes);

// Rotas de serviços/agendamentos (painel parceiro - protegidas)
router.use("/services", authMiddleware, serviceRoutes);

// Rotas públicas de serviços/agendamentos (para clientes)
router.use("/public/services", publicServiceRoutes);

// Dados do usuÇ­rio logado
router.get("/me", authMiddleware, AuthController.me);

module.exports = router;
