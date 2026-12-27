import React, { useEffect, useMemo, useState } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import {
  BarChart3, Boxes, BrainCircuit, ChevronRight, CircleDollarSign, GraduationCap,
  Languages, LayoutDashboard, LogOut, Menu, MessageSquareText, PackagePlus,
  ReceiptText, Search, ShoppingCart, Star, Store, Truck, Users, Volume2,
  WalletCards, X,
} from 'lucide-react';
import {
  Chart as ChartJS, ArcElement, BarElement, CategoryScale, LinearScale,
  Tooltip, Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { api } from './services/api';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const translations = {
  English: {
    dashboard: 'Dashboard', inventory: 'Inventory', sales: 'Sales', customers: 'Khata',
    expenses: 'Expenses', suppliers: 'Suppliers', recommendations: 'AI Suggestions',
    targets: 'Monthly Targets', reviews: 'Reviews', training: 'Learn', welcome: 'Welcome',
    todays: "Today's business", add: 'Add', search: 'Search',
  },
  Hindi: {
    dashboard: 'डैशबर्ड', inventory: 'स्टॉक', sales: 'बिक्री', customers: 'खाता',
    expenses: 'खर्च', suppliers: 'आपूर्तिकर्ता', recommendations: 'AI सुझाव',
    targets: 'मासिक लक्ष्य', reviews: 'समीक्षा', training: 'सीखें', welcome: 'नमस्ते',
    todays: 'आज का कारोबार', add: 'जोड़ें', search: 'खोजें',
  },
  Kannada: {
    dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', inventory: 'ಸಂಗ್ರಹ', sales: 'ಮಾರಾಟ', customers: 'ಖಾತೆ',
    expenses: 'ಖರ್ಚು', suppliers: 'ಸರಬರಾಜುದಾರರು', recommendations: 'AI ಸಲಹೆಗಳು',
    targets: 'ಮಾಸಿಕ ಗುರಿ', reviews: 'ಅಭಿಪ್ರಾಯ', training: 'ಕಲಿಯಿರಿ', welcome: 'ಸ್ವಾಗತ',
    todays: 'ಇಂದು ವ್ಯಾಪಾರ', add: 'ಸೇರಿಸಿ', search: 'ಹುಡುಕಿ',
  },
};

const navItems = [
  ['dashboard', LayoutDashboard], ['inventory', Boxes], ['sales', ShoppingCart],
  ['customers', WalletCards], ['expenses', ReceiptText], ['suppliers', Truck],
  ['recommendations', BrainCircuit], ['targets', BarChart3], ['reviews', Star],
  ['training', GraduationCap],
];

function getStatus(product) {
  if (product.quantity <= 0) return 'Out of stock';
  if (product.quantity <= product.minimum_quantity) return 'Low stock';
  if (product.expiry_date) {
    const days = (new Date(product.expiry_date) - new Date()) / 86400000;
    if (days < 0) return 'Expired';
    if (days <= 7) return 'Expiring';
  }
  return 'Healthy';
}

function money(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('srs_token'));
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState('English');
  const [simpleMode, setSimpleMode] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (token) api.me().then(setUser).catch(() => {
      localStorage.removeItem('srs_token');
      setToken(null);
    });
  }, [token]);

  function login(nextToken, nextUser) {
    localStorage.setItem('srs_token', nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }

  function logout() {
    localStorage.removeItem('srs_token');
    setToken(null);
    setUser(null);
    navigate('/');
  }

  if (!token) return <Login onLogin={login} />;
  if (!user) return <div className="loading"><Store size={48} /> Loading your shop...</div>;
  if (user.role !== 'shopkeeper' && user.role !== 'admin') {
    return <RoleHome user={user} language={language} onLogout={logout} />;
  }
  return (
    <ShopApp
      user={user}
      language={language}
      setLanguage={setLanguage}
      simpleMode={simpleMode}
      setSimpleMode={setSimpleMode}
      onLogout={logout}
    />
  );
}

