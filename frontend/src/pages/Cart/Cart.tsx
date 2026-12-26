import { useContext } from 'react';
import { useCart } from '../../context/CartContext';

export const Cart = () => {
  const { items, clearCart } = useCart();

  return (
    <div className="p-4 border rounded shadow">
      <h2 className="text-xl font-bold mb-4">Cart</h2>
      {items.length === 0 ? (
        <p>Your cart is empty</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.id} className="flex justify-between">
              <span>{item.name}</span>
              <span>${item.price} x {item.quantity}</span>
            </li>
          ))}
        </ul>
      )}
      <button
        onClick={clearCart}
        className="mt-4 bg-red-500 text-white px-4 py-2 rounded"
      >
        Clear Cart
      </button>
    </div>
  );
};
