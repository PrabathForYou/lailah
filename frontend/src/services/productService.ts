import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8082/api';

export const productService = {
  getProducts: async () => {
    const response = await axios.get(`${API_URL}/products`);
    return response.data;
  },
  getProduct: async (id: string) => {
    const response = await axios.get(`${API_URL}/products/${id}`);
    return response.data;
  }
};
