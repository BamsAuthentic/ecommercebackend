const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT) || 587,
  secure: process.env.EMAIL_SECURE === "true",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendEmail = async ({ to, subject, html }) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn("EMAIL_USER / EMAIL_PASS non configurés — email ignoré");
    return;
  }

  try {
    await transporter.sendMail({
      from: `"Baby Essentials Hub" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
    console.log(`Email envoyé à ${to} — ${subject}`);
  } catch (error) {
    console.error(`Échec d'envoi d'email à ${to}:`, error.message);
  }
};

module.exports = sendEmail;
