const express = require("express");
const router = express.Router();

const authRoutes = require("./auth.routes");
const adminRoutes = require("./admin.routes");
const storeRoutes = require("./store.routes");

const AuthController = require("../controllers/AuthController");
const authMiddleware = require("../middlewares/authMiddleware");

// Rotas de autenticaÇõÇœo (register, login)
router.use("/auth", authRoutes);

// Rotas do administrador
router.use("/admin", adminRoutes);

// Rotas da loja logada
router.use("/store", storeRoutes);

// Dados do usuÇ­rio logado
router.get("/me", authMiddleware, AuthController.me);

module.exports = router;
