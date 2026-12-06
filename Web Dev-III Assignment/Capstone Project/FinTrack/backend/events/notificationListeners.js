const appEvents = require("./appEvents");
const User = require("../models/User");
const Notification = require("../models/Notification");
const { sendEmail } = require("../services/emailService");

appEvents.on("transaction.created", async ({ userId, transaction, io }) => {
  try {
    const user = await User.findById(userId).select("name email preferences");
    if (!user) return;

    const notificationSettings = user.preferences?.notifications || {};
    if (notificationSettings.transactions !== false && notificationSettings.inApp !== false) {
      const notification = await Notification.create({
        userId,
        title: transaction.type === "income" ? "Income Added Successfully" : "Expense Added Successfully",
        message: `Your ${transaction.type} of ₹${transaction.amount} for ${transaction.category} has been recorded.`,
        type: "transaction"
      });

      if (io) {
        io.to(String(userId)).emit("newNotification", notification);
      }
    }

    if (notificationSettings.email !== false && user.email) {
      const subject = transaction.type === "income"
        ? "FinTrack: Income recorded"
        : "FinTrack: Expense recorded";
      const text = [
        `Hello ${user.name || "there"},`,
        "",
        `Your ${transaction.type} has been recorded in FinTrack.`,
        `Title: ${transaction.title}`,
        `Amount: ₹${transaction.amount}`,
        `Category: ${transaction.category}`,
        "",
        "Sign in to FinTrack to view your transaction details.",
        "",
        "FinTrack"
      ].join("\n");
      await sendEmail({ to: user.email, subject, text });
    }
  } catch (error) {
    console.error("Transaction notification event failed:", error.message);
  }
});