function Login({ onLogin }) {
  const [form, setForm] = useState({ email: 'shopkeeper@demo.com', password: 'demo123' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [register, setRegister] = useState(false);
  const [registration, setRegistration] = useState({
    name: '', email: '', password: '', shop_name: '', business_type: 'Kirana / Grocery shop',
    location: '', village: '', language: 'English',
  });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = register
        ? await api.register(registration)
        : await api.login(form.email, form.password);
      localStorage.setItem('srs_token', result.access_token);
      const me = await api.me();
      onLogin(result.access_token, me);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function demo(role) {
    const emails = {
      shopkeeper: 'shopkeeper@demo.com', customer: 'customer@demo.com',
      supplier: 'supplier@demo.com', delivery: 'delivery@demo.com', admin: 'admin@demo.com',
    };
    setForm({ email: emails[role], password: 'demo123' });
  }

  return (
    <div className="login-page">
      <section className="login-brand">
        <div className="brand-icon"><Store /></div>
        <h1>Smart Rural Shop</h1>
        <p>Simple digital tools for stronger rural businesses.</p>
        <div className="feature-pills">
          <span>Stock & expiry</span><span>Profit tracking</span><span>Customer khata</span>
          <span>AI recommendations</span>
        </div>
      </section>
      <section className="login-card">
        <h2>{register ? 'Create your shop' : 'Welcome back'}</h2>
        <p>{register ? 'Tell us about your business' : 'Sign in to manage your shop'}</p>
        <form onSubmit={submit}>
          {register ? (
            <>
              <input required placeholder="Your name" value={registration.name}
                onChange={(e) => setRegistration({ ...registration, name: e.target.value })} />
              <input required type="email" placeholder="Email" value={registration.email}
                onChange={(e) => setRegistration({ ...registration, email: e.target.value })} />
              <input required type="password" placeholder="Password" value={registration.password}
                onChange={(e) => setRegistration({ ...registration, password: e.target.value })} />
              <input required placeholder="Shop name" value={registration.shop_name}
                onChange={(e) => setRegistration({ ...registration, shop_name: e.target.value })} />
              <select value={registration.business_type}
                onChange={(e) => setRegistration({ ...registration, business_type: e.target.value })}>
                {['Kirana / Grocery shop', 'Dairy shop', 'Vegetable and fruit shop', 'Medical shop',
                  'Bakery', 'General store', 'Stationery shop', 'Hardware shop'].map((x) => <option key={x}>{x}</option>)}
              </select>
              <input required placeholder="Village / locality" value={registration.village}
                onChange={(e) => setRegistration({ ...registration, village: e.target.value })} />
              <input required placeholder="Shop location" value={registration.location}
                onChange={(e) => setRegistration({ ...registration, location: e.target.value })} />
            </>
          ) : (
            <>
              <label>Email</label>
              <input required type="email" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <label>Password</label>
              <input required type="password" value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </>
          )}
          {error && <div className="error">{error}</div>}
          <button className="primary" disabled={busy}>{busy ? 'Please wait...' : register ? 'Create shop' : 'Sign in'}</button>
        </form>
        <button className="link" onClick={() => setRegister(!register)}>
          {register ? 'Already have an account? Sign in' : 'New shop? Create account'}
        </button>
        {!register && (
          <div className="demo-logins">
            <small>Demo login (password: demo123)</small>
            <div>{['shopkeeper', 'customer', 'supplier', 'delivery', 'admin'].map((role) =>
              <button key={role} onClick={() => demo(role)}>{role}</button>)}</div>
          </div>
        )}
      </section>
    </div>
  );
}

function ShopApp({ user, language, setLanguage, simpleMode, setSimpleMode, onLogout }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('dashboard');
  const t = translations[language];

  function speak(text) {
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
      speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    }
  }

  function voiceCommand() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Voice input is not supported in this browser. Use Chrome for voice assistance.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = language === 'Hindi' ? 'hi-IN' : language === 'Kannada' ? 'kn-IN' : 'en-IN';
    recognition.onresult = (event) => {
      const command = event.results[0][0].transcript.toLowerCase();
      if (command.includes('stock') || command.includes('inventory')) setActive('inventory');
      else if (command.includes('sale') || command.includes('profit')) setActive('sales');
      else if (command.includes('payment') || command.includes('credit')) setActive('customers');
      else if (command.includes('purchase') || command.includes('recommend')) setActive('recommendations');
      else setActive('dashboard');
      speak(`Opening ${command}`);
    };
    recognition.start();
  }

  const content = {
    dashboard: <Dashboard language={language} />,
    inventory: <Inventory />,
    sales: <Sales />,
    customers: <Customers />,
    expenses: <Expenses />,
    suppliers: <Suppliers />,
    recommendations: <Recommendations />,
    targets: <Targets />,
    reviews: <Reviews />,
    training: <Training />,
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-brand"><Store /><span>Smart Rural Shop</span><button onClick={() => setOpen(false)}><X /></button></div>
        <nav>
          {navItems.map(([key, Icon]) =>
            <button key={key} className={active === key ? 'active' : ''} onClick={() => { setActive(key); setOpen(false); }}>
              <Icon /><span>{t[key]}</span>
            </button>)}
        </nav>
        <div className="sidebar-footer">
          <button onClick={onLogout}><LogOut /> <span>Sign out</span></button>
        </div>
      </aside>
      <main>
        <header>
          <button className="menu" onClick={() => setOpen(true)}><Menu /></button>
          <div>
            <small>{t.welcome}, {user.name}</small>
            <h1>{t[active]}</h1>
          </div>
          <div className="header-actions">
            <button onClick={voiceCommand} title="Voice assistant"><Volume2 /></button>
            <select value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Language">
              <option>English</option><option>Hindi</option><option>Kannada</option>
            </select>
            <button className={`mode ${simpleMode ? 'on' : ''}`} onClick={() => setSimpleMode(!simpleMode)}>
              {simpleMode ? 'Simple mode' : 'Advanced mode'}
            </button>
          </div>
        </header>
        <div className="page">{content[active]}</div>
      </main>
      <button className="voice-fab" onClick={voiceCommand}><Volume2 /> Voice help</button>
    </div>
  );
}

