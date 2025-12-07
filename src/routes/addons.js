const express = require("express");
const router = express.Router();

const AddonGroupController = require("../controllers/AddonGroupController");
const AddonItemController = require("../controllers/AddonItemController");
const upload = require("../config/multer");

// Grupos
router.post("/groups", AddonGroupController.create);
router.get("/groups/:store_id", AddonGroupController.listByStore);
router.put("/groups/:id", AddonGroupController.update);
router.delete("/groups/:id", AddonGroupController.delete);

// Itens (com upload opcional de imagem)
router.post("/items", upload.single("image"), AddonItemController.create);
router.get("/items/:group_id", AddonItemController.list);
router.put("/items/:id", upload.single("image"), AddonItemController.update);
router.delete("/items/:id", AddonItemController.delete);

module.exports = router;
