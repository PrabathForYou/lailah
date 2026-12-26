import axios from 'axios';
import { Product } from '../interfaces/Product';

const API_URL = 'http://localhost:8082/api';

// Helper to get auth token
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    headers: {
      Authorization: `Bearer ${token}`
    }
  };
};

export const orderService = {
  createOrder: async (items: { product_id: number; quantity: number; price: number }[]) => {
    const response = await axios.post(`${API_URL}/orders`, { items }, getAuthHeaders());
    return response.data;
  },
  getOrders: async () => {
    const response = await axios.get(`${API_URL}/orders`, getAuthHeaders());
    return response.data;
  }
};