function Dashboard({ language }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api.dashboard().then(setData).catch((e) => setError(e.message));
  }, []);
  if (error) return <div className="error">{error}</div>;
  if (!data) return <div className="loading">Preparing dashboard...</div>;
  const cards = [
    ['Total sales', money(data.total_sales), ShoppingCart, 'green'],
    ['Net profit', money(data.total_profit), CircleDollarSign, 'blue'],
    ['Inventory value', money(data.inventory_value), Boxes, 'purple'],
    ['Pending credit', money(data.pending_credit), WalletCards, 'orange'],
  ];
  const chartData = {
    labels: ['Sales', 'Expenses', 'Profit'],
    datasets: [{ label: '₹', data: [data.total_sales, data.total_expenses, data.total_profit],
      backgroundColor: ['#16794c', '#ef9b32', '#3c77d1'], borderRadius: 8 }],
  };
  const stockData = {
    labels: ['Healthy', 'Low stock', 'Expiring'],
    datasets: [{ data: [data.total_products - data.low_stock - data.expiring, data.low_stock, data.expiring],
      backgroundColor: ['#16794c', '#ef9b32', '#d94141'] }],
  };
  return (
    <>
      <div className="hero">
        <div><small>{translations[language].todays}</small><h2>Keep your shop healthy and growing</h2>
          <p>Check your stock, sales and pending customer payments in one place.</p></div>
        <div className="hero-badge"><Store /><b>{data.total_products}</b><span>Products</span></div>
      </div>
      <div className="stat-grid">
        {cards.map(([label, value, Icon, color]) =>
          <div className="stat-card" key={label}><div className={`icon ${color}`}><Icon /></div>
            <small>{label}</small><strong>{value}</strong></div>)}
      </div>
      <div className="alert-row">
        <Alert type="warning" title={`${data.low_stock} products need reorder`} text="Purchase before they go out of stock." />
        <Alert type="danger" title={`${data.expiring} products expire soon`} text="Review expiry alerts and offer discounts." />
      </div>
      <div className="chart-grid">
        <section className="panel"><h3>Business overview</h3><Bar data={chartData} options={{ responsive: true, plugins: { legend: { display: false } } }} /></section>
        <section className="panel"><h3>Stock health</h3><Doughnut data={stockData} options={{ responsive: true }} /></section>
      </div>
    </>
  );
}

function Alert({ type, title, text }) {
  return <div className={`alert ${type}`}><div><b>{title}</b><span>{text}</span></div><ChevronRight /></div>;
}

function PageHeader({ title, description, action }) {
  return <div className="page-header"><div><h2>{title}</h2><p>{description}</p></div>{action}</div>;
}

