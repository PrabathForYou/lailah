import { useEffect, useState } from 'react';
import { productService } from '../../services/productService';
import { Product } from '../../interfaces/Product';
import { useCart } from '../../context/CartContext';

export const ProductList = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { addToCart } = useCart();

  useEffect(() => {
    productService.getProducts().then((data) => {
      setProducts(data);
      setLoading(false);
    });
  }, []);

  if (loading) return <div>Loading...</div>;

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Products</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {products.map((product) => (
          <div key={product.id} className="border p-4 rounded shadow">
            <h2 className="text-xl font-semibold">{product.name}</h2>
            <p className="text-gray-600">{product.description}</p>
            <p className="text-lg font-bold mt-2">${product.price}</p>
            <button 
                onClick={() => addToCart(product)}
                className="bg-blue-500 text-white px-4 py-2 mt-2 rounded"
            >
                Add to Cart
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
