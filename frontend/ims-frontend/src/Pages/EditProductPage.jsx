import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { getProductById, updateProduct } from "../api/api";

const EditProductPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    sku: "",
    price: "",
    quantity: "",
    minQuantity: "",
    category: "",
  });
  const [loading, setLoading] = useState(false);
  const [loadingProduct, setLoadingProduct] = useState(true);

  useEffect(() => {
    // Fetch existing product details
    async function fetchProduct() {
      try {
        const res = await getProductById(id);
        if (res.success) {
          const product = res.data;
          setFormData({
            name: product.name || "",
            description: product.description || "",
            sku: product.sku || "",
            price: product.price?.toString() || "",
            quantity: product.quantity?.toString() || "",
            minQuantity: product.minQuantity?.toString() || "",
            category: product.category || "",
          });
        } else {
          toast.error("Failed to load product details.");
          navigate("/products");
        }
      } catch {
        toast.error("Failed to load product details.");
        navigate("/products");
      } finally {
        setLoadingProduct(false);
      }
    }
    fetchProduct();
  }, [id, navigate]);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    if (!formData.name || !formData.sku || !formData.price || !formData.quantity) {
      toast.error("Name, SKU, price, and quantity are required.");
      setLoading(false);
      return;
    }

    try {
      await updateProduct(id, {
        name: formData.name,
        description: formData.description,
        sku: formData.sku,
        price: parseFloat(formData.price),
        quantity: parseInt(formData.quantity),
        minQuantity: parseInt(formData.minQuantity) || 0,
        category: formData.category,
      });
      toast.success("Product updated successfully!");
      navigate("/products");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update product.");
    } finally {
      setLoading(false);
    }
  };

  if (loadingProduct) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-600">Loading product details...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6 flex justify-center items-start">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-lg mt-8">
        <h1 className="text-2xl font-bold mb-6 text-gray-900">Edit Product</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Product name"
            required
            className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Description (optional)"
            className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <input
            name="sku"
            value={formData.sku}
            onChange={handleChange}
            placeholder="SKU"
            required
            className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <input
            name="price"
            type="number"
            step="0.01"
            value={formData.price}
            onChange={handleChange}
            placeholder="Price"
            required
            className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <input
            name="quantity"
            type="number"
            value={formData.quantity}
            onChange={handleChange}
            placeholder="Quantity"
            required
            className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <input
            name="minQuantity"
            type="number"
            value={formData.minQuantity}
            onChange={handleChange}
            placeholder="Minimum Quantity"
            className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <input
            name="category"
            value={formData.category}
            onChange={handleChange}
            placeholder="Category"
            className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-md hover:bg-blue-700 transition"
          >
            {loading ? "Saving..." : "Update Product"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default EditProductPage;
