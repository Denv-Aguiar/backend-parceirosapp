const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/authMiddleware");
const StoreController = require("../controllers/StoreController");

// Todas as rotas requerem token
router.use(authMiddleware);

// Dados da loja logada
router.get("/me", StoreController.me);

// Atualiza status (abrir/fechar)
router.patch("/status", StoreController.updateStatus);

module.exports = router;
