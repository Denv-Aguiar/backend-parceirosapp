const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/authMiddleware");
const FinanceController = require("../controllers/FinanceController");

router.use(authMiddleware);

router.get("/summary", FinanceController.summary);
router.get("/transactions", FinanceController.transactions);

module.exports = router;
