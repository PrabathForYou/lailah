import { useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthenticationContext } from "../../routes/AppRoute";
import { CartProvider } from "../../context/CartContext";
import { Header } from "../../components/Header";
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
      <div className="flex min-h-screen flex-col bg-[#242424] text-gray-100">
        <Header />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
            <div className="w-full lg:w-2/3 xl:w-3/4">
              <ProductList />
            </div>
            <aside className="w-full lg:sticky lg:top-24 lg:w-1/3 xl:w-1/4">
              <Cart />
            </aside>
          </div>
        </main>
      </div>
    </CartProvider>
  );
};

export default Dashboard;
