const express = require("express");
const ClientAuthController = require("../controllers/ClientAuthController");
const authMiddleware = require("../middlewares/authMiddleware");
const uploadClientImage = require("../middlewares/uploadClientImage");

const router = express.Router();

router.post("/register", ClientAuthController.register);
router.post("/login", ClientAuthController.login);
router.put(
  "/profile",
  authMiddleware,
  uploadClientImage.single("profile_image"),
  ClientAuthController.updateProfile
);

module.exports = router;