function Inventory() {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({
    name: '', category: 'Staples', purchase_price: '', selling_price: '', quantity: '',
    minimum_quantity: 5, supplier_name: '', expiry_date: '', batch_number: '',
  });
  const [error, setError] = useState('');
  async function load() { try { setRows(await api.products()); } catch (e) { setError(e.message); } }
  useEffect(() => { load(); }, []);
  async function save(e) {
    e.preventDefault();
    try {
      await api.createProduct({
        ...form, purchase_price: Number(form.purchase_price), selling_price: Number(form.selling_price),
        quantity: Number(form.quantity), minimum_quantity: Number(form.minimum_quantity),
        expiry_date: form.expiry_date || null,
      });
      setShow(false);
      setForm({ name: '', category: 'Staples', purchase_price: '', selling_price: '', quantity: '',
        minimum_quantity: 5, supplier_name: '', expiry_date: '', batch_number: '' });
      load();
    } catch (e2) { setError(e2.message); }
  }
  async function remove(id) {
    if (confirm('Delete this product?')) {
      await api.deleteProduct(id);
      load();
    }
  }
  const filtered = rows.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <>
      <PageHeader title="Inventory" description="Add products and monitor stock health."
        action={<button className="primary" onClick={() => setShow(true)}><PackagePlus /> Add product</button>} />
      {error && <div className="error">{error}</div>}
      <div className="toolbar"><div className="search"><Search /><input placeholder="Search products"
        value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <button onClick={() => window.print()}>Print stock</button></div>
      <div className="table-wrap"><table><thead><tr><th>Product</th><th>Stock</th><th>Purchase</th>
        <th>Selling</th><th>Expiry</th><th>Status</th><th></th></tr></thead>
        <tbody>{filtered.map((p) => <tr key={p.id}><td><b>{p.name}</b><small>{p.category}</small></td>
          <td>{p.quantity}</td><td>{money(p.purchase_price)}</td><td>{money(p.selling_price)}</td>
          <td>{p.expiry_date ? new Date(p.expiry_date).toLocaleDateString() : '-'}</td>
          <td><span className={`badge ${getStatus(p).toLowerCase().replaceAll(' ', '-')}`}>{getStatus(p)}</span></td>
          <td><button className="danger-text" onClick={() => remove(p.id)}>Delete</button></td>
        </tr>)}</tbody></table></div>
      {show && <Modal title="Add new product" close={() => setShow(false)}>
        <form className="form-grid" onSubmit={save}>
          <input required placeholder="Product name" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {['Staples', 'Dairy', 'Personal Care', 'Vegetables', 'Medicine', 'Stationery'].map((x) => <option key={x}>{x}</option>)}
          </select>
          <input required type="number" min="0" placeholder="Purchase price" value={form.purchase_price}
            onChange={(e) => setForm({ ...form, purchase_price: e.target.value })} />
          <input required type="number" min="0" placeholder="Selling price" value={form.selling_price}
            onChange={(e) => setForm({ ...form, selling_price: e.target.value })} />
          <input required type="number" min="0" placeholder="Quantity" value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          <input required type="number" min="0" placeholder="Minimum quantity" value={form.minimum_quantity}
            onChange={(e) => setForm({ ...form, minimum_quantity: e.target.value })} />
          <input placeholder="Supplier" value={form.supplier_name}
            onChange={(e) => setForm({ ...form, supplier_name: e.target.value })} />
          <input type="date" value={form.expiry_date}
            onChange={(e) => setForm({ ...form, expiry_date: e.target.value })} />
          <input placeholder="Batch number" value={form.batch_number}
            onChange={(e) => setForm({ ...form, batch_number: e.target.value })} />
          <button className="primary">Save product</button>
        </form>
      </Modal>}
    </>
  );
}

function Sales() {
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [selected, setSelected] = useState({ product_id: '', quantity: 1, payment_method: 'Cash' });
  const [message, setMessage] = useState('');
  useEffect(() => { api.products().then(setProducts); api.sales().then(setSales); }, []);
  async function save(e) {
    e.preventDefault();
    try {
      await api.createSale({ items: [{ product_id: Number(selected.product_id), quantity: Number(selected.quantity) }],
        payment_method: selected.payment_method });
      setMessage('Sale recorded and stock updated.');
      api.products().then(setProducts);
      api.sales().then(setSales);
    } catch (e2) { setMessage(e2.message); }
  }
  return (
    <>
      <PageHeader title="Sales & billing" description="Record a sale and automatically update stock." />
      <div className="two-column">
        <section className="panel"><h3>New sale</h3><form className="form-grid" onSubmit={save}>
          <select required value={selected.product_id} onChange={(e) => setSelected({ ...selected, product_id: e.target.value })}>
            <option value="">Select product</option>{products.map((p) => <option value={p.id} key={p.id}>{p.name} - {p.quantity} available</option>)}
          </select>
          <input required type="number" min="0.1" step="0.1" value={selected.quantity}
            onChange={(e) => setSelected({ ...selected, quantity: e.target.value })} />
          <select value={selected.payment_method} onChange={(e) => setSelected({ ...selected, payment_method: e.target.value })}>
            <option>Cash</option><option>UPI</option><option>Card</option>
          </select>
          <button className="primary">Record sale</button>
        </form>{message && <div className="notice">{message}</div>}</section>
        <section className="panel"><h3>Recent sales</h3>
          {sales.slice(0, 6).map((s) => <div className="list-row" key={s.id}><div><b>Sale #{s.id}</b><small>{new Date(s.created_at).toLocaleString()}</small></div>
            <strong>{money(s.total)}</strong></div>)}
        </section>
      </div>
    </>
  );
}

