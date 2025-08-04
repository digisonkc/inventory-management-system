// App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from 'react-hot-toast';

import LoginPage      from './Pages/LoginPage';
import RegisterPage   from './Pages/RegisterPage';
import DashboardPage  from './Pages/DashboardPage';
import CreateProductPage from './Pages/CreateProductPage';
import ProductsPage   from './Pages/ProductsPage';
import EditProductPage from "./Pages/EditProductPage";
import TransactionPage from './Pages/TransactionPage';
function App() {
  return (
    <Router>
      <Toaster />

      <Routes>
        {/* root → login (or dashboard) */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route path="/login"     element={<LoginPage />} />
        <Route path="/register"  element={<RegisterPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />

        <Route path="/products/create" element={<CreateProductPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/edit/:id" element={<EditProductPage />} />
        <Route path="/transactions" element={<TransactionPage />} />



        {/* fallback for unknown paths */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
