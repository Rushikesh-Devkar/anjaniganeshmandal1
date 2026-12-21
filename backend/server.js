const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

/* =========================
   MONGODB CONNECTION
========================= */

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((error) => console.error("MongoDB Error:", error.message));

/* =========================
   CONTRIBUTION MODEL
========================= */

const contributionSchema = new mongoose.Schema(
  {
    donorName: { type: String, required: true },
    mobile: { type: String, default: "" },
    address: { type: String, default: "" },
    amount: { type: Number, required: true },
    paymentMode: { type: String, enum: ["Cash", "Online", "Pending"], required: true },
    collectedBy: { type: String, required: true },
    date: { type: Date, required: true },
    status: { type: String, enum: ["Received", "Pending"], default: "Received" }
  },
  { timestamps: true }
);

const Contribution = mongoose.model("Contribution", contributionSchema);

/* =========================
   EXPENSE MODEL
========================= */

const expenseSchema = new mongoose.Schema(
  {
    spentBy: { type: String, required: true },
    purpose: { type: String, required: true },
    amount: { type: Number, required: true },
    paymentMode: { type: String, enum: ["Cash", "Online"], required: true, default: "Cash" },
    date: { type: Date, required: true },
    description: { type: String, default: "" }
  },
  { timestamps: true }
);

const Expense = mongoose.model("Expense", expenseSchema);

/* =========================
   GET CONTRIBUTIONS
========================= */

app.get("/api/contributions", async (req, res) => {
  try {
    const contributions = await Contribution.find().sort({ date: -1 });
    res.json(contributions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* =========================
   ADD CONTRIBUTION
========================= */

app.post("/api/contributions", async (req, res) => {
  try {
    const { donorName, mobile, address, amount, paymentMode, collectedBy, date } = req.body;

    const contribution = await Contribution.create({
      donorName,
      mobile,
      address,
      amount,
      paymentMode,
      collectedBy,
      date,
      status: paymentMode === "Pending" ? "Pending" : "Received"
    });

    res.status(201).json(contribution);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

/* =========================
   MARK PENDING AS RECEIVED
========================= */

app.put("/api/contributions/:id/receive", async (req, res) => {
  try {
    const contribution = await Contribution.findByIdAndUpdate(
      req.params.id,
      { status: "Received", paymentMode: req.body.paymentMode || "Cash" },
      { new: true }
    );
    res.json(contribution);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

/* =========================
   EDIT CONTRIBUTION (full update)
========================= */

app.put("/api/contributions/:id", async (req, res) => {
  try {
    const { donorName, mobile, address, amount, paymentMode, collectedBy, date } = req.body;

    if (!donorName || !amount || !paymentMode || !collectedBy || !date) {
      return res.status(400).json({ message: "Required fields missing" });
    }

    const contribution = await Contribution.findByIdAndUpdate(
      req.params.id,
      {
        donorName,
        mobile: mobile || "",
        address: address || "",
        amount: Number(amount),
        paymentMode,
        collectedBy,
        date,
        status: paymentMode === "Pending" ? "Pending" : "Received"
      },
      { new: true }
    );

    if (!contribution) {
      return res.status(404).json({ message: "Contribution not found" });
    }

    res.json(contribution);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

/* =========================
   DELETE CONTRIBUTION
========================= */

app.delete("/api/contributions/:id", async (req, res) => {
  try {
    await Contribution.findByIdAndDelete(req.params.id);
    res.json({ message: "Contribution deleted" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

/* =========================
   GET EXPENSES
========================= */

app.get("/api/expenses", async (req, res) => {
  try {
    const expenses = await Expense.find().sort({ date: -1 });
    res.json(expenses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* =========================
   ADD EXPENSE
========================= */

app.post("/api/expenses", async (req, res) => {
  try {
    const { spentBy, purpose, amount, paymentMode, date, description } = req.body;

    const expense = await Expense.create({ spentBy, purpose, amount, paymentMode, date, description });

    res.status(201).json(expense);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

/* =========================
   DELETE EXPENSE
========================= */

app.delete("/api/expenses/:id", async (req, res) => {
  try {
    await Expense.findByIdAndDelete(req.params.id);
    res.json({ message: "Expense deleted" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

/* =========================
   DASHBOARD
========================= */

app.get("/api/dashboard", async (req, res) => {
  try {
    const contributions = await Contribution.find();
    const expenses = await Expense.find();

    const received = contributions.filter((item) => item.status === "Received");
    const totalCollection = received.reduce((sum, item) => sum + item.amount, 0);
    const cash = received.filter((i) => i.paymentMode === "Cash").reduce((s, i) => s + i.amount, 0);
    const online = received.filter((i) => i.paymentMode === "Online").reduce((s, i) => s + i.amount, 0);
    const pending = contributions.filter((i) => i.status === "Pending").reduce((s, i) => s + i.amount, 0);
    const totalExpense = expenses.reduce((sum, item) => sum + item.amount, 0);
    const cashExpense = expenses.filter((i) => i.paymentMode === "Cash").reduce((s, i) => s + i.amount, 0);
    const onlineExpense = expenses.filter((i) => i.paymentMode === "Online").reduce((s, i) => s + i.amount, 0);
    const balance = totalCollection - totalExpense;
    // totalVargani = jama (received) + pending dोन्ही milun grand total
    const totalVargani = totalCollection + pending;

    res.json({ totalCollection, totalVargani, cash, online, pending, totalExpense, cashExpense, onlineExpense, balance });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/* =========================
   SERVE FRONTEND (same URL sagळ्यांसाठी)
========================= */

app.use(express.static(path.join(__dirname, "..", "frontend")));

app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(__dirname, "..", "frontend", "index.html"));
});

/* =========================
   START SERVER
========================= */

app.listen(process.env.PORT || 5000, () => {
  console.log(`Server running on http://localhost:${process.env.PORT || 5000}`);
});