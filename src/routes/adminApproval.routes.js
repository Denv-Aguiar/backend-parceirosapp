const express = require("express");
const router = express.Router();

const AdminApprovalController = require("../admin/controllers/AdminApprovalController");
const authAdmin = require("../middlewares/authAdmin");

// LISTAR USUÁRIOS E LOJAS PENDENTES
router.get("/pendentes", authAdmin, AdminApprovalController.listarPendentes);

// APROVAR USUÁRIO / LOJA
router.put("/aprovar/:id", authAdmin, AdminApprovalController.aprovar);

// REPROVAR USUÁRIO / LOJA
router.put("/rejeitar/:id", authAdmin, AdminApprovalController.reprovar);

module.exports = router;
