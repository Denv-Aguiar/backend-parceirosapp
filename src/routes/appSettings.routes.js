const express = require("express");
const authMiddleware = require("../middlewares/authMiddleware");
const AppSettingsController = require("../controllers/AppSettingsController");

const router = express.Router();

// Apenas administradores devem poder alterar; aqui usamos auth simples (mesmo token admin)
router.use(authMiddleware);

router.get("/", AppSettingsController.get);
router.put("/", AppSettingsController.update);

module.exports = router;
