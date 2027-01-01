import axios from "axios";
import type { Product, ProductPayload } from "../interfaces/Product";
import { getAuthHeaders } from "./authService";

const API_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_BACKEND_API_URL ||
  "http://localhost:8082/api";

export const productService = {
  getProducts: async (): Promise<Product[]> => {
    const response = await axios.get<Product[]>(`${API_URL}/products`, {
      headers: { Accept: "application/json" },
    });
    return response.data;
  },

  getProduct: async (id: string | number): Promise<Product> => {
    const response = await axios.get<Product>(`${API_URL}/products/${id}`, {
      headers: { Accept: "application/json" },
    });
    return response.data;
  },

  createProduct: async (payload: ProductPayload): Promise<Product> => {
    const response = await axios.post<Product>(`${API_URL}/products`, payload, {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  updateProduct: async (
    id: number,
    payload: Partial<ProductPayload>
  ): Promise<Product> => {
    const response = await axios.put<Product>(
      `${API_URL}/products/${id}`,
      payload,
      {
        headers: getAuthHeaders(),
      }
    );
    return response.data;
  },

  deleteProduct: async (id: number): Promise<{ message: string }> => {
    const response = await axios.delete<{ message: string }>(
      `${API_URL}/products/${id}`,
      {
        headers: getAuthHeaders(),
      }
    );
    return response.data;
  },
};
