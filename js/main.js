import { CATEGORIES, KEYS, amountToMinorUnits, validateTransaction } from "./data.js";
import { balance, expensesByCategory, expensesForMonth, monthlyTotals } from "./calculations.js";
import { readTransactions, saveTransactions, readBudgets, saveBudgets, validateBackup } from "./storage.js";
import { getExchangeRate, cachedRate, cacheRate } from "./api.js";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const money = (kobo) => new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  minimumFractionDigits: 2,
}).format(kobo / 100);

function todayAsText(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}
const thisMonth = () => todayAsText().slice(0, 7);

let records = readTransactions();
let budgets = readBudgets();
let deletedRecord = null;
let toastTimer;

// Save data to this browser. The app still opens if browser storage is blocked.
function saveRecords() {
  try {
    saveTransactions(records);
  } catch {
    showMessage("Browser storage is unavailable. Download a backup of your data.");
  }
}
function showMessage(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

// Apply the search, dropdowns, dates, and sort choice to the transaction list.
function filteredRecords() {
  const query = $("#search").value.trim().toLocaleLowerCase();
  const type = $("#typeFilter").value;
  const category = $("#categoryFilter").value;
  const from = $("#fromDate").value;
  const to = $("#toDate").value;
  const sort = $("#sortOrder").value;

  const result = records.filter((record) => {
    const words = (record.title + " " + record.notes).toLocaleLowerCase();
    return (!query || words.includes(query))
      && (type === "all" || record.type === type)
      && (category === "all" || record.category === category)
      && (!from || record.date >= from)
      && (!to || record.date <= to);
  });

  result.sort((a, b) => {
    if (sort === "oldest") return a.date.localeCompare(b.date);
    if (sort === "highest") return b.amount - a.amount;
    if (sort === "lowest") return a.amount - b.amount;
    return b.date.localeCompare(a.date);
  });
  return result;
}

// Build a table row with DOM methods. textContent keeps typed text as text.
function transactionRow(record) {
  const row = document.createElement("tr");
  const titleCell = document.createElement("td");
  const categoryCell = document.createElement("td");
  const dateCell = document.createElement("td");
  const amountCell = document.createElement("td");
  const actionsCell = document.createElement("td");

  const title = document.createElement("strong");
  title.textContent = record.title;
  titleCell.append(title);
  if (record.notes) {
    const note = document.createElement("small");
    note.className = "muted row-note";
    note.textContent = record.notes;
    titleCell.append(note);
  }

  categoryCell.textContent = record.category;
  const tag = document.createElement("span");
  tag.className = "type-tag " + record.type;
  tag.textContent = record.type;
  categoryCell.append(" ", tag);

  dateCell.textContent = new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(record.date + "T00:00:00Z"));

  const sign = record.type === "income" ? "+" : "−";
  amountCell.className = "amount-cell " + (record.type === "income" ? "positive" : "negative");
  amountCell.textContent = sign + money(record.amount);

  const edit = document.createElement("button");
  edit.type = "button";
  edit.className = "table-action";
  edit.textContent = "Edit";
  edit.dataset.edit = record.id;

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "table-action delete-action";
  remove.textContent = "Delete";
  remove.dataset.delete = record.id;

  actionsCell.append(edit, " ", remove);
  row.append(titleCell, categoryCell, dateCell, amountCell, actionsCell);
  return row;
}

function renderTables() {
  const filtered = filteredRecords();
  const recent = [...records]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  $("#transactionRows").replaceChildren(...filtered.map(transactionRow));
  $("#recentRows").replaceChildren(...recent.map(transactionRow));
  $("#transactionEmpty").hidden = filtered.length > 0;
  $("#recentEmpty").hidden = recent.length > 0;
}

