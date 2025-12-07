const express = require("express");
const router = express.Router();

const AdminController = require("../controllers/AdminController");

// 🔥 Caminhos corretos agora:
const AdminApprovalController = require("../admin/controllers/AdminApprovalController");
const AdminStoresController = require("../admin/controllers/AdminStoresController");

const authAdmin = require("../middlewares/authAdmin");

// ================================
// LOGIN ADMIN
// ================================
router.post("/login", AdminController.login);

// ================================
// ROTA TESTE ADMIN
// ================================
router.get("/me", authAdmin, async (req, res) => {
  return res.json({
    ok: true,
    adminId: req.adminId,
  });
});

// ================================
// CADASTROS PENDENTES
// ================================
router.get("/pendentes", authAdmin, AdminApprovalController.listarPendentes);
router.put("/aprovar/:id", authAdmin, AdminApprovalController.aprovar);
router.put("/reprovar/:id", authAdmin, AdminApprovalController.reprovar);
router.get("/detalhes/:id", authAdmin, AdminApprovalController.detalhes);

// ================================
// LOJAS APROVADAS
// ================================
router.get("/lojas", authAdmin, AdminStoresController.listarLojas);

module.exports = router;
