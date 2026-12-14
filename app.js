// State Management & LocalStorage
let transactions = JSON.parse(localStorage.getItem('sleek_transactions')) || [
    { id: '1', description: 'Monthly Salary', category: 'Salary', amount: 3500, type: 'income', date: '2023-10-01' },
    { id: '2', description: 'Grocery Store', category: 'Food', amount: 120.50, type: 'expense', date: '2023-10-05' },
    { id: '3', description: 'Electricity Bill', category: 'Utilities', amount: 85.20, type: 'expense', date: '2023-10-08' },
    { id: '4', description: 'Freelance Project', category: 'Freelance', amount: 600, type: 'income', date: '2023-10-12' },
    { id: '5', description: 'Dinner with Friends', category: 'Food', amount: 65.00, type: 'expense', date: '2023-10-15' }
];

let categoryChartInstance = null;
let monthlyChartInstance = null;

const expenseCategories = ['Food', 'Utilities', 'Entertainment', 'Rent', 'Transport', 'Shopping', 'Other'];
const incomeCategories = ['Salary', 'Freelance', 'Investments', 'Gift', 'Other'];

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('date').valueAsDate = new Date();
    updateCategoryOptions();
    refreshUI();
});

// Modal Controls
function openModal() {
    document.getElementById('transactionModal').classList.remove('hidden');
    document.getElementById('transactionModal').classList.add('flex');
}

function closeModal() {
    document.getElementById('transactionModal').classList.remove('flex');
    document.getElementById('transactionModal').classList.add('hidden');
    document.getElementById('transactionForm').reset();
    document.getElementById('date').valueAsDate = new Date();
    updateCategoryOptions();
}

function updateCategoryOptions() {
    const type = document.getElementById('type').value;
    const categorySelect = document.getElementById('category');
    categorySelect.innerHTML = '';
    
    const categories = type === 'income' ? incomeCategories : expenseCategories;
    categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        categorySelect.appendChild(option);
    });
}

// Add Transaction
function addTransaction(e) {
    e.preventDefault();
    
    const newTx = {
        id: Date.now().toString(),
        description: document.getElementById('description').value,
        amount: parseFloat(document.getElementById('amount').value),
        type: document.getElementById('type').value,
        category: document.getElementById('category').value,
        date: document.getElementById('date').value
    };

    transactions.unshift(newTx);
    saveAndRefresh();
    closeModal();
}

// Delete Transaction
function deleteTransaction(id) {
    transactions = transactions.filter(t => t.id !== id);
    saveAndRefresh();
}

// Reset Data
function resetData() {
    if (confirm('Are you sure you want to reset all transactions to default?')) {
        localStorage.removeItem('sleek_transactions');
        transactions = [
            { id: '1', description: 'Monthly Salary', category: 'Salary', amount: 3500, type: 'income', date: '2023-10-01' },
            { id: '2', description: 'Grocery Store', category: 'Food', amount: 120.50, type: 'expense', date: '2023-10-05' }
        ];
        saveAndRefresh();
    }
}

// Save to LocalStorage
function saveAndRefresh() {
    localStorage.setItem('sleek_transactions', JSON.stringify(transactions));
    refreshUI();
}

// Refresh UI (Summary, Table, Charts)
function refreshUI() {
    updateSummary();
    filterTransactions();
    updateCharts();
}