// Show the selected month's spending against its budget.
function renderBudget(month, spent) {
  const limit = budgets[month] || 0;
  $("#budgetInput").value = limit ? (limit / 100).toFixed(2) : "";
  $("#budgetProgress").replaceChildren();

  if (!limit) {
    $("#budgetProgress").textContent = "Set a monthly limit to see your progress.";
    $("#budgetHint").textContent = "Set a budget to stay on track";
    $("#dashboardBudgetValue").textContent = "No budget set";
    $("#dashboardBudgetMeter").style.width = "0%";
    $("#dashboardBudgetHint").textContent = "Add a monthly limit to track spending.";
    $("#remainingBudget").textContent = "—";
    $("#remainingHint").textContent = "Set a monthly limit";
    return;
  }

  const percent = Math.round(spent / limit * 100);
  const meter = document.createElement("div");
  const track = document.createElement("div");
  const fill = document.createElement("div");
  const note = document.createElement("p");

  meter.className = "budget-meter";
  track.className = "meter-track";
  fill.className = "meter-fill";
  fill.style.width = Math.min(percent, 100) + "%";
  if (percent >= 100) fill.classList.add("over");
  track.append(fill);

  if (percent > 100) {
    note.textContent = money(spent - limit) + " over budget · " + percent + "% used";
  } else {
    note.textContent = money(limit - spent) + " remaining · " + percent + "% used";
  }
  meter.append(track, note);
  $("#budgetProgress").append(meter);

  $("#budgetHint").textContent = percent > 100
    ? percent + "% of monthly budget used"
    : money(limit - spent) + " budget remaining";
  $("#dashboardBudgetValue").textContent = money(spent) + " of " + money(limit);
  $("#remainingBudget").textContent = money(limit - spent);
  $("#remainingBudget").classList.toggle("negative", spent > limit);
  $("#remainingHint").textContent = percent > 100 ? "Over your monthly limit" : "Available this month";

  const overviewMeter = $("#dashboardBudgetMeter");
  overviewMeter.style.width = Math.min(percent, 100) + "%";
  overviewMeter.classList.toggle("over", percent >= 100);
  $("#dashboardBudgetHint").textContent = percent > 100
    ? money(spent - limit) + " over budget · " + percent + "% used"
    : money(limit - spent) + " left · " + percent + "% used";
}

// Draw six pairs of bars using normal HTML elements.
function renderCashFlow(month) {
  const chart = $("#trendChart");
  chart.replaceChildren();

  const selected = new Date(month + "-01T00:00:00");
  const months = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(selected.getFullYear(), selected.getMonth() - offset, 1);
    months.push(todayAsText(date).slice(0, 7));
  }

  const values = months.map((date) => ({
    month: date,
    ...monthlyTotals(records, date),
  }));
  const largest = Math.max(1, ...values.flatMap((item) => [item.income, item.expense]));
  const hasActivity = values.some((item) => item.income > 0 || item.expense > 0);

  if (!hasActivity) {
    const empty = document.createElement("p");
    empty.className = "chart-empty";
    empty.textContent = "Add transactions to see your monthly cash flow.";
    chart.append(empty);
  }

  for (const item of values) {
    const column = document.createElement("div");
    const bars = document.createElement("div");
    column.className = "trend-month";
    bars.className = "trend-bars";

    for (const [kind, amount] of [["income", item.income], ["expense", item.expense]]) {
      const bar = document.createElement("span");
      bar.className = "trend-bar " + kind;
      bar.style.height = (amount ? Math.max(3, amount / largest * 100) : 0) + "%";
      bar.title = kind + ": " + money(amount);
      bars.append(bar);
    }

    const label = document.createElement("small");
    label.textContent = new Intl.DateTimeFormat("en", {
      month: "short",
      timeZone: "UTC",
    }).format(new Date(item.month + "-01T00:00:00Z"));

    column.append(bars, label);
    chart.append(column);
  }
}

