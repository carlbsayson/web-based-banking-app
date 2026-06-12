// Simulated banking data
const STORE_KEY = 'bank_data';

function getBankData() {
  const data = localStorage.getItem(STORE_KEY);
  if (data) {
    return JSON.parse(data);
  }
  const defaultData = {
    balance: 5432.10,
    transactions: [
      { id: 1, date: '2026-06-12', description: 'Grocery Store', amount: -65.40 },
      { id: 2, date: '2026-06-10', description: 'Salary Deposit', amount: 3000.00 },
      { id: 3, date: '2026-06-08', description: 'Electric Bill', amount: -120.00 }
    ]
  };
  localStorage.setItem(STORE_KEY, JSON.stringify(defaultData));
  return defaultData;
}

function saveBankData(data) {
  localStorage.setItem(STORE_KEY, JSON.stringify(data));
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

document.addEventListener('DOMContentLoaded', () => {
  // Login Page Handle
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      localStorage.setItem('bank_logged_in', 'true');
      window.location.href = 'dashboard.html';
    });
  }

  // Auth check for protected pages
  if (window.location.pathname.endsWith('dashboard.html') || window.location.pathname.endsWith('transactions.html') || window.location.pathname.endsWith('transfer.html')) {
    if (localStorage.getItem('bank_logged_in') !== 'true') {
      window.location.href = 'index.html';
    }
  }

  // Logout Handle
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      localStorage.removeItem('bank_logged_in');
      window.location.href = 'index.html';
    });
  }

  // Dashboard logic
  const balanceEl = document.getElementById('balance-display');
  const recentList = document.getElementById('recent-transactions');
  if (balanceEl && recentList) {
    const data = getBankData();
    balanceEl.textContent = formatCurrency(data.balance);
    
    // show up to 3 recent
    data.transactions.slice(0, 3).forEach(t => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${t.date}</td><td>${t.description}</td><td style="color: ${t.amount < 0 ? 'red' : 'green'}">${formatCurrency(t.amount)}</td>`;
      recentList.appendChild(tr);
    });
  }

  // Transactions logic
  const allList = document.getElementById('all-transactions');
  if (allList) {
    const data = getBankData();
    data.transactions.forEach(t => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${t.date}</td><td>${t.description}</td><td style="color: ${t.amount < 0 ? 'red' : 'green'}">${formatCurrency(t.amount)}</td>`;
      allList.appendChild(tr);
    });
  }

  // Transfer logic
  const transferForm = document.getElementById('transfer-form');
  if (transferForm) {
    const transferBalance = document.getElementById('transfer-balance');
    const data = getBankData();
    if(transferBalance) transferBalance.textContent = formatCurrency(data.balance);

    transferForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const rawAmount = document.getElementById('amount').value;
      const amount = parseFloat(rawAmount);
      const recipient = document.getElementById('recipient').value;

      if (amount <= 0 || amount > data.balance) {
        alert('Invalid amount or insufficient funds.');
        return;
      }

      data.balance -= amount;
      data.transactions.unshift({
        id: Date.now(),
        date: new Date().toISOString().split('T')[0],
        description: `Transfer to ${recipient}`,
        amount: -amount
      });

      saveBankData(data);
      alert('Transfer successful!');
      window.location.href = 'dashboard.html';
    });
  }
});