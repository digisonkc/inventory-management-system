import axios from 'axios';

const Api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json"
  }
});

// Add request interceptor to include token
Api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    console.log("API Request - Token:", token); // Debug log
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      console.warn("No token found in localStorage");
    }
    return config;
  },
  (error) => {
    console.error("Request interceptor error:", error);
    return Promise.reject(error);
  }
);

// Add response interceptor for better error handling
Api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("API Response Error:", error);
    
    if (error.response?.status === 401) {
      console.log("401 Unauthorized - Clearing auth data and redirecting");
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      // Only redirect if not already on login page
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API functions
export const login = (data) => Api.post("/api/auth/login", data);
export const register = (data) => Api.post("/api/auth/register", data);

// Dashboard API functions
export const getDashboardDataApi = () => Api.get("/api/dashboard");
export const getInventorySummaryApi = () => Api.get("/api/dashboard/inventory-summary");
export const getTransactionStatsApi = (days = 30) => Api.get("/api/dashboard/transaction-stats", { params: { days } });
export const getProductById = async (id) => {
  const response = await Api.get(`/api/products/${id}`);
  return response.data;
};

export const createProduct = async (productData) => {
  const response = await Api.post('/api/products/create', productData);
  return response.data;
};

export const updateProduct = async (id, productData) => {
  const response = await Api.put(`/api/products/${id}`, productData);
  return response.data;
};

export const deleteProduct = async (id) => {
  const response = await Api.delete(`/api/products/${id}`);
  return response.data;
};

export const getLowStockProducts = async () => {
  const response = await Api.get('/products/low-stock');
  return response.data;
};

export const getProductCategories = async () => {
  const response = await Api.get('/api/products/categories');
  return response.data;
};

export const getAllProducts = async (params) => {
  const response = await Api.get('/api/products', { params });
  return response.data;
}; 



export const addStockApi = async (data) => {
    const response = await Api.post('/api/transactions/add-stock', data);
    return response.data;

};


// Remove stock (OUT transaction)
export const removeStockApi = async (data) => {
    const response = await Api.post('/api/transactions/remove-stock', data);
    return response.data;
  
};


// Get all transactions with pagination
export const getAllTransactionsApi = async (params) => {
  
    const response = await Api.get('/api/transactions', { params });
    return response.data;
 
};


// Get transactions for a specific product
export const getProductTransactionsApi = async (productId) => {
  
    const response = await Api.get(`/api/transactions/product/${productId}`);
    return response.data;
 
};


export default Api;