// Rank expense categories from highest to lowest and draw a small bar per row.
function renderCategories(month) {
  const monthRecords = records.filter((record) => record.date.startsWith(month));
  const categories = expensesByCategory(monthRecords).slice(0, 5);
  const list = $("#categoryList");
  list.replaceChildren();
  $("#categorySubtitle").textContent = "Categories for " + new Intl.DateTimeFormat("en", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(month + "-01T00:00:00Z")) + ".";

  if (!categories.length) {
    const message = document.createElement("p");
    message.className = "muted";
    message.textContent = "Your expense categories will appear here.";
    list.append(message);
    return;
  }

  const total = expensesByCategory(monthRecords).reduce((sum, item) => sum + item.amount, 0);
  for (const item of categories) {
    const row = document.createElement("div");
    const name = document.createElement("span");
    const amount = document.createElement("strong");
    const track = document.createElement("div");
    const fill = document.createElement("div");

    row.className = "category-row";
    name.textContent = item.category;
    amount.textContent = money(item.amount);
    track.className = "category-track";
    fill.style.width = item.amount / total * 100 + "%";
    track.append(fill);
    row.append(name, amount, track);
    list.append(row);
  }
}

// Recalculate and redraw the figures whenever the month or records change.
function renderPage() {
  const month = $("#monthPicker").value || thisMonth();
  const monthData = monthlyTotals(records, month);
  const spent = expensesForMonth(records, month);

  $("#balance").textContent = money(balance(records));
  $("#incomeTotal").textContent = money(monthData.income);
  $("#expenseTotal").textContent = money(monthData.expense);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  $("#welcomeTitle").textContent = greeting + ", your money at a glance.";

  const expenses = records
    .filter((record) => record.type === "expense" && record.date.startsWith(month))
    .map((record) => record.amount);
  $("#largestExpense").textContent = money(Math.max(0, ...expenses));
  $("#smallestExpense").textContent = money(expenses.length ? Math.min(...expenses) : 0);
  const average = expenses.length
    ? Math.round(expenses.reduce((sum, amount) => sum + amount, 0) / expenses.length)
    : 0;
  $("#averageExpense").textContent = money(average);

  renderBudget(month, spent);
  renderCashFlow(month);
  renderCategories(month);
  renderTables();
}

function openTransactionForm(record = null) {
  $("#transactionForm").reset();
  $("#formError").textContent = "";
  $("#editingId").value = record ? record.id : "";
  $("#dialogTitle").textContent = record ? "Edit transaction" : "Add transaction";

  if (record) {
    $("#titleInput").value = record.title;
    $("#amountInput").value = (record.amount / 100).toFixed(2);
    $("#transactionType").value = record.type;
    $("#categoryInput").value = record.category;
    $("#dateInput").value = record.date;
    $("#notesInput").value = record.notes || "";
  } else {
    $("#dateInput").value = todayAsText();
  }

  $("#transactionDialog").showModal();
  $("#titleInput").focus();
}

