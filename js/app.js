"use strict";

const STORE_KEY = "global_bank_data_v2";
const LEGACY_STORE_KEY = "bank_data";
const LOCAL_AUTH_KEY = "global_bank_auth";
const SESSION_AUTH_KEY = "global_bank_session";
const FLASH_KEY = "global_bank_flash";
const THEME_KEY = "global_bank_theme";
const DEMO_USER = {
  username: "demo",
  password: "bank123"
};

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateDaysAgo(days) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - days);
  return localDateString(date);
}

function defaultBankData() {
  return {
    version: 2,
    customer: {
      firstName: "Alex",
      lastName: "Morgan"
    },
    account: {
      name: "Everyday Checking",
      number: "9475304821",
      balance: 5432.10,
      currency: "PHP"
    },
    transactions: [
      { id: "tx-1009", date: dateDaysAgo(0), description: "Fresh Market", note: "Weekly groceries", category: "Groceries", amount: -65.40 },
      { id: "tx-1008", date: dateDaysAgo(2), description: "Salary Deposit", note: "June payroll", category: "Income", amount: 3000.00 },
      { id: "tx-1007", date: dateDaysAgo(4), description: "City Electric", note: "Monthly utility bill", category: "Bills", amount: -120.00 },
      { id: "tx-1006", date: dateDaysAgo(6), description: "Corner Coffee", note: "Card purchase", category: "Dining", amount: -8.75 },
      { id: "tx-1005", date: dateDaysAgo(8), description: "Streamly", note: "Monthly subscription", category: "Entertainment", amount: -14.99 },
      { id: "tx-1004", date: dateDaysAgo(11), description: "Jordan Lee", note: "Dinner split", category: "Transfer", amount: 42.50 },
      { id: "tx-1003", date: dateDaysAgo(14), description: "Metro Transit", note: "Travel card reload", category: "Transport", amount: -30.00 },
      { id: "tx-1002", date: dateDaysAgo(18), description: "Home Internet", note: "Monthly broadband", category: "Bills", amount: -64.00 },
      { id: "tx-1001", date: dateDaysAgo(25), description: "Salary Deposit", note: "May payroll", category: "Income", amount: 3000.00 }
    ]
  };
}

function normalizeTransaction(transaction, index) {
  const amount = Number(transaction.amount);
  return {
    id: String(transaction.id || `legacy-${Date.now()}-${index}`),
    date: /^\d{4}-\d{2}-\d{2}$/.test(transaction.date || "") ? transaction.date : localDateString(),
    description: String(transaction.description || "Transaction"),
    note: String(transaction.note || ""),
    category: String(transaction.category || (amount >= 0 ? "Income" : "Other")),
    amount: Number.isFinite(amount) ? Math.round(amount * 100) / 100 : 0
  };
}

function normalizeBankData(data) {
  const fallback = defaultBankData();
  const legacyBalance = Number(data && data.balance);
  const accountBalance = Number(data && data.account && data.account.balance);
  const transactions = Array.isArray(data && data.transactions)
    ? data.transactions.map(normalizeTransaction)
    : fallback.transactions;

  return {
    version: 2,
    customer: {
      firstName: String(data && data.customer && data.customer.firstName || fallback.customer.firstName),
      lastName: String(data && data.customer && data.customer.lastName || fallback.customer.lastName)
    },
    account: {
      name: String(data && data.account && data.account.name || fallback.account.name),
      number: String(data && data.account && data.account.number || fallback.account.number),
      balance: Number.isFinite(accountBalance)
        ? Math.round(accountBalance * 100) / 100
        : Number.isFinite(legacyBalance)
          ? Math.round(legacyBalance * 100) / 100
          : fallback.account.balance,
      currency: "PHP"
    },
    transactions: transactions.sort((a, b) => {
      const dateComparison = b.date.localeCompare(a.date);
      return dateComparison || String(b.id).localeCompare(String(a.id));
    })
  };
}

function getBankData() {
  let stored = localStorage.getItem(STORE_KEY);

  if (!stored) {
    stored = localStorage.getItem(LEGACY_STORE_KEY);
  }

  if (stored) {
    try {
      const normalized = normalizeBankData(JSON.parse(stored));
      saveBankData(normalized);
      return normalized;
    } catch (error) {
      console.warn("Saved demo data was invalid and has been reset.", error);
    }
  }

  const data = defaultBankData();
  saveBankData(data);
  return data;
}

