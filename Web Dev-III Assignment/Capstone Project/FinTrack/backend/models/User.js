const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: false, default: null },
    githubId: { type: String, unique: true, sparse: true },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    avatarUrl: { type: String, default: "" },
    preferences: {
      notifications: {
        inApp: { type: Boolean, default: true },
        email: { type: Boolean, default: true },
        transactions: { type: Boolean, default: true },
        budgets: { type: Boolean, default: true },
        reminders: { type: Boolean, default: true }
      },
      finance: {
        currency: { type: String, enum: ["INR", "USD", "EUR", "GBP"], default: "INR" },
        dateFormat: { type: String, enum: ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"], default: "DD/MM/YYYY" },
        monthStartDay: { type: Number, min: 1, max: 28, default: 1 },
        defaultTransactionType: { type: String, enum: ["expense", "income"], default: "expense" }
      },
      appearance: {
        theme: { type: String, enum: ["dark", "light"], default: "dark" },
        accentColor: { type: String, enum: ["gold", "bronze", "emerald"], default: "gold" },
        compactMode: { type: Boolean, default: false },
        animations: { type: Boolean, default: true }
      }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