// Let the browser download a CSV or JSON file.
function downloadFile(name, type, contents) {
  const link = document.createElement("a");
  const file = new Blob([contents], { type });
  const url = URL.createObjectURL(file);
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportCSV() {
  const rows = [
    ["id", "title", "amount_ngn", "type", "category", "date", "notes"],
    ...records.map((record) => [
      record.id,
      record.title,
      (record.amount / 100).toFixed(2),
      record.type,
      record.category,
      record.date,
      record.notes || "",
    ]),
  ];

  const csv = rows.map((row) => row.map((value) => {
    let text = String(value);
    // Stop spreadsheet software from treating a cell as a formula.
    if (/^[=+@\-\t\r]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  }).join(",")).join("\r\n");

  downloadFile("ledger-transactions.csv", "text/csv;charset=utf-8", csv);
  showMessage("CSV export downloaded.");
}

async function refreshRate() {
  const base = $("#baseCurrency").value;
  const target = $("#targetCurrency").value;
  $("#rateResult").textContent = "Loading exchange rate…";
  $("#refreshRates").disabled = true;

  try {
    const result = await getExchangeRate(base, target);
    cacheRate(base, target, result);
    const rate = new Intl.NumberFormat("en", {
      maximumSignificantDigits: 7,
    }).format(result.rate);
    $("#rateResult").textContent = "1 " + base + " = " + rate + " " + target + " · " + result.source;
    $("#rateUpdated").textContent = "Rate date: " + result.date;
  } catch (error) {
    const saved = cachedRate(base, target);
    if (saved) {
      $("#rateResult").textContent =
        "Saved rate: 1 " + base + " = " + saved.rate + " " + target + " · " + saved.source;
      $("#rateUpdated").textContent = "Saved " + new Date(saved.savedAt).toLocaleString();
    } else {
      $("#rateResult").textContent = error.message;
      $("#rateUpdated").textContent =
        "Check your connection and try again. The tracker still works.";
    }
  } finally {
    $("#refreshRates").disabled = false;
  }
}

function addCategoryOptions() {
  for (const selector of ["#categoryInput", "#categoryFilter"]) {
    const select = $(selector);
    for (const category of CATEGORIES) {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      select.append(option);
    }
  }
}

function connectNavigation() {
  $("#menuToggle").addEventListener("click", () => {
    const open = $("#sidebar").classList.toggle("open");
    $("#menuToggle").setAttribute("aria-expanded", String(open));
  });

  function updateNavigation() {
    const section = window.location.hash || "#dashboard";
    const links = $$(".main-nav a");
    const active = links.find((link) => link.getAttribute("href") === section) || links[0];
    $("#pageTitle").textContent = active.querySelector("span").textContent;
    for (const link of links) {
      link.classList.toggle("active", link === active);
      if (link === active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    $("#sidebar").classList.remove("open");
    $("#menuToggle").setAttribute("aria-expanded", "false");
  }

  window.addEventListener("hashchange", updateNavigation);
  updateNavigation();
}

function connectFormButtons() {
  $("#addButton").addEventListener("click", () => openTransactionForm());
  $("#closeDialog").addEventListener("click", () => $("#transactionDialog").close());
  $("#cancelDialog").addEventListener("click", () => $("#transactionDialog").close());

  $("#transactionForm").addEventListener("submit", (event) => {
    event.preventDefault();

    let amount;
    try {
      amount = amountToMinorUnits($("#amountInput").value);
    } catch (error) {
      $("#formError").textContent = error.message;
      return;
    }

    const record = {
      id: $("#editingId").value || crypto.randomUUID(),
      title: $("#titleInput").value.trim(),
      amount,
      type: $("#transactionType").value,
      category: $("#categoryInput").value,
      date: $("#dateInput").value,
      notes: $("#notesInput").value.trim(),
    };

    const problem = validateTransaction(record);
    if (problem) {
      $("#formError").textContent = problem;
      return;
    }

    const index = records.findIndex((item) => item.id === record.id);
    if (index === -1) records.push(record);
    else records[index] = record;

    saveRecords();
    renderPage();
    $("#transactionDialog").close();
    showMessage(index === -1 ? "Transaction added." : "Transaction updated.");
  });
}

function connectTransactionButtons() {
  function handleTransactionAction(event) {
    const button = event.target.closest("button");
    if (!button) return;
    const editId = button.dataset.edit;
    if (editId) {
      const record = records.find((item) => item.id === editId);
      if (record) openTransactionForm(record);
      return;
    }

    const deleteId = button.dataset.delete;
    if (!deleteId) return;

    deletedRecord = {
      record: records.find((item) => item.id === deleteId),
      index: records.findIndex((item) => item.id === deleteId),
    };
    records = records.filter((item) => item.id !== deleteId);
    saveRecords();
    renderPage();
    $("#undoBar").hidden = false;

    setTimeout(() => {
      $("#undoBar").hidden = true;
      deletedRecord = null;
    }, 7000);
  }

  $("#transactionRows").addEventListener("click", handleTransactionAction);
  $("#recentRows").addEventListener("click", handleTransactionAction);

  $("#undoDelete").addEventListener("click", () => {
    if (deletedRecord && deletedRecord.record) {
      const position = Math.min(deletedRecord.index, records.length);
      records.splice(position, 0, deletedRecord.record);
      saveRecords();
      renderPage();
      showMessage("Transaction restored.");
    }
    deletedRecord = null;
    $("#undoBar").hidden = true;
  });
}

function connectFilterAndBudgetButtons() {
  for (const id of [
    "search", "typeFilter", "categoryFilter", "fromDate", "toDate", "sortOrder",
  ]) {
    const eventName = id === "search" ? "input" : "change";
    $("#" + id).addEventListener(eventName, renderTables);
  }

  $("#monthPicker").addEventListener("change", renderPage);
  $("#budgetForm").addEventListener("submit", (event) => {
    event.preventDefault();
    try {
      const month = $("#monthPicker").value;
      budgets[month] = amountToMinorUnits($("#budgetInput").value);
      saveBudgets(budgets);
      renderPage();
      showMessage("Monthly budget saved.");
    } catch (error) {
      showMessage(error.message);
    }
  });
}

function connectBackupButtons() {
  $("#csvButton").addEventListener("click", exportCSV);
  $("#backupButton").addEventListener("click", () => {
    const backup = {
      format: "pocketledger-backup-v1",
      exportedAt: new Date().toISOString(),
      transactions: records,
      budgets,
    };
    downloadFile(
      "ledger-backup.json",
      "application/json",
      JSON.stringify(backup, null, 2),
    );
  });

  $("#restoreButton").addEventListener("click", () => $("#restoreInput").click());
  $("#restoreInput").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const backup = validateBackup(JSON.parse(await file.text()));
      const accepted = confirm(
        "Restore " + backup.transactions.length +
        " transactions? This replaces the current records.",
      );
      if (!accepted) return;

      records = backup.transactions;
      budgets = backup.budgets;
      saveRecords();
      saveBudgets(budgets);
      renderPage();
      showMessage("Backup restored.");
    } catch (error) {
      showMessage(error.message || "Could not read that backup.");
    } finally {
      event.target.value = "";
    }
  });

  $("#clearButton").addEventListener("click", () => {
    const accepted = confirm(
      "Clear every transaction and budget from this browser? This cannot be undone.",
    );
    if (!accepted) return;

    records = [];
    budgets = {};
    saveRecords();
    try {
      saveBudgets(budgets);
    } catch {
      showMessage("Could not clear saved budgets in this browser.");
    }
    renderPage();
    showMessage("All local data cleared.");
  });
}

function connectAppearanceButtons() {
  $("#themeToggle").addEventListener("click", () => {
    const dark = document.documentElement.dataset.theme !== "dark";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    try {
      localStorage.setItem(KEYS.theme, dark ? "dark" : "light");
    } catch {
      showMessage("Appearance changed for this visit only.");
    }
  });
  $("#refreshRates").addEventListener("click", refreshRate);
}

// Set initial values, draw the page, then connect all controls.
function startApp() {
  $("#today").textContent = new Intl.DateTimeFormat("en-NG", {
    dateStyle: "full",
  }).format(new Date());
  $("#monthPicker").value = thisMonth();

  try {
    if (localStorage.getItem(KEYS.theme) === "dark") {
      document.documentElement.dataset.theme = "dark";
    }
  } catch {
    // The app stays usable if browser storage is disabled.
  }

  addCategoryOptions();
  renderPage();
  connectNavigation();
  connectFormButtons();
  connectTransactionButtons();
  connectFilterAndBudgetButtons();
  connectBackupButtons();
  connectAppearanceButtons();
}

startApp();



