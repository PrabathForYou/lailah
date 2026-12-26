import { useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthenticationContext } from "../../routes/AppRoute";
import { CartProvider } from "../../context/CartContext";
import { ProductList } from "../ProductList/ProductList";
import { Cart } from "../Cart/Cart";

const Dashboard = () => {
  const { isAuthenticated } = useContext(AuthenticationContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  if (!isAuthenticated) {
    return null;
  }

  return (
    <CartProvider>
      <div className="flex">
        <div className="w-full lg:w-3/4">
          <ProductList />
        </div>
        <div className="w-full lg:w-1/4">
          <Cart />
        </div>
      </div>
    </CartProvider>
  );
};

export default Dashboard;