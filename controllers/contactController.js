const ContactMessage = require("../models/ContactMessage");
const sendEmail = require("../utils/sendEmail");

const submitContact = async (req, res) => {
  try {
    const { name, email, message } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({ message: "Merci de renseigner tous les champs" });
    }

    const contactMessage = await ContactMessage.create({ name, email, message });

    sendEmail({
      to: process.env.EMAIL_FROM,
      subject: `Nouveau message de contact — ${name}`,
      html: `
        <h2>Nouveau message de contact</h2>
        <p><strong>Nom :</strong> ${name}</p>
        <p><strong>Email :</strong> ${email}</p>
        <p><strong>Message :</strong></p>
        <blockquote style="background:#f5f5f5;padding:16px;border-left:4px solid #2563eb">${message}</blockquote>
      `,
    });

    res.status(201).json({ message: "Message envoyé avec succès" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMessages = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [messages, total] = await Promise.all([
      ContactMessage.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
      ContactMessage.countDocuments(),
    ]);

    res.json({ messages, page, pages: Math.ceil(total / limit) || 1, total });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { submitContact, getMessages };
