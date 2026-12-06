const appEvents = require("./appEvents");
const User = require("../models/User");
const Notification = require("../models/Notification");
const { sendEmail } = require("../services/emailService");

// Handle side effects after a transaction is successfully created.
appEvents.on("transaction.created", async ({ userId, transaction, io }) => {
  try {
    const notification = await Notification.create({
      userId,
      title: transaction.type === "income"
        ? "Income Added Successfully"
        : "Expense Added Successfully",
      message: `Your ${transaction.type} of ₹${transaction.amount} for ${transaction.category} has been recorded.`,
      type: "transaction"
    });

    // Preserve the existing real-time in-app notification feature.
    if (io) {
      io.to(String(userId)).emit("newNotification", notification);
    }

    // Email is an additional channel and must not block transaction creation.
    const user = await User.findById(userId).select("name email");

    if (user && user.email) {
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