function saveBankData(data) {
  localStorage.setItem(STORE_KEY, JSON.stringify(normalizeBankData(data)));
}

function formatCurrency(amount, showSign = false) {
  const value = Number(amount) || 0;
  const formatted = new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2
  }).format(Math.abs(value));

  if (!showSign) {
    return value < 0 ? `-${formatted}` : formatted;
  }

  return `${value >= 0 ? "+" : "-"}${formatted}`;
}

function formatDate(dateString, includeYear = false) {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: includeYear ? "numeric" : undefined
  }).format(date);
}

function maskAccount(accountNumber) {
  return `**** ${String(accountNumber).slice(-4)}`;
}

function isAuthenticated() {
  return localStorage.getItem(LOCAL_AUTH_KEY) === "true"
    || sessionStorage.getItem(SESSION_AUTH_KEY) === "true"
    || localStorage.getItem("bank_logged_in") === "true";
}

function setAuthenticated(remember) {
  clearAuthentication();
  const storage = remember ? localStorage : sessionStorage;
  const key = remember ? LOCAL_AUTH_KEY : SESSION_AUTH_KEY;
  storage.setItem(key, "true");
}

function clearAuthentication() {
  localStorage.removeItem(LOCAL_AUTH_KEY);
  localStorage.removeItem("bank_logged_in");
  sessionStorage.removeItem(SESSION_AUTH_KEY);
}

function setFlashMessage(message) {
  sessionStorage.setItem(FLASH_KEY, message);
}

function showToast(message) {
  const region = document.getElementById("toast-region");
  if (!region) return;

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.textContent = message;
  region.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, 4000);
}

function showPendingFlash() {
  const message = sessionStorage.getItem(FLASH_KEY);
  if (!message) return;
  sessionStorage.removeItem(FLASH_KEY);
  showToast(message);
}

