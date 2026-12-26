import axios from 'axios';
import Cookies from 'js-cookie';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8082/api';

// Helper to get auth token
const getAuthHeaders = () => {
  const token = Cookies.get('auth_token');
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
