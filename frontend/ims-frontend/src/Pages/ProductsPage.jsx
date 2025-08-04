import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { getAllProducts, updateProduct, deleteProduct } from "../api/api";
import { Package, ArrowLeft } from "lucide-react";

const ProductsPage = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await getAllProducts({ page: 1, limit: 50 });
      if (res.success) setProducts(res.data.products);
      else setError("Failed to fetch products");
    } catch {
      setError("Failed to fetch products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleEdit = (id) => {
    navigate(`/products/edit/${id}`);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) return;
    try {
      await deleteProduct(id);
      toast.success("Product deleted successfully");
      fetchProducts();
    } catch {
      toast.error("Failed to delete product");
    }
  };

  if (loading) return <p className="text-center mt-10">Loading...</p>;
  if (error) return <p className="text-center mt-10 text-red-500">{error}</p>;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
        <button 
                className="flex items-center text-blue-600 hover:text-blue-800 mb-6 font-family: 'Inter', sans-serif"
                onClick={() => navigate("/dashboard")}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Dashboard
              </button>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header with Create Button */}
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold">Manage Products</h1>
          <button
            onClick={() => navigate("/products/create")}
            className="bg-blue-600 text-white px-5 py-2 rounded-md hover:bg-blue-700 transition"
          >
            Create New Product
          </button>
        </div>

        {/* Product Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.length === 0 && (
            <div className="col-span-full text-center text-gray-500 py-10">
              No products found. Create one to get started.
            </div>
          )}

          {products.map((product) => (
            <div key={product.id} className="bg-white rounded-lg shadow p-4 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <Package className="text-blue-600" />
                  <h2 className="text-lg font-semibold">{product.name}</h2>
                </div>
                <span
                  className={`text-sm font-medium px-2 py-1 rounded ${
                    product.quantity <= product.minQuantity
                      ? "bg-red-100 text-red-800"
                      : "bg-green-100 text-green-800"
                  }`}
                >
                  {product.quantity <= product.minQuantity ? "Low Stock" : "In Stock"}
                </span>
              </div>

              <p className="text-gray-600 mb-2">SKU: {product.sku}</p>
              <p className="text-gray-600 mb-2">
                Price: ${typeof product.price === "number" ? product.price.toFixed(2) : "0.00"}
              </p>
              <p className="text-gray-600 mb-4">Quantity: {product.quantity}</p>
              <p className="text-gray-600 mb-4">
                Category: {product.category || "Uncategorized"}
              </p>

              <div className="mt-auto flex space-x-3">
                <button
                  onClick={() => handleEdit(product.id)}
                  className="bg-blue-600 text-white px-4 py-1 rounded hover:bg-blue-700 transition"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(product.id)}
                  className="bg-red-600 text-white px-4 py-1 rounded hover:bg-red-700 transition"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ProductsPage;
