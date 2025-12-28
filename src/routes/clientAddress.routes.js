const express = require("express");
const ClientAddressController = require("../controllers/ClientAddressController");
const authMiddleware = require("../middlewares/authMiddleware");

const router = express.Router();

// Todas as rotas requerem autenticação
router.use(authMiddleware);

router.get("/", ClientAddressController.list);
router.post("/", ClientAddressController.create);
router.put("/:id", ClientAddressController.update);
router.delete("/:id", ClientAddressController.delete);
router.patch("/:id/default", ClientAddressController.setDefault);

module.exports = router;




