const express = require("express");
const BannerController = require("../controllers/BannerController");
const uploadBannerPromo = require("../middlewares/uploadBannerPromo");
const authMiddleware = require("../middlewares/authMiddleware");

const router = express.Router();

// Lista banners promocionais (publico para o app)
router.get("/promo", BannerController.listPromo);

// Upload de banner promocional (restrito - requer token)
router.post(
  "/promo",
  authMiddleware,
  uploadBannerPromo.single("banner"),
  BannerController.uploadPromo
);

module.exports = router;
