const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

async function request(path, options = {}) {
  const token = localStorage.getItem('srs_token');
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || 'Request failed');
  }
  return response.status === 204 ? null : response.json();
}

export const api = {
  login: (email, password) => request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }),
  register: (data) => request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  me: () => request('/auth/me'),
  dashboard: () => request('/dashboard'),
  products: () => request('/products'),
  createProduct: (data) => request('/products', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updateProduct: (id, data) => request(`/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deleteProduct: (id) => request(`/products/${id}`, { method: 'DELETE' }),
  sales: () => request('/sales'),
  createSale: (data) => request('/sales', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  customers: () => request('/customers'),
  createCustomer: (data) => request('/customers', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  creditTransactions: (customerId) => request(`/customers/${customerId}/transactions`),
  createCredit: (customerId, data) => request(`/customers/${customerId}/transactions`, {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  expenses: () => request('/expenses'),
  createExpense: (data) => request('/expenses', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  suppliers: () => request('/suppliers'),
  createSupplier: (data) => request('/suppliers', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  reorder: (data) => request('/supplier-orders', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  supplierOrders: () => request('/supplier-orders'),
  recommendations: () => request('/recommendations'),
  targets: () => request('/targets'),
  createTarget: (data) => request('/targets', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  reviews: () => request('/reviews'),
  createReview: (data) => request('/reviews', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  training: () => request('/training'),
  createTraining: (data) => request('/training', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
};
