const express = require("express");
const authMiddleware = require("../middlewares/authMiddleware");
const StoreSettingsController = require("../controllers/StoreSettingsController");

const router = express.Router();

// Protege todas as rotas
router.use(authMiddleware);

router.get("/", StoreSettingsController.get);
router.put("/", StoreSettingsController.update);

module.exports = router;