function Customers() {
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [form, setForm] = useState({ name: '', phone: '' });
  const [credit, setCredit] = useState({ kind: 'payment', amount: '', note: '' });
  async function load() { setRows(await api.customers()); }
  useEffect(() => { load(); }, []);
  async function select(customer) {
    setSelected(customer);
    setTransactions(await api.creditTransactions(customer.id));
  }
  async function add(e) {
    e.preventDefault();
    await api.createCustomer(form);
    setForm({ name: '', phone: '' });
    load();
  }
  async function addCredit(e) {
    e.preventDefault();
    await api.createCredit(selected.id, { ...credit, amount: Number(credit.amount) });
    setCredit({ kind: 'payment', amount: '', note: '' });
    select(selected);
    load();
  }
  return (
    <>
      <PageHeader title="Digital Khata" description="Track customer credit and partial payments." />
      <div className="two-column">
        <section className="panel"><h3>Customers</h3>
          <form className="inline-form" onSubmit={add}><input required placeholder="Customer name" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} /><input required placeholder="Phone" value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })} /><button className="primary">Add</button></form>
          {rows.map((c) => <button className={`list-row clickable ${selected?.id === c.id ? 'selected' : ''}`} key={c.id}
            onClick={() => select(c)}><div><b>{c.name}</b><small>{c.phone}</small></div><strong>{money(c.balance)}</strong></button>)}
        </section>
        <section className="panel"><h3>{selected ? `${selected.name}'s statement` : 'Select a customer'}</h3>
          {selected && <>
            <form className="form-grid" onSubmit={addCredit}>
              <select value={credit.kind} onChange={(e) => setCredit({ ...credit, kind: e.target.value })}>
                <option value="payment">Payment received</option><option value="purchase">Credit purchase</option>
              </select>
              <input required type="number" min="1" placeholder="Amount" value={credit.amount}
                onChange={(e) => setCredit({ ...credit, amount: e.target.value })} />
              <input placeholder="Note" value={credit.note} onChange={(e) => setCredit({ ...credit, note: e.target.value })} />
              <button className="primary">Save transaction</button>
            </form>
            {transactions.map((t) => <div className="list-row" key={t.id}><div><b>{t.kind}</b><small>{t.note}</small></div>
              <strong className={t.kind === 'payment' ? 'positive' : 'negative'}>{t.kind === 'payment' ? '-' : '+'}{money(t.amount)}</strong></div>)}
          </>}
        </section>
      </div>
    </>
  );
}

function Expenses() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ category: 'Rent', amount: '', note: '' });
  async function load() { setRows(await api.expenses()); }
  useEffect(() => { load(); }, []);
  async function add(e) {
    e.preventDefault();
    await api.createExpense({ ...form, amount: Number(form.amount) });
    setForm({ category: 'Rent', amount: '', note: '' });
    load();
  }
  return <>
    <PageHeader title="Expenses" description="Record shop costs for accurate profit." />
    <div className="two-column">
      <section className="panel"><h3>Add expense</h3><form className="form-grid" onSubmit={add}>
        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          {['Rent', 'Electricity', 'Salary', 'Transportation', 'Packaging', 'Other'].map((x) => <option key={x}>{x}</option>)}
        </select>
        <input required type="number" min="1" placeholder="Amount" value={form.amount}
          onChange={(e) => setForm({ ...form, amount: e.target.value })} />
        <input placeholder="Note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        <button className="primary">Save expense</button>
      </form></section>
      <section className="panel"><h3>Expense history</h3>{rows.map((r) =>
        <div className="list-row" key={r.id}><div><b>{r.category}</b><small>{r.note || new Date(r.created_at).toLocaleDateString()}</small></div><strong>{money(r.amount)}</strong></div>)}</section>
    </div>
  </>;
}

