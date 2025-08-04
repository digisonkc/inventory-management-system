import React, { useState, useEffect} from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  getAllTransactionsApi,
  addStockApi,
  removeStockApi,
} from '../api/api';
import { Package, ArrowLeft } from 'lucide-react';

const TransactionPage = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({
    productId: '',
    quantity: '',
    type: 'IN',
    notes: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const res = await getAllTransactionsApi({ page: 1, limit: 50 });
      if (res.success) setTransactions(res.data.transactions);
      else setError('Failed to fetch transactions');
    } catch {
      setError('Failed to fetch transactions');
    } finally {
      setLoading(false);
    }
  };
  const navigate = useNavigate();

  useEffect(() => {
    fetchTransactions();
  }, []);

  const handleChange = (e) =>
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    if (!form.productId || !form.quantity || parseInt(form.quantity) <= 0) {
      toast.error('Product ID and positive quantity are required.');
      setSubmitting(false);
      return;
    }

    try {
      if (form.type === 'IN') {
        await addStockApi({
          productId: form.productId,
          quantity: parseInt(form.quantity),
          notes: form.notes
        });
        toast.success('Stock added successfully');
      } else {
        await removeStockApi({
          productId: form.productId,
          quantity: parseInt(form.quantity),
          notes: form.notes
        });
        toast.success('Stock removed successfully');
      }
      setForm({ productId: '', quantity: '', type: 'IN', notes: '' });
      fetchTransactions();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update stock');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 max-w-7xl mx-auto">
        {/* <button>
            <span className="text-blue-600 hover:text-blue-800" onClick={() => navigate("/dashboard")}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
            </span>
        </button> */}
         <button 
                className="flex items-center text-blue-600 hover:text-blue-800 mb-6 font-family: 'Inter', sans-serif"
                onClick={() => navigate("/dashboard")}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Dashboard
              </button>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-semibold text-gray-900 flex items-center gap-2">
          <Package className="text-blue-600 h-8 w-8" />
          Stock Transactions
        </h1>
      </div>

      {/* Transaction form */}
      <form 
        onSubmit={handleSubmit} 
        className="bg-white p-6 rounded-xl shadow-md max-w-md mb-10"
      >
        <h2 className="text-xl font-semibold mb-4 text-gray-900">Add / Remove Stock</h2>
        <select
          name="type"
          value={form.type}
          onChange={handleChange}
          className="mb-4 w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 text-gray-700"
        >
          <option value="IN">Add Stock (IN)</option>
          <option value="OUT">Remove Stock (OUT)</option>
        </select>
        <input
          type="text"
          name="productId"
          value={form.productId}
          onChange={handleChange}
          placeholder="Product ID"
          required
          className="mb-4 w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 text-gray-700"
        />
        <input
          type="number"
          name="quantity"
          value={form.quantity}
          onChange={handleChange}
          placeholder="Quantity"
          min="1"
          required
          className="mb-4 w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 text-gray-700"
        />
        <textarea
          name="notes"
          value={form.notes}
          onChange={handleChange}
          placeholder="Notes (optional)"
          className="mb-6 w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 text-gray-700"
        />
        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg transition"
        >
          {submitting ? 'Submitting...' : 'Submit'}
        </button>
      </form>

      {/* Transactions list */}
      <div className="bg-white rounded-xl shadow-md p-6 overflow-auto">
        <table className="min-w-full border border-gray-300 rounded-lg overflow-hidden">
          <thead className="bg-gray-100">
            <tr className="text-gray-700">
              <th className="text-left px-6 py-3">Product</th>
              <th className="text-left px-6 py-3">Type</th>
              <th className="text-left px-6 py-3">Quantity</th>
              <th className="text-left px-6 py-3">User</th>
              <th className="text-left px-6 py-3">Notes</th>
              <th className="text-left px-6 py-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center py-6 text-gray-500">
                  No stock transactions found.
                </td>
              </tr>
            ) : (
              transactions.map(tx => (
                <tr key={tx.id} className="border-t border-gray-200 hover:bg-gray-50">
                  <td className="px-6 py-4">{tx.product?.name || "Unknown"}</td>
                  <td className={`px-6 py-4 font-semibold ${tx.type === 'IN' ? 'text-green-600' : 'text-red-600'}`}>
                    {tx.type}
                  </td>
                  <td className="px-6 py-4 font-bold">{tx.quantity}</td>
                  <td className="px-6 py-4">{tx.user?.username || "Unknown"}</td>
                  <td className="px-6 py-4">{tx.notes || "-"}</td>
                  <td className="px-6 py-4">{new Date(tx.createdAt).toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TransactionPage;
