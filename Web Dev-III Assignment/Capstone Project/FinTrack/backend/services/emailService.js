const nodemailer = require("nodemailer");

const createTransporter = () => {
  const requiredSettings = [
    process.env.EMAIL_HOST,
    process.env.EMAIL_PORT,
    process.env.EMAIL_USER,
    process.env.EMAIL_PASS
  ];

  if (requiredSettings.some((value) => !value)) return null;

  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT),
    secure: process.env.EMAIL_SECURE === "true",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

const sendEmail = async ({ to, subject, text, html }) => {
  const transporter = createTransporter();

  if (!transporter) {
    console.warn("Email skipped: SMTP settings are not configured.");
    return { sent: false, reason: "Email settings are missing" };
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to,
      subject,
      text,
      html
    });
    console.log("Email sent successfully:", info.messageId);
    return { sent: true, messageId: info.messageId };
  } catch (error) {
    console.error("Email sending failed:", error.message);
    return { sent: false, reason: error.message };
  }
};

const verifyEmailConnection = async () => {
  const transporter = createTransporter();

  if (!transporter) {
    return { success: false, message: "SMTP settings are missing. Check backend/.env." };
  }

  try {
    await transporter.verify();
    return { success: true, message: "Gmail SMTP connection successful." };
  } catch (error) {
    console.error("SMTP verification failed:", error.message);
    return { success: false, message: error.message };
  }
};

module.exports = { sendEmail, verifyEmailConnection };
