const express = require("express");
const AuthController = require("../controllers/AuthController");

const router = express.Router();

// ROTAS DE AUTENTICAÇÃO
router.post("/register", AuthController.register);
router.post("/login", AuthController.login);

module.exports = router;
