import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {ArrowLeft } from "lucide-react";
import { createProduct } from "../api/api";


const CreateProductPage = () => {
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
  const navigate = useNavigate();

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
      toast.error("Name, SKU, price, and quantity are required");
      setLoading(false);
      return;
    }

    try {
      await createProduct({
        name: formData.name,
        description: formData.description,
        sku: formData.sku,
        price: parseFloat(formData.price),
        quantity: parseInt(formData.quantity),
        minQuantity: parseInt(formData.minQuantity) || 0,
        category: formData.category,
      });
      toast.success("Product created successfully!");
      navigate("/products");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create product");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
       <button 
        className="flex items-center text-blue-600 hover:text-blue-800 mb-6 font-family: 'Inter', sans-serif"
        onClick={() => navigate("/products")}
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Products
      </button>
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow p-8">
        <h1 className="text-3xl font-bold mb-6 text-gray-900">Create New Product</h1>
       
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block mb-2 font-medium text-gray-700">Name *</label>
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600"
              placeholder="Product name"
            />
          </div>

          <div>
            <label className="block mb-2 font-medium text-gray-700">Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600"
              placeholder="Optional description"
            />
          </div>

          <div>
            <label className="block mb-2 font-medium text-gray-700">SKU *</label>
            <input
              name="sku"
              value={formData.sku}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600"
              placeholder="Stock keeping unit"
            />
          </div>

          <div>
            <label className="block mb-2 font-medium text-gray-700">Price *</label>
            <input
              name="price"
              type="number"
              step="0.01"
              value={formData.price}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600"
              placeholder="Price per unit"
            />
          </div>

          <div>
            <label className="block mb-2 font-medium text-gray-700">Quantity *</label>
            <input
              name="quantity"
              type="number"
              value={formData.quantity}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600"
              placeholder="Current stock quantity"
            />
          </div>

          <div>
            <label className="block mb-2 font-medium text-gray-700">Minimum Quantity</label>
            <input
              name="minQuantity"
              type="number"
              value={formData.minQuantity}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600"
              placeholder="Trigger restock alert"
            />
          </div>

          <div>
            <label className="block mb-2 font-medium text-gray-700">Category</label>
            <input
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600"
              placeholder="Product category"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-md hover:bg-blue-700 transition"
          >
            {loading ? "Saving..." : "Create Product"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateProductPage;
