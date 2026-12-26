export interface Product {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  stock_quantity: number;
  category_id?: number | null;
  image_url?: string | null;
}
