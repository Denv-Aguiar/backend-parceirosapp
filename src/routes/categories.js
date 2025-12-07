const express = require("express");
const router = express.Router();

const CategoryController = require("../controllers/CategoryController");

// Criar categoria
router.post("/", CategoryController.create);

// Listar categorias por loja
router.get("/store/:store_id", CategoryController.listByStore);
router.get("/:store_id", CategoryController.listByStore); // compatibilidade

// Atualizar categoria
router.put("/:id", CategoryController.update);

// Desativar categoria
router.delete("/:id", CategoryController.delete);

module.exports = router;
