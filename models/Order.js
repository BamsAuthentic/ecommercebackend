const mongoose = require("mongoose");

const ORDER_STATUSES = [
  "en_attente_paiement",
  "paiement_signale",
  "payee",
  "en_preparation",
  "expediee",
  "annulee",
];

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "La commande doit contenir au moins un article",
      },
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    customerPhone: {
      type: String,
      required: [true, "Le numéro WhatsApp du client est requis"],
      trim: true,
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: "en_attente_paiement",
    },
    orderNumber: {
      type: String,
      unique: true,
    },
    paymentProofNote: {
      type: String,
      trim: true,
    },
    paymentMethod: {
      type: String,
      enum: ["orange_money", "wave", "free_money", "carte", ""],
      default: "",
    },
    paymentReference: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

orderSchema.pre("save", async function () {
  if (this.orderNumber) {
    return;
  }

  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");

  let orderNumber;
  let exists = true;

  while (exists) {
    const randomPart = Math.floor(1000 + Math.random() * 9000);
    orderNumber = `CMD-${datePart}-${randomPart}`;
    exists = await this.constructor.exists({ orderNumber });
  }

  this.orderNumber = orderNumber;
});

const PAYMENT_METHODS = [
  { id: "orange_money", label: "Orange Money" },
  { id: "wave", label: "Wave" },
  { id: "free_money", label: "Free Money" },
  { id: "carte", label: "Carte Visa" },
];

const Order = mongoose.model("Order", orderSchema);
Order.ORDER_STATUSES = ORDER_STATUSES;
Order.PAYMENT_METHODS = PAYMENT_METHODS;

module.exports = Order;
