const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/authMiddleware");
const StoreController = require("../controllers/StoreController");
const uploadStoreImages = require("../middlewares/uploadStoreImages");
const storeContext = require("../middlewares/storeContext");

// Todas as rotas requerem token
router.use(authMiddleware);

// Dados da loja logada
router.get("/me", StoreController.me);

// Atualiza status (abrir/fechar)
router.patch("/status", StoreController.updateStatus);

// Atualiza perfil (texto + imagens)
router.put(
  "/profile",
  storeContext,
  uploadStoreImages.fields([
    { name: "profile_image", maxCount: 1 },
    { name: "cover_image", maxCount: 1 },
  ]),
  StoreController.updateProfile
);

module.exports = router;
