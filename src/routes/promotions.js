const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/authMiddleware");
const PromotionController = require("../controllers/PromotionController");

router.use(authMiddleware);

router.get("/store/:store_id", PromotionController.listByStore);
router.post("/", PromotionController.create);
router.put("/:id", PromotionController.update);
router.patch("/:id/status", PromotionController.toggleStatus);
router.delete("/:id", PromotionController.remove);

module.exports = router;