function setupTheme() {
  const root = document.documentElement;
  const toggles = document.querySelectorAll("[data-theme-toggle]");

  function updateControls() {
    const isDark = root.dataset.theme === "dark";
    toggles.forEach((toggle) => {
      const label = toggle.querySelector("[data-theme-label]");
      toggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} mode`);
      toggle.setAttribute("aria-pressed", String(isDark));
      if (label) label.textContent = isDark ? "Light mode" : "Dark mode";
    });
  }

  toggles.forEach((toggle) => {
    toggle.addEventListener("click", () => {
      const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = nextTheme;
      localStorage.setItem(THEME_KEY, nextTheme);
      updateControls();
    });
  });

  updateControls();
}

function monthTotals(transactions) {
  const monthPrefix = localDateString().slice(0, 7);
  return transactions.reduce((totals, transaction) => {
    if (!transaction.date.startsWith(monthPrefix)) return totals;
    if (transaction.amount >= 0) {
      totals.income += transaction.amount;
    } else {
      totals.spending += Math.abs(transaction.amount);
    }
    return totals;
  }, { income: 0, spending: 0 });
}

function transactionInitial(category) {
  const labels = {
    Bills: "BL",
    Dining: "DN",
    Entertainment: "EN",
    Family: "FM",
    Groceries: "GR",
    Income: "IN",
    Other: "OT",
    Shopping: "SH",
    Transfer: "TR",
    Transport: "TP"
  };
  return labels[category] || category.slice(0, 2).toUpperCase();
}

function createTransactionItem(transaction) {
  const item = document.createElement("div");
  item.className = "transaction-item";

  const icon = document.createElement("span");
  icon.className = `transaction-icon${transaction.amount >= 0 ? " income" : ""}`;
  icon.textContent = transactionInitial(transaction.category);

  const details = document.createElement("div");
  details.className = "transaction-details";
  const title = document.createElement("strong");
  title.textContent = transaction.description;
  const meta = document.createElement("span");
  const note = transaction.note ? ` - ${transaction.note}` : "";
  meta.textContent = `${transaction.category}${note}`;
  details.append(title, meta);

  const amount = document.createElement("div");
  amount.className = "transaction-amount";
  const value = document.createElement("strong");
  value.className = transaction.amount >= 0 ? "credit" : "";
  value.textContent = formatCurrency(transaction.amount, true);
  const date = document.createElement("span");
  date.textContent = formatDate(transaction.date, true);
  amount.append(value, date);

  item.append(icon, details, amount);
  return item;
}

function setupNavigation() {
  const logoutButton = document.getElementById("logout-btn");
  const menuButton = document.getElementById("menu-button");
  const navLinks = document.getElementById("nav-links");

  if (logoutButton) {
    logoutButton.addEventListener("click", () => {
      clearAuthentication();
      window.location.href = "index.html";
    });
  }

  if (menuButton && navLinks) {
    menuButton.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("open");
      menuButton.setAttribute("aria-expanded", String(isOpen));
    });
  }
}

function setupLogin() {
  const loginForm = document.getElementById("login-form");
  if (!loginForm) return;

  if (isAuthenticated()) {
    window.location.replace("dashboard.html");
    return;
  }

  const usernameInput = document.getElementById("username");
  const passwordInput = document.getElementById("password");
  const rememberInput = document.getElementById("remember-me");
  const errorMessage = document.getElementById("login-error");
  const togglePassword = document.getElementById("toggle-password");

  togglePassword.addEventListener("click", () => {
    const showPassword = passwordInput.type === "password";
    passwordInput.type = showPassword ? "text" : "password";
    togglePassword.textContent = showPassword ? "Hide" : "Show";
    togglePassword.setAttribute("aria-label", showPassword ? "Hide password" : "Show password");
  });

  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const username = usernameInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    if (username !== DEMO_USER.username || password !== DEMO_USER.password) {
      errorMessage.textContent = "That username or password does not match the demo account.";
      errorMessage.classList.remove("hidden");
      passwordInput.value = "";
      passwordInput.focus();
      return;
    }

    errorMessage.classList.add("hidden");
    setAuthenticated(rememberInput.checked);
    setFlashMessage("Signed in successfully. Welcome back.");
    window.location.href = "dashboard.html";
  });
}

function setupDashboard(data) {
  if (document.body.dataset.page !== "dashboard") return;

  const totals = monthTotals(data.transactions);
  const spendingRatio = totals.income > 0 ? Math.min((totals.spending / totals.income) * 100, 100) : 0;
  const firstNameElements = document.querySelectorAll("[data-customer-first-name]");
  const recentTransactions = document.getElementById("recent-transactions");
  const currentHour = new Date().getHours();
  const greeting = currentHour < 12 ? "GOOD MORNING" : currentHour < 18 ? "GOOD AFTERNOON" : "GOOD EVENING";

  firstNameElements.forEach((element) => {
    element.textContent = data.customer.firstName;
  });

  document.getElementById("greeting-label").textContent = greeting;
  document.getElementById("balance-display").textContent = formatCurrency(data.account.balance);
  document.getElementById("current-balance").textContent = formatCurrency(data.account.balance);
  document.getElementById("account-mask").textContent = maskAccount(data.account.number);
  document.getElementById("monthly-income").textContent = formatCurrency(totals.income);
  document.getElementById("monthly-spending").textContent = formatCurrency(totals.spending);
  document.getElementById("spending-progress").style.width = `${spendingRatio}%`;
  document.getElementById("spending-caption").textContent = totals.income > 0
    ? `${Math.round(spendingRatio)}% of this month's incoming money has been spent`
    : "No incoming money has been recorded this month";
  document.getElementById("cashflow-trend").textContent = totals.spending <= totals.income ? "On track" : "Review";
  document.getElementById("last-updated").textContent = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date());

  data.transactions.slice(0, 5).forEach((transaction) => {
    recentTransactions.appendChild(createTransactionItem(transaction));
  });

  const insightTitle = document.getElementById("insight-title");
  const insightCopy = document.getElementById("insight-copy");
  const netCashFlow = totals.income - totals.spending;

  if (netCashFlow > 0) {
    insightTitle.textContent = "You are cash-flow positive";
    insightCopy.textContent = `You have kept ${formatCurrency(netCashFlow)} more than you spent this month.`;
  } else if (totals.spending > 0) {
    insightTitle.textContent = "Your spending needs a look";
    insightCopy.textContent = `Outgoing money is ${formatCurrency(Math.abs(netCashFlow))} higher than incoming money this month.`;
  } else {
    insightTitle.textContent = "Your account is ready";
    insightCopy.textContent = "Activity insights will appear as you use the demo account.";
  }

  document.getElementById("copy-account").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(data.account.number);
      showToast("Account number copied.");
    } catch (error) {
      showToast(`Account number: ${data.account.number}`);
    }
  });
}

