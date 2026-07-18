const express = require("express");
const {
  getAllOrders,
  confirmPayment,
  rejectPayment,
} = require("../controllers/orderController");
const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");

const router = express.Router();

router.get("/orders", protect, admin, getAllOrders);
router.patch("/orders/:id/confirm-payment", protect, admin, confirmPayment);
router.patch("/orders/:id/reject-payment", protect, admin, rejectPayment);

module.exports = router;
