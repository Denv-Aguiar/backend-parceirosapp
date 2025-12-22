const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/authMiddleware");
const OrderController = require("../controllers/OrderController");

router.use(authMiddleware);

// Cria pedido
router.post("/", OrderController.create);

// Lista pedidos da loja logada com filtros
router.get("/", OrderController.list);

// Detalhe do pedido (itens + timeline)
router.get("/:id", OrderController.detail);

// Atualiza status do pedido
router.patch("/:id/status", OrderController.updateStatus);

module.exports = router;
