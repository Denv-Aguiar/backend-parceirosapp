const express = require("express");
const router = express.Router();

const authMiddleware = require("../middlewares/authMiddleware");
const PharmacyCategoryController = require("../controllers/PharmacyCategoryController");
const PharmacyProductController = require("../controllers/PharmacyProductController");
const uploadPharmacy = require("../config/multerPharmacy");

// ============================================================
// TODAS AS ROTAS PROTEGIDAS POR AUTENTICAÇÃO
// ============================================================
router.use(authMiddleware);

// ============================================================
// ROTAS DE CATEGORIAS DE FARMÁCIA
// ============================================================

// Listar categorias de uma loja
router.get(
  "/categories/store/:store_id",
  PharmacyCategoryController.listByStore
);

// Criar categoria
router.post("/categories", PharmacyCategoryController.create);

// Atualizar categoria
router.put("/categories/:id", PharmacyCategoryController.update);

// Deletar categoria
router.delete("/categories/:id", PharmacyCategoryController.delete);

// ============================================================
// ROTAS DE PRODUTOS DE FARMÁCIA
// ============================================================

// Listar produtos de uma loja (com filtros e paginação)
router.get("/products/store/:store_id", PharmacyProductController.listByStore);

// Listar apenas medicamentos (com receita/controlados)
router.get("/products/medications", PharmacyProductController.listMedications);

// Listar produtos de uma categoria específica
router.get(
  "/products/category/:category_id",
  PharmacyProductController.listByCategory
);

// Buscar produto por ID
router.get("/products/:id", PharmacyProductController.getById);

// Criar produto (com upload de imagem)
router.post(
  "/products",
  uploadPharmacy.single("image"),
  PharmacyProductController.create
);

// Atualizar produto (com upload de imagem)
router.put(
  "/products/:id",
  uploadPharmacy.single("image"),
  PharmacyProductController.update
);

// Deletar produto
router.delete("/products/:id", PharmacyProductController.delete);

// Alternar disponibilidade do produto
router.patch(
  "/products/:id/toggle-availability",
  PharmacyProductController.toggleAvailability
);

// Atualizar estoque do produto
router.patch(
  "/products/:id/update-stock",
  PharmacyProductController.updateStock
);

module.exports = router;
