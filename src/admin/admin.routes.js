const express = require("express");
const router = express.Router();

// Controller de Aprovação
const AdminApprovalController = require("./controllers/AdminApprovalController");

// ======================================
// CADASTROS PENDENTES
// ======================================
router.get("/cadastros/pendentes", AdminApprovalController.listarPendentes);



// ======================================
// APROVAR CADASTRO
// ======================================
router.post("/cadastros/aprovar/:id", AdminApprovalController.aprovar);

// ======================================
// REPROVAR CADASTRO
// ======================================
router.post("/cadastros/reprovar/:id", AdminApprovalController.reprovar);

// ======================================
// DETALHES DO CADASTRO
// ======================================
router.get("/cadastros/detalhes/:id", AdminApprovalController.detalhes);

module.exports = router;
