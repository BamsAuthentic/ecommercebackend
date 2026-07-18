const Order = require("../models/Order");
const Product = require("../models/Product");
const sendEmail = require("../utils/sendEmail");

const formatFCFA = (amount) => `${new Intl.NumberFormat("fr-FR").format(amount)} FCFA`;

const PAYMENT_METHODS = {
  orange_money: { label: "Orange Money", icon: "📱" },
  wave: { label: "Wave", icon: "🌊" },
  free_money: { label: "Free Money", icon: "📲" },
  carte: { label: "Carte bancaire", icon: "💳" },
};

const buildWhatsappLink = (order) => {
  const rawNumber = process.env.WHATSAPP_BUSINESS_NUMBER;

  if (!rawNumber) {
    console.warn("WHATSAPP_BUSINESS_NUMBER n'est pas configuré dans le fichier .env");
    return null;
  }

  let whatsappNumber = rawNumber.replace(/[^\d]/g, "");
  if (whatsappNumber.startsWith("00")) {
    whatsappNumber = whatsappNumber.slice(2);
  }

  const itemsList = order.items
    .map((item) => `- ${item.quantity}x ${item.name} — ${formatFCFA(item.price * item.quantity)}`)
    .join("\n");

  const methodInfo = order.paymentMethod && PAYMENT_METHODS[order.paymentMethod]
    ? `\nMode de paiement : ${PAYMENT_METHODS[order.paymentMethod].icon} ${PAYMENT_METHODS[order.paymentMethod].label}`
    : "";

  const message = [
    `Bonjour Baby Essentials Hub, voici ma commande ${order.orderNumber} :`,
    "",
    itemsList,
    "",
    `Total : ${formatFCFA(order.totalAmount)}`,
    methodInfo,
    "",
    "Je vous envoie ma preuve de paiement pour valider la commande.",
    order.paymentReference ? `Référence de paiement : ${order.paymentReference}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
};

const createOrder = async (req, res) => {
  try {
    const { items, customerPhone, paymentProofNote, paymentMethod, paymentReference } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ message: "La commande doit contenir au moins un article" });
    }

    if (!customerPhone) {
      return res.status(400).json({ message: "Le numéro WhatsApp du client est requis" });
    }

    const orderItems = [];
    let totalAmount = 0;

    for (const item of items) {
      const product = await Product.findById(item.product);

      if (!product) {
        return res.status(404).json({ message: `Produit introuvable : ${item.product}` });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({
          message: `Stock insuffisant pour "${product.name}" (${product.stock} disponible(s))`,
        });
      }

      orderItems.push({
        product: product._id,
        name: product.name,
        quantity: item.quantity,
        price: product.price,
      });

      totalAmount += product.price * item.quantity;
    }

    for (const item of orderItems) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } });
    }

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      totalAmount,
      customerPhone,
      paymentProofNote,
      paymentMethod,
      paymentReference,
    });

    const whatsappLink = buildWhatsappLink(order);

    res.status(201).json({ order, whatsappLink });
  } catch (error) {
    if (error.kind === "ObjectId") {
      return res.status(400).json({ message: "Identifiant de produit invalide" });
    }
    res.status(500).json({ message: error.message });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate("user", "name email");

    if (!order) {
      return res.status(404).json({ message: "Commande introuvable" });
    }

    const isOwner = order.user._id.toString() === req.user._id.toString();

    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ message: "Accès non autorisé à cette commande" });
    }

    res.json(order);
  } catch (error) {
    if (error.kind === "ObjectId") {
      return res.status(404).json({ message: "Commande introuvable" });
    }
    res.status(500).json({ message: error.message });
  }
};

const getAllOrders = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status) {
      filter.status = req.query.status;
    }
    if (req.query.paymentMethod) {
      filter.paymentMethod = req.query.paymentMethod;
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(filter),
    ]);

    res.json({
      orders,
      page,
      pages: Math.ceil(total / limit) || 1,
      total,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const { status, paymentProofNote } = req.body;

    if (status && !Order.ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Statut invalide" });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: "Commande introuvable" });
    }

    if (status) {
      order.status = status;
    }

    if (paymentProofNote !== undefined) {
      order.paymentProofNote = paymentProofNote;
    }

    const updatedOrder = await order.save();

    res.json(updatedOrder);
  } catch (error) {
    if (error.kind === "ObjectId") {
      return res.status(404).json({ message: "Commande introuvable" });
    }
    res.status(500).json({ message: error.message });
  }
};

// ── Templates email ──────────────────────────────────

const buildConfirmationHtml = (order) => {
  const itemsRows = order.items
    .map(
      (item) =>
        `<tr style="border-bottom:1px solid #e2e8f0">
          <td style="padding:10px 0">${item.quantity}x ${item.name}</td>
          <td style="padding:10px 0;text-align:right">${formatFCFA(item.price * item.quantity)}</td>
        </tr>`
    )
    .join("");

  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;font-family:Segoe UI,system-ui,sans-serif;background:#f6f9ff">
  <table width="100%" cellpadding="0" cellspacing="0">
    <tr><td style="padding:40px 20px">
      <table align="center" width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 8px 24px rgba(30,58,138,0.1)">
        <tr><td style="background:#1e3a8a;padding:24px 32px;text-align:center">
          <h1 style="color:#fff;margin:0;font-size:1.3rem">✅ Paiement confirmé</h1>
        </td></tr>
        <tr><td style="padding:32px">
          <p style="margin:0 0 16px;color:#1e293b;font-size:1rem">Bonjour,</p>
          <p style="margin:0 0 16px;color:#1e293b;font-size:1rem">
            Votre commande <strong style="color:#2563eb">${order.orderNumber}</strong>
            a été confirmée et votre paiement a bien été reçu.
          </p>
          <p style="margin:0 0 24px;color:#1e293b;font-size:1rem">Merci de votre confiance ! Votre commande est en cours de préparation.</p>

          <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">
            <thead>
              <tr style="background:#eff6ff">
                <th style="padding:10px 12px;text-align:left;color:#1e3a8a;font-size:0.85rem">ARTICLE</th>
                <th style="padding:10px 12px;text-align:right;color:#1e3a8a;font-size:0.85rem">MONTANT</th>
              </tr>
            </thead>
            <tbody>${itemsRows}</tbody>
          </table>

          <hr style="border:none;border-top:2px solid #2563eb;margin:16px 0" />
          <p style="margin:0;font-size:1.1rem;font-weight:700;color:#1e293b;text-align:right">
            Total payé : ${formatFCFA(order.totalAmount)}
          </p>

          <p style="margin:32px 0 0;color:#64748b;font-size:0.9rem;text-align:center">
            Baby Essentials Hub — Tout ce dont bébé a besoin, sélectionné avec soin par des parents, pour des parents.
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
};

const buildRejectionHtml = (order, reason) => {
  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;font-family:Segoe UI,system-ui,sans-serif;background:#f6f9ff">
  <table width="100%" cellpadding="0" cellspacing="0">
    <tr><td style="padding:40px 20px">
      <table align="center" width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 8px 24px rgba(30,58,138,0.1)">
        <tr><td style="background:#dc2626;padding:24px 32px;text-align:center">
          <h1 style="color:#fff;margin:0;font-size:1.3rem">❌ Paiement non confirmé</h1>
        </td></tr>
        <tr><td style="padding:32px">
          <p style="margin:0 0 16px;color:#1e293b;font-size:1rem">Bonjour,</p>
          <p style="margin:0 0 16px;color:#1e293b;font-size:1rem">
            Nous n'avons pas pu vérifier le paiement de votre commande
            <strong style="color:#2563eb">${order.orderNumber}</strong>.
          </p>
          ${reason ? `<p style="margin:0 0 16px;color:#64748b;font-size:0.95rem">Motif : ${reason}</p>` : ""}
          <p style="margin:0 0 24px;color:#1e293b;font-size:1rem">
            Vous pouvez réessayer ou nous contacter pour toute question.
          </p>

          <table align="center" cellpadding="0" cellspacing="0">
            <tr>
              <td style="background:#2563eb;border-radius:999px;padding:12px 28px">
                <a href="${process.env.CLIENT_URL || ""}/panier" style="color:#fff;text-decoration:none;font-weight:600;font-size:0.95rem">
                  Réessayer le paiement
                </a>
              </td>
            </tr>
          </table>

          <p style="margin:24px 0 0;color:#64748b;font-size:0.9rem;text-align:center">
            Contact : <a href="mailto:nbamandji@gmail.com" style="color:#2563eb">nbamandji@gmail.com</a>
          </p>

          <p style="margin:32px 0 0;color:#64748b;font-size:0.9rem;text-align:center">
            Baby Essentials Hub — Tout ce dont bébé a besoin, sélectionné avec soin par des parents, pour des parents.
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
};

// ── Controllers ──────────────────────────────────────

const confirmPayment = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate("user", "name email");

    if (!order) {
      return res.status(404).json({ message: "Commande introuvable" });
    }

    if (order.status === "payee") {
      return res.status(400).json({ message: "Le paiement est déjà confirmé" });
    }

    order.status = "payee";
    const updatedOrder = await order.save();

    // Envoi d'email — ne bloque jamais la confirmation
    if (order.user?.email) {
      sendEmail({
        to: order.user.email,
        subject: `Votre commande ${order.orderNumber} est confirmée !`,
        html: buildConfirmationHtml(updatedOrder),
      });
    }

    res.json(updatedOrder);
  } catch (error) {
    if (error.kind === "ObjectId") {
      return res.status(404).json({ message: "Commande introuvable" });
    }
    res.status(500).json({ message: error.message });
  }
};

const rejectPayment = async (req, res) => {
  try {
    const { reason } = req.body;

    const order = await Order.findById(req.params.id).populate("user", "name email");

    if (!order) {
      return res.status(404).json({ message: "Commande introuvable" });
    }

    if (order.status === "payee") {
      return res.status(400).json({ message: "Le paiement est déjà confirmé, impossible de rejeter" });
    }

    order.status = "en_attente_paiement";
    order.paymentProofNote = reason || "Paiement non vérifié par l'équipe. Veuillez renvoyer une preuve valide.";
    const updatedOrder = await order.save();

    // Envoi d'email — ne bloque jamais le rejet
    if (order.user?.email) {
      sendEmail({
        to: order.user.email,
        subject: `Paiement non confirmé — ${order.orderNumber}`,
        html: buildRejectionHtml(updatedOrder, reason),
      });
    }

    res.json(updatedOrder);
  } catch (error) {
    if (error.kind === "ObjectId") {
      return res.status(404).json({ message: "Commande introuvable" });
    }
    res.status(500).json({ message: error.message });
  }
};

const signalPayment = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: "Commande introuvable" });
    }

    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Vous n'êtes pas le propriétaire de cette commande" });
    }

    if (order.status !== "en_attente_paiement") {
      return res.status(400).json({
        message: `Impossible de signaler le paiement. Statut actuel : "${order.status}"`,
      });
    }

    order.status = "paiement_signale";
    const updatedOrder = await order.save();

    res.json(updatedOrder);
  } catch (error) {
    if (error.kind === "ObjectId") {
      return res.status(404).json({ message: "Commande introuvable" });
    }
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  confirmPayment,
  rejectPayment,
  signalPayment,
};