function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState({ supplier_id: '', product_id: '', quantity: '' });
  async function load() {
    setSuppliers(await api.suppliers());
    setProducts(await api.products());
    setOrders(await api.supplierOrders());
  }
  useEffect(() => { load(); }, []);
  async function reorder(e) {
    e.preventDefault();
    await api.reorder({ ...form, supplier_id: Number(form.supplier_id), product_id: Number(form.product_id),
      quantity: Number(form.quantity) });
    load();
  }
  return <>
    <PageHeader title="Suppliers" description="Create reorder requests and track purchase status." />
    <div className="two-column">
      <section className="panel"><h3>Request a reorder</h3><form className="form-grid" onSubmit={reorder}>
        <select required value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}>
          <option value="">Select supplier</option>{suppliers.map((s) => <option value={s.id} key={s.id}>{s.name}</option>)}
        </select>
        <select required value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })}>
          <option value="">Select product</option>{products.map((p) => <option value={p.id} key={p.id}>{p.name}</option>)}
        </select>
        <input required type="number" min="1" placeholder="Quantity" value={form.quantity}
          onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
        <button className="primary">Send request</button>
      </form></section>
      <section className="panel"><h3>Supplier orders</h3>{orders.map((o) =>
        <div className="list-row" key={o.id}><div><b>Order #{o.id}</b><small>{o.quantity} units</small></div>
          <span className="badge low-stock">{o.status}</span></div>)}</section>
    </div>
  </>;
}

function Recommendations() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api.recommendations().then(setRows); }, []);
  return <>
    <PageHeader title="AI purchase recommendations" description="Estimated suggestions based on seasonal rules and locality." />
    <div className="recommend-grid">{rows.map((r) =>
      <section className="recommend-card" key={r.id}><div className="recommend-icon"><BrainCircuit /></div>
        <span className="badge healthy">{r.expected_demand} demand</span><h3>{r.product_name}</h3>
        <p>{r.reason}</p><dl><div><dt>Recommended quantity</dt><dd>{r.quantity}</dd></div>
          <div><dt>Estimated investment</dt><dd>{money(r.estimated_investment)}</dd></div></dl>
        <small>Estimated values - confirm with your sales history.</small></section>)}</div>
  </>;
}

function Targets() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ month: new Date().toISOString().slice(0, 7), sales_target: '',
    profit_target: '', expense_budget: '', customer_target: '' });
  async function load() { setRows(await api.targets()); }
  useEffect(() => { load(); }, []);
  async function save(e) {
    e.preventDefault();
    await api.createTarget({ ...form, sales_target: Number(form.sales_target),
      profit_target: Number(form.profit_target), expense_budget: Number(form.expense_budget),
      customer_target: Number(form.customer_target) });
    load();
  }
  return <>
    <PageHeader title="Monthly targets" description="Compare your goals with actual sales." />
    {rows.map((r) => <section className="panel target-panel" key={r.id}><div><h3>{r.month}</h3>
      <span>{r.achievement}% achieved</span></div><div className="progress"><i style={{ width: `${Math.min(r.achievement, 100)}%` }} /></div>
      <div className="target-stats"><div><small>Sales target</small><strong>{money(r.sales_target)}</strong></div>
        <div><small>Actual sales</small><strong>{money(r.actual_sales)}</strong></div>
        <div><small>Remaining</small><strong>{money(r.sales_target - r.actual_sales)}</strong></div></div></section>)}
    <section className="panel"><h3>Set or update target</h3><form className="form-grid" onSubmit={save}>
      <input required type="month" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} />
      <input required type="number" placeholder="Sales target" value={form.sales_target}
        onChange={(e) => setForm({ ...form, sales_target: e.target.value })} />
      <input required type="number" placeholder="Profit target" value={form.profit_target}
        onChange={(e) => setForm({ ...form, profit_target: e.target.value })} />
      <input required type="number" placeholder="Expense budget" value={form.expense_budget}
        onChange={(e) => setForm({ ...form, expense_budget: e.target.value })} />
      <input required type="number" placeholder="Customer target" value={form.customer_target}
        onChange={(e) => setForm({ ...form, customer_target: e.target.value })} />
      <button className="primary">Save target</button>
    </form></section>
  </>;
}

