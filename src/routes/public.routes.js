const express = require("express");
const PublicController = require("../controllers/PublicController");
const OrderController = require("../controllers/OrderController");
const authMiddleware = require("../middlewares/authMiddleware");

const router = express.Router();

// Lojas pÚblicas
router.get("/stores", PublicController.listStores);
router.get("/stores/search", PublicController.searchStores);
router.get("/stores/:id", PublicController.getStore);

// Produtos pÚblicos
router.get("/products", PublicController.listProducts);
router.get("/products/:id", PublicController.getProduct);

// Pedido feito pelo cliente autenticado
router.post("/orders", authMiddleware, OrderController.createPublic);
// Lista pedidos do cliente autenticado
router.get("/orders", authMiddleware, OrderController.listPublic);
// Detalhe do pedido do cliente autenticado
router.get("/orders/:id", authMiddleware, OrderController.detailPublic);

module.exports = router;
