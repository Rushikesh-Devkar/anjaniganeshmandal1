// ===================== CONFIG =====================
// Frontend ata backend chyach server var serve hoto (same origin),
// tyamule relative path vaparla ki local + Render dोन्हीकडे automatic chalel.
const API_BASE = "/api";

// ===================== HELPERS =====================
function showToast(message, isError = false) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.remove("hidden", "error");
  if (isError) toast.classList.add("error");
  setTimeout(() => toast.classList.add("hidden"), 2500);
}

function formatCurrency(num) {
  const n = Number(num) || 0;
  return "₹" + n.toLocaleString("en-IN");
}

function formatDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function todayISO() {
  return new Date().toISOString().split("T")[0];
}

async function apiRequest(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: "Something went wrong" }));
    throw new Error(err.message || "Request failed");
  }
  return res.json();
}

// ===================== TABS =====================
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

// ===================== DASHBOARD =====================
async function loadDashboard() {
  try {
    const data = await apiRequest("/dashboard");
    document.getElementById("statVargani").textContent = formatCurrency(data.totalVargani);
    document.getElementById("statTotal").textContent = formatCurrency(data.totalCollection);
    document.getElementById("statCash").textContent = formatCurrency(data.cash);
    document.getElementById("statOnline").textContent = formatCurrency(data.online);
    document.getElementById("statPending").textContent = formatCurrency(data.pending);
    document.getElementById("statExpense").textContent = formatCurrency(data.totalExpense);
    document.getElementById("statBalance").textContent = formatCurrency(data.balance);
  } catch (err) {
    showToast("Dashboard load nahi zala: " + err.message, true);
  }
}

// ===================== STATE (modal sathi list store karayla) =====================
let allContributions = [];
let allExpenses = [];

// ===================== VARGANI (CONTRIBUTIONS) =====================
const varganiForm = document.getElementById("varganiForm");
const openVarganiForm = document.getElementById("openVarganiForm");
const cancelVarganiForm = document.getElementById("cancelVarganiForm");
const varganiFormTitle = document.getElementById("varganiFormTitle");
const varganiSubmitBtn = document.getElementById("varganiSubmitBtn");

let editingContributionId = null;

function resetVarganiForm() {
  editingContributionId = null;
  varganiForm.reset();
  varganiForm.classList.add("hidden");
  varganiFormTitle.textContent = "नवीन वर्गणी जमा करा";
  varganiSubmitBtn.textContent = "Save करा";
}

openVarganiForm.addEventListener("click", () => {
  editingContributionId = null;
  varganiForm.reset();
  varganiFormTitle.textContent = "नवीन वर्गणी जमा करा";
  varganiSubmitBtn.textContent = "Save करा";
  varganiForm.classList.remove("hidden");
  document.getElementById("varganiDate").value = todayISO();
});

cancelVarganiForm.addEventListener("click", () => {
  resetVarganiForm();
});

function openEditVarganiForm(item) {
  editingContributionId = item._id;
  document.getElementById("donorName").value = item.donorName || "";
  document.getElementById("mobile").value = item.mobile || "";
  document.getElementById("address").value = item.address || "";
  document.getElementById("amount").value = item.amount || "";
  document.getElementById("paymentMode").value = item.paymentMode || "Cash";
  document.getElementById("collectedBy").value = item.collectedBy || "";
  document.getElementById("varganiDate").value = item.date ? item.date.split("T")[0] : todayISO();

  varganiFormTitle.textContent = "वर्गणी Edit करा";
  varganiSubmitBtn.textContent = "Update करा";
  varganiForm.classList.remove("hidden");
  varganiForm.scrollIntoView({ behavior: "smooth", block: "start" });
}

varganiForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const payload = {
    donorName: document.getElementById("donorName").value.trim(),
    mobile: document.getElementById("mobile").value.trim(),
    address: document.getElementById("address").value.trim(),
    amount: Number(document.getElementById("amount").value),
    paymentMode: document.getElementById("paymentMode").value,
    collectedBy: document.getElementById("collectedBy").value.trim(),
    date: document.getElementById("varganiDate").value
  };

  try {
    if (editingContributionId) {
      await apiRequest(`/contributions/${editingContributionId}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      showToast("वर्गणी Update झाली ✅");
    } else {
      await apiRequest("/contributions", { method: "POST", body: JSON.stringify(payload) });
      showToast("वर्गणी save झाली ✅");
    }
    resetVarganiForm();
    loadContributions();
    loadDashboard();
  } catch (err) {
    showToast("Save nahi zala: " + err.message, true);
  }
});

async function loadContributions() {
  const tbody = document.getElementById("varganiTableBody");
  try {
    const list = await apiRequest("/contributions");
    allContributions = list;

    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="8" class="empty-row">अजून कोणतीही वर्गणी जमा झालेली नाही</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(item => `
      <tr>
        <td>${item.donorName}</td>
        <td>${item.mobile || "-"}</td>
        <td>${formatCurrency(item.amount)}</td>
        <td>${item.paymentMode}</td>
        <td>${item.collectedBy}</td>
        <td>${formatDate(item.date)}</td>
        <td>
          <span class="status-badge ${item.status === "Received" ? "status-received" : "status-pending"}">
            ${item.status === "Received" ? "मिळाली" : "प्रलंबित"}
          </span>
        </td>
        <td>
          ${item.status === "Pending" ? `
            <button class="btn-small btn-receive-cash" data-id="${item._id}" data-mode="Cash" data-action="receive">Cash मिळाली</button>
            <button class="btn-small btn-receive-online" data-id="${item._id}" data-mode="Online" data-action="receive">Online मिळाली</button>
          ` : ""}
          <button class="btn-small btn-edit" data-id="${item._id}" data-action="edit-contribution">Edit</button>
          <button class="btn-small btn-delete" data-id="${item._id}" data-action="delete-contribution">Delete</button>
        </td>
      </tr>
    `).join("");
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="8" class="empty-row">डेटा लोड नाही झाला</td></tr>`;
    showToast("वर्गणी लोड नाही झाली: " + err.message, true);
  }
}

document.getElementById("varganiTableBody").addEventListener("click", async (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const id = btn.dataset.id;
  const action = btn.dataset.action;

  if (action === "edit-contribution") {
    const item = allContributions.find((c) => c._id === id);
    if (item) openEditVarganiForm(item);
    return;
  }

  try {
    if (action === "receive") {
      const mode = btn.dataset.mode || "Cash";
      await apiRequest(`/contributions/${id}/receive`, {
        method: "PUT",
        body: JSON.stringify({ paymentMode: mode })
      });
      showToast(`Status Received केला (${mode}) ✅`);
    } else if (action === "delete-contribution") {
      if (!confirm("ही एंट्री डिलीट करायची आहे का? यामुळे जमा/पेंडिंग/टोटल सगळीकडून ही एंट्री वजा होईल.")) return;
      await apiRequest(`/contributions/${id}`, { method: "DELETE" });
      showToast("एंट्री डिलीट झाली");
    }
    loadContributions();
    loadDashboard();
  } catch (err) {
    showToast("क्रिया अयशस्वी: " + err.message, true);
  }
});

// ===================== EXPENSES =====================
const expenseForm = document.getElementById("expenseForm");
const openExpenseForm = document.getElementById("openExpenseForm");
const cancelExpenseForm = document.getElementById("cancelExpenseForm");

openExpenseForm.addEventListener("click", () => {
  expenseForm.classList.remove("hidden");
  document.getElementById("expenseDate").value = todayISO();
});

cancelExpenseForm.addEventListener("click", () => {
  expenseForm.classList.add("hidden");
  expenseForm.reset();
});

expenseForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const payload = {
    spentBy: document.getElementById("spentBy").value.trim(),
    purpose: document.getElementById("purpose").value.trim(),
    amount: Number(document.getElementById("expenseAmount").value),
    paymentMode: document.getElementById("expensePaymentMode").value,
    date: document.getElementById("expenseDate").value,
    description: document.getElementById("description").value.trim()
  };

  try {
    await apiRequest("/expenses", { method: "POST", body: JSON.stringify(payload) });
    showToast("खर्च save झाला ✅");
    expenseForm.reset();
    expenseForm.classList.add("hidden");
    loadExpenses();
    loadDashboard();
  } catch (err) {
    showToast("Save nahi zala: " + err.message, true);
  }
});

