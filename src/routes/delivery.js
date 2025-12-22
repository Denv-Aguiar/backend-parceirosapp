const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/authMiddleware");
const DeliveryController = require("../controllers/DeliveryController");
const upload = require("../config/multer");

router.use(authMiddleware);

router.get("/", DeliveryController.list);
router.post("/", upload.single("photo"), DeliveryController.create);
router.get("/:id", DeliveryController.detail);
router.put("/:id", upload.single("photo"), DeliveryController.update);
router.delete("/:id", DeliveryController.remove);
router.get("/:id/history", DeliveryController.history);
router.put("/:id/status", DeliveryController.updateStatus);

module.exports = router;
