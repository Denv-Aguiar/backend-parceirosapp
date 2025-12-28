const express = require("express");
const ClientAuthController = require("../controllers/ClientAuthController");
const clientAuthMiddleware = require("../middlewares/clientAuthMiddleware");
const uploadClientImage = require("../middlewares/uploadClientImage");

const router = express.Router();

router.post("/register", ClientAuthController.register);
router.post("/login", ClientAuthController.login);
router.get("/me", clientAuthMiddleware, ClientAuthController.me);
router.post("/refresh", clientAuthMiddleware, ClientAuthController.refreshToken);
router.put(
  "/profile",
  clientAuthMiddleware,
  uploadClientImage.single("profile_image"),
  ClientAuthController.updateProfile
);

module.exports = router;