function Reviews() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ customer_name: '', rating: 5, comment: '' });
  async function load() { setRows(await api.reviews()); }
  useEffect(() => { load(); }, []);
  async function add(e) {
    e.preventDefault();
    await api.createReview({ ...form, rating: Number(form.rating) });
    setForm({ customer_name: '', rating: 5, comment: '' });
    load();
  }
  const average = rows.length ? rows.reduce((sum, r) => sum + r.rating, 0) / rows.length : 0;
  return <>
    <PageHeader title="Customer reviews" description="Listen to customers and improve your service." />
    <div className="review-summary"><Star /><strong>{average.toFixed(1)}</strong><span>Average rating from {rows.length} reviews</span></div>
    <div className="two-column"><section className="panel"><h3>Add review</h3><form className="form-grid" onSubmit={add}>
      <input required placeholder="Customer name" value={form.customer_name}
        onChange={(e) => setForm({ ...form, customer_name: e.target.value })} />
      <select value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })}>
        {[5, 4, 3, 2, 1].map((n) => <option value={n} key={n}>{n} stars</option>)}
      </select>
      <textarea required placeholder="Customer comment" value={form.comment}
        onChange={(e) => setForm({ ...form, comment: e.target.value })} />
      <button className="primary">Save review</button>
    </form></section>
      <section className="panel"><h3>Recent feedback</h3>{rows.map((r) =>
        <div className="review-card" key={r.id}><div><b>{r.customer_name}</b><span>{'★'.repeat(r.rating)}</span></div>
          <p>{r.comment}</p></div>)}</section></div>
  </>;
}

function Training() {
  const [rows, setRows] = useState([]);
  const [topic, setTopic] = useState('How to add products');
  async function load() { setRows(await api.training()); }
  useEffect(() => { load(); }, []);
  async function book(e) {
    e.preventDefault();
    await api.createTraining({ topic, language: 'English' });
    load();
  }
  const lessons = ['How to register a shop', 'How to add products', 'How to check stock',
    'How to calculate profit', 'How to record customer credit', 'How to check expiry'];
  return <>
    <PageHeader title="Learn how to use the app" description="Simple step-by-step training for every feature." />
    <section className="panel"><h3>Practical training</h3><form className="inline-form" onSubmit={book}>
      <select value={topic} onChange={(e) => setTopic(e.target.value)}>{lessons.map((x) => <option key={x}>{x}</option>)}</select>
      <button className="primary">Book free lesson</button></form>
      {rows.map((r) => <div className="list-row" key={r.id}><div><b>{r.topic}</b><small>{r.language}</small></div>
        <span className="badge healthy">{r.status}</span></div>)}</section>
    <div className="lesson-grid">{lessons.map((lesson, i) =>
      <section className="lesson-card" key={lesson}><span>{i + 1}</span><h3>{lesson}</h3>
        <p>Follow the large visual steps and listen to the explanation using voice help.</p>
        <button onClick={() => alert(`${lesson}: Open the matching page, follow the highlighted button, and save your entry.`)}>Start lesson</button></section>)}</div>
  </>;
}

function Modal({ title, close, children }) {
  return <div className="modal-backdrop"><section className="modal"><div className="modal-head"><h2>{title}</h2>
    <button onClick={close}><X /></button></div>{children}</section></div>;
}

function RoleHome({ user, language, onLogout }) {
  const roleText = {
    customer: ['Customer home', 'Browse products, place orders and view your history.'],
    supplier: ['Supplier portal', 'View incoming orders and manage product availability.'],
    delivery: ['Delivery portal', 'View assigned deliveries and update order status.'],
  };
  const [title, description] = roleText[user.role] || ['Demo portal', 'Welcome'];
  return <div className="role-page"><header><div><Store /><strong>Smart Rural Shop</strong></div>
    <button onClick={onLogout}>Sign out</button></header><main><div className="role-card">
      <h1>{title}</h1><p>{description}</p><div className="role-demo">
        <div><ShoppingCart /><b>Browse & order</b><span>Available products and cart</span></div>
        <div><Truck /><b>Track status</b><span>Live delivery progress</span></div>
        <div><MessageSquareText /><b>Contact shop</b><span>In-app messaging</span></div>
      </div><button className="primary">Open demo workspace</button>
    </div></main></div>;
}

export default App;