function setupTransfer(data) {
  if (document.body.dataset.page !== "transfer") return;

  const form = document.getElementById("transfer-form");
  const details = document.getElementById("transfer-details");
  const review = document.getElementById("transfer-review");
  const recipientInput = document.getElementById("recipient");
  const accountInput = document.getElementById("account-number");
  const amountInput = document.getElementById("amount");
  const categoryInput = document.getElementById("category");
  const noteInput = document.getElementById("note");
  const confirmButton = document.getElementById("confirm-transfer");
  let pendingTransfer = null;

  document.getElementById("transfer-balance").textContent = formatCurrency(data.account.balance);
  document.getElementById("transfer-account-mask").textContent = maskAccount(data.account.number);

  function setFieldError(input, errorId, message) {
    input.classList.toggle("invalid", Boolean(message));
    input.setAttribute("aria-invalid", String(Boolean(message)));
    document.getElementById(errorId).textContent = message;
  }

  function validateTransfer() {
    const amount = Number(amountInput.value);
    const recipient = recipientInput.value.trim();
    const account = accountInput.value.trim();
    let valid = true;

    setFieldError(recipientInput, "recipient-error", "");
    setFieldError(accountInput, "account-error", "");
    setFieldError(amountInput, "amount-error", "");

    if (recipient.length < 2) {
      setFieldError(recipientInput, "recipient-error", "Enter the recipient's full name.");
      valid = false;
    }

    if (account.length < 4 || (!account.includes("@") && !/^[\d\s-]+$/.test(account))) {
      setFieldError(accountInput, "account-error", "Enter a valid account number or email.");
      valid = false;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setFieldError(amountInput, "amount-error", "Enter an amount greater than ₱0.00.");
      valid = false;
    } else if (amount > data.account.balance) {
      setFieldError(amountInput, "amount-error", "This amount is higher than your available balance.");
      valid = false;
    }

    return valid;
  }

  function showTransferStep(step) {
    const reviewing = step === 2;
    details.classList.toggle("hidden", reviewing);
    review.classList.toggle("hidden", !reviewing);
    document.querySelector("[data-step-dot='1']").classList.toggle("active", true);
    document.querySelector("[data-step-dot='2']").classList.toggle("active", reviewing);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!validateTransfer()) return;

    pendingTransfer = {
      recipient: recipientInput.value.trim(),
      accountNumber: accountInput.value.trim(),
      amount: Math.round(Number(amountInput.value) * 100) / 100,
      category: categoryInput.value,
      note: noteInput.value.trim()
    };

    document.getElementById("review-amount").textContent = formatCurrency(pendingTransfer.amount);
    document.getElementById("review-recipient").textContent = pendingTransfer.recipient;
    document.getElementById("review-account").textContent = pendingTransfer.accountNumber;
    document.getElementById("review-from-account").textContent = maskAccount(data.account.number);
    document.getElementById("review-category").textContent = pendingTransfer.category;
    document.getElementById("review-note").textContent = pendingTransfer.note || "No note";
    showTransferStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  document.getElementById("edit-transfer").addEventListener("click", () => {
    showTransferStep(1);
  });

  confirmButton.addEventListener("click", () => {
    const errorMessage = document.getElementById("transfer-error");

    if (!pendingTransfer) {
      errorMessage.textContent = "Transfer details are missing. Return to the form and try again.";
      errorMessage.classList.remove("hidden");
      return;
    }

    const latestData = getBankData();
    if (pendingTransfer.amount > latestData.account.balance) {
      errorMessage.textContent = "Your available balance changed. Edit the transfer amount and try again.";
      errorMessage.classList.remove("hidden");
      data.account.balance = latestData.account.balance;
      return;
    }

    confirmButton.disabled = true;
    confirmButton.textContent = "Sending...";
    latestData.account.balance = Math.round((latestData.account.balance - pendingTransfer.amount) * 100) / 100;
    latestData.transactions.unshift({
      id: `tx-${Date.now()}`,
      date: localDateString(),
      description: pendingTransfer.recipient,
      note: pendingTransfer.note || `Sent to ${pendingTransfer.accountNumber}`,
      category: pendingTransfer.category,
      amount: -pendingTransfer.amount
    });
    saveBankData(latestData);
    setFlashMessage(`${formatCurrency(pendingTransfer.amount)} sent to ${pendingTransfer.recipient}.`);
    window.location.href = "dashboard.html";
  });
}

