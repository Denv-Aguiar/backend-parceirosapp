const express = require("express");
const router = express.Router();

const PublicPharmacyController = require("../controllers/PublicPharmacyController");

// ============================================================
// ROTAS PÚBLICAS DE FARMÁCIA (SEM AUTENTICAÇÃO)
// ============================================================

// Listar produtos públicos (para clientes)
// Query params: store_id, category_id, limit, page
router.get("/products", PublicPharmacyController.listPublicProducts);

// Listar produtos em destaque (para home do app cliente)
// Query params: limit
router.get("/products/featured", PublicPharmacyController.listFeaturedProducts);

// Listar categorias públicas
// Query params: store_id
router.get("/categories", PublicPharmacyController.listPublicCategories);

// Buscar detalhes de um produto específico
router.get("/products/:id", PublicPharmacyController.getProductDetails);

module.exports = router;
