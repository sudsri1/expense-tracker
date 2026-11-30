import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const API_BASE = `${API_URL}/api`;
const api = axios.create({ baseURL: API_BASE });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  // Auth form state
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Tracker state
  const [transactions, setTransactions] = useState([]);
  const [text, setText] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
    setTransactions([]);
  }, []);

  const fetchTransactions = useCallback(async () => {
    try {
      const res = await api.get('/transactions');
      setTransactions(res.data.data);
    } catch (err) {
      if (err.response?.status === 401) logout();
      else console.error('Error fetching transactions:', err);
    }
  }, [logout]);

  useEffect(() => {
    if (token) fetchTransactions();
  }, [token, fetchTransactions]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = isRegister ? '/auth/register' : '/auth/login';
    const payload = isRegister ? { name, email, password } : { email, password };

    try {
      const res = await axios.post(`${API_BASE}${endpoint}`, payload);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setToken(res.data.token);
      setUser(res.data.user);
      setName('');
      setEmail('');
      setPassword('');
    } catch (err) {
      setAuthError(err.response?.data?.error || 'Authentication failed.');
    }
  };

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    if (!text || !amount) return;

    try {
      const res = await api.post('/transactions', {
        text,
        amount: parseFloat(amount),
        category,
      });
      setTransactions([res.data.data, ...transactions]);
      setText('');
      setAmount('');
    } catch (err) {
      if (err.response?.status === 401) logout();
      else console.error('Error adding transaction:', err);
    }
  };

  const deleteTransaction = async (id) => {
    try {
      await api.delete(`/transactions/${id}`);
      setTransactions(transactions.filter((t) => t.id !== id));
    } catch (err) {
      if (err.response?.status === 401) logout();
      else console.error('Error deleting transaction:', err);
    }
  };

  if (!token) {
    return (
      // Inside the !token login/register return block:
      <div className="auth-container">
        <h2>{isRegister ? 'Create Account' : 'Sign In'}</h2>
        {authError && <p className="error-text">{authError}</p>}
        <form onSubmit={handleAuthSubmit} className="stack-form">
          {isRegister && (
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit" className="primary-btn">
            {isRegister ? 'Register' : 'Login'}
          </button>
        </form>
        <button
          type="button"
          onClick={() => {
            setIsRegister(!isRegister);
            setAuthError('');
          }}
          className="link-btn"
        >
          {isRegister ? 'Already have an account? Sign in' : 'Need an account? Register'}
        </button>
      </div>
    );
  }

  const amounts = transactions.map((t) => Number(t.amount));
  const total = amounts.reduce((acc, item) => acc + item, 0).toFixed(2);
  const income = amounts.filter((item) => item > 0).reduce((acc, item) => acc + item, 0).toFixed(2);
  const expense = (amounts.filter((item) => item < 0).reduce((acc, item) => acc + item, 0) * -1).toFixed(2);

  return (
    // Inside the authenticated dashboard return block:
    <div className="app-container">
      <div className="app-header">
        <h2>Expense Tracker</h2>
        <div className="user-controls">
          <span className="user-name">{user?.name}</span>
          <button type="button" onClick={logout} className="secondary-btn">Logout</button>
        </div>
      </div>

      <div className="balance-card">
        <h4>YOUR BALANCE</h4>
        <h1 className="balance-amount">₹{total}</h1>
        <div className="summary-row">
          <div>
            <strong>INCOME</strong>
            <p className="income-text">+₹{income}</p>
          </div>
          <div>
            <strong>EXPENSE</strong>
            <p className="expense-text">-₹{expense}</p>
          </div>
        </div>
      </div>

      <h3>Add New Transaction</h3>
      <form onSubmit={handleAddTransaction} className="stack-form">
        <input
          type="text"
          placeholder="Description (e.g., Salary, Groceries)"
          value={text}
          onChange={(e) => setText(e.target.value)}
          required
        />
        <input
          type="number"
          step="0.01"
          placeholder="Amount (- for expense, + for income)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="Food">Food</option>
          <option value="Rent">Rent</option>
          <option value="Salary">Salary</option>
          <option value="Utilities">Utilities</option>
          <option value="Entertainment">Entertainment</option>
          <option value="Health">Health</option>
          <option value="Medical">Medical</option>
          <option value="Vehicle">Vehicle</option>
          <option value="Electronics">Electronics</option>
        </select>
        <button type="submit" className="primary-btn">
          Add Transaction
        </button>
      </form>

      <h3>History</h3>
      <ul className="tx-list">
        {transactions.map((t) => (
          <li
            key={t.id}
            className={`tx-item ${t.amount < 0 ? 'expense' : 'income'}`}
          >
            <span>
              <strong>{t.text}</strong> <small>({t.category})</small>
            </span>
            <span className="tx-right">
              {t.amount < 0 ? '-' : '+'}₹{Math.abs(t.amount)}
              <button
                type="button"
                onClick={() => deleteTransaction(t.id)}
                className="delete-btn"
              >
                X
              </button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;