function setupTransactions(data) {
  if (document.body.dataset.page !== "transactions") return;

  const list = document.getElementById("all-transactions");
  const emptyState = document.getElementById("empty-transactions");
  const searchInput = document.getElementById("transaction-search");
  const typeInput = document.getElementById("transaction-type");
  const categoryInput = document.getElementById("transaction-category");
  const pagination = document.getElementById("pagination");
  const pageSize = 7;
  let currentPage = 1;
  let filteredTransactions = data.transactions.slice();
  const totals = monthTotals(data.transactions);

  document.getElementById("transactions-balance").textContent = formatCurrency(data.account.balance);
  document.getElementById("transactions-income").textContent = formatCurrency(totals.income);
  document.getElementById("transactions-spending").textContent = formatCurrency(totals.spending);

  [...new Set(data.transactions.map((transaction) => transaction.category))]
    .sort()
    .forEach((category) => {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      categoryInput.appendChild(option);
    });

  function renderPagination(totalPages) {
    pagination.replaceChildren();
    if (totalPages <= 1) return;

    const previous = document.createElement("button");
    previous.type = "button";
    previous.textContent = "Prev";
    previous.disabled = currentPage === 1;
    previous.addEventListener("click", () => {
      currentPage -= 1;
      render();
    });
    pagination.appendChild(previous);

    for (let page = 1; page <= totalPages; page += 1) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = String(page);
      button.classList.toggle("active", page === currentPage);
      button.setAttribute("aria-label", `Page ${page}`);
      button.addEventListener("click", () => {
        currentPage = page;
        render();
      });
      pagination.appendChild(button);
    }

    const next = document.createElement("button");
    next.type = "button";
    next.textContent = "Next";
    next.disabled = currentPage === totalPages;
    next.addEventListener("click", () => {
      currentPage += 1;
      render();
    });
    pagination.appendChild(next);
  }

  function render() {
    const search = searchInput.value.trim().toLowerCase();
    const type = typeInput.value;
    const category = categoryInput.value;

    filteredTransactions = data.transactions.filter((transaction) => {
      const searchable = `${transaction.description} ${transaction.note} ${transaction.category}`.toLowerCase();
      const matchesSearch = !search || searchable.includes(search);
      const matchesType = type === "all"
        || (type === "income" && transaction.amount >= 0)
        || (type === "expense" && transaction.amount < 0);
      const matchesCategory = category === "all" || transaction.category === category;
      return matchesSearch && matchesType && matchesCategory;
    });

    const totalPages = Math.ceil(filteredTransactions.length / pageSize);
    currentPage = Math.max(1, Math.min(currentPage, totalPages || 1));
    const startIndex = (currentPage - 1) * pageSize;
    const visibleTransactions = filteredTransactions.slice(startIndex, startIndex + pageSize);

    list.replaceChildren();
    visibleTransactions.forEach((transaction) => {
      list.appendChild(createTransactionItem(transaction));
    });

    document.getElementById("results-count").textContent = `${filteredTransactions.length} ${filteredTransactions.length === 1 ? "transaction" : "transactions"}`;
    emptyState.classList.toggle("hidden", filteredTransactions.length > 0);
    list.classList.toggle("hidden", filteredTransactions.length === 0);
    renderPagination(totalPages);
  }

  [searchInput, typeInput, categoryInput].forEach((control) => {
    control.addEventListener(control === searchInput ? "input" : "change", () => {
      currentPage = 1;
      render();
    });
  });

  document.getElementById("clear-filters").addEventListener("click", () => {
    searchInput.value = "";
    typeInput.value = "all";
    categoryInput.value = "all";
    currentPage = 1;
    render();
  });

  document.getElementById("export-transactions").addEventListener("click", () => {
    const escapeCsv = (value) => `"${String(value).replaceAll("\"", "\"\"")}"`;
    const rows = [
      ["Date", "Description", "Category", "Note", "Amount (PHP)"],
      ...filteredTransactions.map((transaction) => [
        transaction.date,
        transaction.description,
        transaction.category,
        transaction.note,
        transaction.amount.toFixed(2)
      ])
    ];
    const csv = rows.map((row) => row.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `global-bank-transactions-${localDateString()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(`${filteredTransactions.length} transactions exported.`);
  });

  render();
}

document.addEventListener("DOMContentLoaded", () => {
  const isProtectedPage = Boolean(document.body.dataset.page);

  setupTheme();

  if (isProtectedPage && !isAuthenticated()) {
    window.location.replace("index.html");
    return;
  }

  setupLogin();
  if (!isProtectedPage) return;

  const data = getBankData();
  setupNavigation();
  setupDashboard(data);
  setupTransfer(data);
  setupTransactions(data);
  showPendingFlash();
});