// Update Summary Cards
function updateSummary() {
    const totalIncome = transactions
        .filter(t => t.type === 'income')
        .reduce((acc, t) => acc + t.amount, 0);

    const totalExpense = transactions
        .filter(t => t.type === 'expense')
        .reduce((acc, t) => acc + t.amount, 0);

    const totalBalance = totalIncome - totalExpense;

    document.getElementById('totalBalance').textContent = `$${totalBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    document.getElementById('totalIncome').textContent = `$${totalIncome.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    document.getElementById('totalExpense').textContent = `$${totalExpense.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Filter & Render Table
function filterTransactions() {
    const searchQuery = document.getElementById('searchInput').value.toLowerCase();
    const filterType = document.getElementById('filterType').value;

    const filtered = transactions.filter(t => {
        const matchesSearch = t.description.toLowerCase().includes(searchQuery) || t.category.toLowerCase().includes(searchQuery);
        const matchesType = filterType === 'all' || t.type === filterType;
        return matchesSearch && matchesType;
    });

    const tbody = document.getElementById('transactionTableBody');
    tbody.innerHTML = '';

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center py-8 text-gray-400">No transactions found</td></tr>`;
        return;
    }

    filtered.forEach(t => {
        const isIncome = t.type === 'income';
        const row = document.createElement('tr');
        row.className = 'hover:bg-gray-50/80 transition';
        row.innerHTML = `
            <td class="py-4 px-6 font-medium text-gray-900">${escapeHtml(t.description)}</td>
            <td class="py-4 px-6">
                <span class="px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">${escapeHtml(t.category)}</span>
            </td>
            <td class="py-4 px-6 text-gray-500">${t.date}</td>
            <td class="py-4 px-6 font-semibold ${isIncome ? 'text-emerald-600' : 'text-rose-600'}">
                ${isIncome ? '+' : '-'}$${t.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
            <td class="py-4 px-6 text-right">
                <button onclick="deleteTransaction('${t.id}')" class="text-gray-400 hover:text-rose-600 transition p-1.5 rounded-lg hover:bg-rose-50">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Update Charts
function updateCharts() {
    // 1. Category Chart (Expenses only)
    const expenseData = {};
    transactions.filter(t => t.type === 'expense').forEach(t => {
        expenseData[t.category] = (expenseData[t.category] || 0) + t.amount;
    });

    const catLabels = Object.keys(expenseData);
    const catValues = Object.values(expenseData);

    const ctxCat = document.getElementById('categoryChart').getContext('2d');
    if (categoryChartInstance) categoryChartInstance.destroy();

    categoryChartInstance = new Chart(ctxCat, {
        type: 'doughnut',
        data: {
            labels: catLabels.length ? catLabels : ['No Data'],
            datasets: [{
                data: catValues.length ? catValues : [1],
                backgroundColor: [
                    '#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#64748b'
                ],
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        boxWidth: 12,
                        font: { family: 'inherit', size: 12 }
                    }
                }
            }
        }
    });

    // 2. Monthly Trend Chart
    const monthlyData = {};
    transactions.forEach(t => {
        const month = t.date.substring(0, 7); // YYYY-MM
        if (!monthlyData[month]) monthlyData[month] = { income: 0, expense: 0 };
        if (t.type === 'income') monthlyData[month].income += t.amount;
        else monthlyData[month].expense += t.amount;
    });

    const sortedMonths = Object.keys(monthlyData).sort();
    const monthIncome = sortedMonths.map(m => monthlyData[m].income);
    const monthExpense = sortedMonths.map(m => monthlyData[m].expense);

    const ctxMonth = document.getElementById('monthlyChart').getContext('2d');
    if (monthlyChartInstance) monthlyChartInstance.destroy();

    monthlyChartInstance = new Chart(ctxMonth, {
        type: 'bar',
        data: {
            labels: sortedMonths.length ? sortedMonths : ['No Data'],
            datasets: [
                {
                    label: 'Income',
                    data: sortedMonths.length ? monthIncome : [0],
                    backgroundColor: '#10b981',
                    borderRadius: 6
                },
                {
                    label: 'Expense',
                    data: sortedMonths.length ? monthExpense : [0],
                    backgroundColor: '#f43f5e',
                    borderRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        boxWidth: 12,
                        font: { family: 'inherit', size: 12 }
                    }
                }
            },
            scales: {
                x: { grid: { display: false } },
                y: { grid: { color: '#f1f5f9' }, ticks: { beginAtZero: true } }
            }
        }
    });
}

// Helper to prevent XSS
function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}