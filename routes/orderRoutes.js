const express = require("express");
const Order = require("../models/Order");
const {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  confirmPayment,
  rejectPayment,
  signalPayment,
} = require("../controllers/orderController");
const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");

const router = express.Router();

router.get("/payment-methods", (req, res) => {
  res.json(Order.PAYMENT_METHODS);
});

router.post("/", protect, createOrder);
router.get("/my", protect, getMyOrders);
router.get("/", protect, admin, getAllOrders);
router.get("/:id", protect, getOrderById);
router.put("/:id/status", protect, admin, updateOrderStatus);
router.patch("/:id/confirm-payment", protect, admin, confirmPayment);
router.patch("/:id/reject-payment", protect, admin, rejectPayment);
router.patch("/:id/signal-payment", protect, signalPayment);

module.exports = router;
