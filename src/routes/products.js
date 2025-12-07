const express = require("express");
const router = express.Router();

const ProductController = require("../controllers/ProductController");
const upload = require("../config/multer");

/* ======================================
   CRIAR PRODUTO
   (com upload de imagem opcional)
====================================== */
router.post("/", upload.single("image"), ProductController.create);

/* ======================================
   LISTAR PRODUTOS POR LOJA
====================================== */
router.get("/store/:store_id", ProductController.listByStore);

/* ======================================
   LISTAR PRODUTOS POR CATEGORIA
====================================== */
router.get("/category/:category_id", ProductController.listByCategory);

/* ======================================
   BUSCAR PRODUTO POR ID (para edição)
====================================== */
router.get("/:id", ProductController.getOne);

/* ======================================
   ATUALIZAR PRODUTO
   (PUT com upload de imagem opcional)
====================================== */
router.put("/:id", upload.single("image"), ProductController.update);

/* ======================================
   REMOVER PRODUTO (soft delete)
====================================== */
router.delete("/:id", ProductController.delete);

module.exports = router;
