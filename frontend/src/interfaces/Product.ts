export interface Product {
  id: number;
  name: string;
  description?: string | null;
  price: number | string;
  stock_quantity: number;
  category_id?: number | null;
  user_id?: number | null;
  is_active?: boolean;
  image_url?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ProductPayload {
  name: string;
  description: string | null;
  price: number;
  stock_quantity: number;
  category_id?: number | null;
  is_active?: boolean;
}
