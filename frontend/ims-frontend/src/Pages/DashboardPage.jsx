import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDashboardDataApi, getInventorySummaryApi, getTransactionStatsApi } from '../api/api';
import toast from 'react-hot-toast';
import { Package, TrendingUp, AlertTriangle, DollarSign, BarChart3, Users, RefreshCw, Calendar, LogOut, User } from 'lucide-react';

const DashboardPage = () => {
  const [dashboardData, setDashboardData] = useState({
    totalProducts: 0,
    lowStockProducts: 0,
    recentTransactions: 0,
    totalStockValue: 0
  });
  const [inventorySummary, setInventorySummary] = useState({
    productsByCategory: [],
    topProducts: [],
    restockNeeded: []
  });
  const [transactionStats, setTransactionStats] = useState({
    transactionsByType: [],
    dailyStats: [],
    period: "Last 30 days"
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [user, setUser] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState(30);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // Memoized fetch functions to prevent unnecessary re-renders
  const fetchDashboardOverview = useCallback(async () => {
    try {
      const response = await getDashboardDataApi();
      if (response?.data?.success) {
        setDashboardData(response?.data?.data?.overview);
      } else {
        throw new Error(response?.data?.message || "Failed to load dashboard data");
      }
    } catch (error) {
      console.error('Dashboard overview error:', error);
      throw error;
    }
  }, []);

  const fetchInventorySummary = useCallback(async () => {
    try {
      const response = await getInventorySummaryApi();
      if (response?.data?.success) {
        setInventorySummary(response?.data?.data);
      } else {
        throw new Error(response?.data?.message || "Failed to load inventory summary");
      }
    } catch (error) {
      console.error('Inventory summary error:', error);
      // Don't throw for inventory summary - it's not critical
    }
  }, []);

  const fetchTransactionStats = useCallback(async (days) => {
    try {
      const response = await getTransactionStatsApi(days);
      if (response?.data?.success) {
        setTransactionStats(response?.data?.data);
      } else {
        throw new Error(response?.data?.message || "Failed to load transaction stats");
      }
    } catch (error) {
      console.error('Transaction stats error:', error);
      // Don't throw for transaction stats - it's not critical
    }
  }, []);

  const getAllDashboardData = useCallback(async () => {
    try {
      setError(null);
      
      // Get user from localStorage
      const userData = localStorage.getItem('user');
      if (userData) {
        setUser(JSON.parse(userData));
      } else {
        // If no user data, redirect to login
        navigate('/login');
        return;
      }

      // Get all dashboard data - only dashboard overview is critical
      await fetchDashboardOverview();
      
      // These are optional - if they fail, dashboard still works
      await Promise.allSettled([
        fetchInventorySummary(),
        fetchTransactionStats(selectedPeriod)
      ]);

    } catch (error) {
      setError(error.message);
      toast.error(error?.message || "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, [selectedPeriod, fetchDashboardOverview, fetchInventorySummary, fetchTransactionStats, navigate]);

  useEffect(() => {
    getAllDashboardData();
  }, [getAllDashboardData]);

  const handleNavigateToProducts = () => {
    navigate('/products');
  };

  const handleNavigateToTransactions = () => {
    navigate('/transactions');
  };

  const handleRefreshData = async () => {
    if (refreshing) return; // Prevent double clicks
    
    setRefreshing(true);
    try {
      await Promise.allSettled([
        fetchDashboardOverview(),
        fetchInventorySummary(),
        fetchTransactionStats(selectedPeriod)
      ]);
      toast.success("Dashboard data refreshed successfully");
      setError(null);
    } catch (error) {
      toast.error("Failed to refresh data");
    } finally {
      setRefreshing(false);
    }
  };

  const handleLogout = () => {
    const confirmLogout = window.confirm("Are you sure you want to logout?");
    if (!confirmLogout) return;

    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      toast.success("Logged out successfully");
      setTimeout(() => {
        navigate('/login');
      }, 1000);
    } catch (error) {
      console.error('Logout error:', error);
      navigate('/login'); // Force navigation even if error
    }
  };

  const handlePeriodChange = (e) => {
    const newPeriod = parseInt(e.target.value);
    setSelectedPeriod(newPeriod);
  };

  // Loading component
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  // Error component
  if (error && !dashboardData.totalProducts) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto">
          <AlertTriangle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Failed to Load Dashboard</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <div className="space-x-4">
            <button
              onClick={getAllDashboardData}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors"
            >
              Retry
            </button>
            <button
              onClick={() => navigate('/login')}
              className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-2 rounded-lg transition-colors"
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-white/20 p-3 rounded-lg">
                <Package className="h-8 w-8" />
              </div>
              <div>
                <h1 className="text-3xl font-bold mb-1">
                  Welcome back, {user?.username || user?.firstName || 'User'}! 👋
                </h1>
                <p className="text-blue-100">
                  Simple Inventory Management System Dashboard
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {/* User Info */}
              <div className="hidden md:flex items-center gap-2 bg-white/10 px-3 py-2 rounded-lg">
                <User className="h-4 w-4" />
                <span className="text-sm">{user?.email}</span>
              </div>
              
              {/* Refresh Button */}
              <button
                onClick={handleRefreshData}
                disabled={refreshing}
                className={`bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg transition-colors flex items-center gap-2 ${
                  refreshing ? 'cursor-not-allowed opacity-75' : ''
                }`}
              >
                <RefreshCw className={`h-5 w-5 ${refreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">
                  {refreshing ? 'Refreshing...' : 'Refresh'}
                </span>
              </button>
              
              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="bg-red-500/80 hover:bg-red-600 px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>

        {/* Error Banner (if partial error) */}
        {error && dashboardData.totalProducts > 0 && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
              <p className="text-yellow-800 text-sm">
                Some dashboard sections may not be fully loaded. Try refreshing the page.
              </p>
              <button
                onClick={handleRefreshData}
                className="ml-auto text-yellow-600 hover:text-yellow-700 text-sm font-medium"
              >
                Refresh
              </button>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Products</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{dashboardData.totalProducts}</p>
                <p className="text-xs text-gray-500 mt-1">Active inventory items</p>
              </div>
              <div className="bg-blue-50 text-blue-600 p-4 rounded-lg">
                <Package className="h-8 w-8" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Low Stock Items</p>
                <p className={`text-3xl font-bold mt-2 ${
                  dashboardData.lowStockProducts > 0 ? 'text-red-600' : 'text-gray-900'
                }`}>
                  {dashboardData.lowStockProducts}
                </p>
                <p className="text-xs text-red-500 mt-1">Need restocking</p>
              </div>
              <div className={`p-4 rounded-lg ${
                dashboardData.lowStockProducts > 0 ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'
              }`}>
                <AlertTriangle className="h-8 w-8" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Recent Transactions</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{dashboardData.recentTransactions}</p>
                <p className="text-xs text-gray-500 mt-1">Last 7 days</p>
              </div>
              <div className="bg-green-50 text-green-600 p-4 rounded-lg">
                <TrendingUp className="h-8 w-8" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Stock Value</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  ${typeof dashboardData.totalStockValue === 'number' 
                    ? dashboardData.totalStockValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                    : '0.00'
                  }
                </p>
                <p className="text-xs text-gray-500 mt-1">Current inventory value</p>
              </div>
              <div className="bg-green-50 text-green-600 p-4 rounded-lg">
                <DollarSign className="h-8 w-8" />
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={handleNavigateToProducts}
              className="p-6 border-2 border-dashed border-gray-200 rounded-xl hover:border-blue-300 hover:bg-blue-50 transition-all group text-left"
            >
              <Package className="h-8 w-8 text-blue-600 mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="font-semibold text-gray-900 mb-2">Manage Products</h3>
              <p className="text-sm text-gray-600">Add, edit, and manage your inventory items</p>
            </button>
            
            <button
              onClick={handleNavigateToTransactions}
              className="p-6 border-2 border-dashed border-gray-200 rounded-xl hover:border-green-300 hover:bg-green-50 transition-all group text-left"
            >
              <TrendingUp className="h-8 w-8 text-green-600 mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="font-semibold text-gray-900 mb-2">Stock Movements</h3>
              <p className="text-sm text-gray-600">Track inventory transactions and movements</p>
            </button>
            
            <button
              onClick={handleRefreshData}
              disabled={refreshing}
              className={`p-6 border-2 border-dashed border-gray-200 rounded-xl hover:border-purple-300 hover:bg-purple-50 transition-all group text-left ${
                refreshing ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <BarChart3 className={`h-8 w-8 text-purple-600 mb-4 group-hover:scale-110 transition-transform ${
                refreshing ? 'animate-pulse' : ''
              }`} />
              <h3 className="font-semibold text-gray-900 mb-2">Refresh Data</h3>
              <p className="text-sm text-gray-600">Update all dashboard information</p>
            </button>
          </div>
        </div>

        {/* Transaction Statistics */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-xl font-semibold text-gray-900">Transaction Statistics</h2>
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-gray-400" />
                <select
                  value={selectedPeriod}
                  onChange={handlePeriodChange}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={7}>Last 7 days</option>
                  <option value={30}>Last 30 days</option>
                  <option value={90}>Last 90 days</option>
                </select>
              </div>
            </div>
          </div>
          <div className="p-6">
            {transactionStats.transactionsByType.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {transactionStats.transactionsByType.map((stat, index) => (
                  <div key={index} className="bg-gray-50 rounded-lg p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <div className={`p-2 rounded-lg ${
                          stat.type === 'IN' ? 'bg-green-100' : 'bg-red-100'
                        }`}>
                          <TrendingUp className={`h-5 w-5 ${
                            stat.type === 'IN' ? 'text-green-600' : 'text-red-600'
                          }`} />
                        </div>
                        <span className="text-sm font-medium text-gray-600">
                          {stat.type === 'IN' ? 'Stock In' : 'Stock Out'}
                        </span>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        stat.type === 'IN' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {stat.count} transactions
                      </span>
                    </div>
                    <div>
                      <p className="text-3xl font-bold text-gray-900 mb-1">
                        {stat.totalQuantity.toLocaleString()}
                      </p>
                      <p className="text-sm text-gray-500">Total quantity moved</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p className="text-gray-500">No transaction data available for the selected period</p>
              </div>
            )}
          </div>
        </div>

        {/* Products by Category */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Products by Category</h2>
          </div>
          {inventorySummary.productsByCategory && inventorySummary.productsByCategory.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Products
                    </th>
                    <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Quantity
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {inventorySummary.productsByCategory.map((category, index) => (
                    <tr key={index} className="hover:bg-gray-50 transition-colors">
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="bg-blue-100 p-2 rounded-lg mr-3">
                            <Package className="h-4 w-4 text-blue-600" />
                          </div>
                          <span className="font-medium text-gray-900">{category.category}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap text-gray-600">
                        {category.count}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap text-gray-600">
                        {category.totalQuantity.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center text-gray-500">
              <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No categories found</p>
              <p className="text-sm mt-1">Add products with categories to see them here</p>
            </div>
          )}
        </div>

        {/* Products Needing Restock */}
        {inventorySummary.restockNeeded && inventorySummary.restockNeeded.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-red-200">
            <div className="p-6 border-b border-red-200 bg-red-50">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-6 w-6 text-red-600" />
                <h2 className="text-xl font-semibold text-red-900">
                  Products Needing Restock ({inventorySummary.restockNeeded.length})
                </h2>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Product
                    </th>
                    <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      SKU
                    </th>
                    <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Current Qty
                    </th>
                    <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Min Qty
                    </th>
                    <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {inventorySummary.restockNeeded.map((product, index) => (
                    <tr key={index} className="hover:bg-gray-50 transition-colors">
                      <td className="py-4 px-6 whitespace-nowrap font-medium text-gray-900">
                        {product.name}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap text-gray-600">
                        {product.sku}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span className="text-red-600 font-bold">{product.quantity}</span>
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap text-gray-600">
                        {product.minQuantity}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-xs font-medium">
                          Restock Required
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Top Products */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Top Products by Quantity</h2>
          </div>
          {inventorySummary.topProducts && inventorySummary.topProducts.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Rank
                    </th>
                    <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Product
                    </th>
                    <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      SKU
                    </th>
                    <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Quantity
                    </th>
                    <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {inventorySummary.topProducts.map((product, index) => (
                    <tr key={index} className="hover:bg-gray-50 transition-colors">
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-medium">
                          #{index + 1}
                        </span>
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap font-medium text-gray-900">
                        {product.name}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap text-gray-600">
                        {product.sku}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span className="text-green-600 font-bold">
                          {product.quantity.toLocaleString()}
                        </span>
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        {product.quantity <= product.minQuantity ? (
                          <span className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-xs font-medium">
                            Low Stock
                          </span>
                        ) : (
                          <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-medium">
                            In Stock
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center text-gray-500">
              <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No products found</p>
              <p className="text-sm mt-1">Add products to see top performers</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