async function loadExpenses() {
  const tbody = document.getElementById("expenseTableBody");
  try {
    const list = await apiRequest("/expenses");
    allExpenses = list;

    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-row">अजून कोणताही खर्च नोंदवलेला नाही</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(item => `
      <tr>
        <td>${item.spentBy}</td>
        <td>${item.purpose}</td>
        <td>${formatCurrency(item.amount)}</td>
        <td>${item.paymentMode || "Cash"}</td>
        <td>${formatDate(item.date)}</td>
        <td>${item.description || "-"}</td>
        <td>
          <button class="btn-small btn-delete" data-id="${item._id}" data-action="delete-expense">Delete</button>
        </td>
      </tr>
    `).join("");
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-row">डेटा लोड नाही झाला</td></tr>`;
    showToast("खर्च लोड नाही झाला: " + err.message, true);
  }
}

document.getElementById("expenseTableBody").addEventListener("click", async (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const id = btn.dataset.id;

  if (btn.dataset.action === "delete-expense") {
    if (!confirm("हा खर्च डिलीट करायचा आहे का?")) return;
    try {
      await apiRequest(`/expenses/${id}`, { method: "DELETE" });
      showToast("खर्च डिलीट झाला");
      loadExpenses();
      loadDashboard();
    } catch (err) {
      showToast("डिलीट अयशस्वी: " + err.message, true);
    }
  }
});

// ===================== MODE DETAIL MODAL (Cash/Online click) =====================
const detailModal = document.getElementById("detailModal");
const modalTitle = document.getElementById("modalTitle");
const modalBody = document.getElementById("modalBody");
const modalClose = document.getElementById("modalClose");

function openModeDetail(mode) {
  const modeLabel = mode === "Cash" ? "Cash" : "Online";
  modalTitle.textContent = `${modeLabel} जमा — तपशील`;

  const donors = allContributions.filter(
    (c) => c.status === "Received" && c.paymentMode === mode
  );
  const spends = allExpenses.filter((e) => (e.paymentMode || "Cash") === mode);

  const donorsHtml = donors.length
    ? `<ul class="modal-list">${donors.map(d => `
        <li>
          <div>
            <div class="modal-item-name">${d.donorName}</div>
            <div class="modal-item-sub">${d.collectedBy} ने जमा केली • ${formatDate(d.date)}</div>
          </div>
          <div class="modal-item-amount">${formatCurrency(d.amount)}</div>
        </li>
      `).join("")}</ul>`
    : `<p class="modal-empty">अजून कोणीही ${modeLabel} ने वर्गणी दिलेली नाही</p>`;

  const spendsHtml = spends.length
    ? `<ul class="modal-list">${spends.map(s => `
        <li>
          <div>
            <div class="modal-item-name">${s.purpose}</div>
            <div class="modal-item-sub">${s.spentBy} ने खर्च केला • ${formatDate(s.date)}</div>
          </div>
          <div class="modal-item-amount">${formatCurrency(s.amount)}</div>
        </li>
      `).join("")}</ul>`
    : `<p class="modal-empty">अजून ${modeLabel} मधून कोणताही खर्च झालेला नाही</p>`;

  modalBody.innerHTML = `
    <div class="modal-section-title">कोणी ${modeLabel} वर्गणी दिली</div>
    ${donorsHtml}
    <div class="modal-section-title">${modeLabel} मधून झालेला खर्च</div>
    ${spendsHtml}
  `;

  detailModal.classList.remove("hidden");
}

document.getElementById("cashCard").addEventListener("click", () => openModeDetail("Cash"));
document.getElementById("onlineCard").addEventListener("click", () => openModeDetail("Online"));

modalClose.addEventListener("click", () => detailModal.classList.add("hidden"));
detailModal.addEventListener("click", (e) => {
  if (e.target === detailModal) detailModal.classList.add("hidden");
});

// ===================== INIT =====================
loadDashboard();
loadContributions();
loadExpenses();