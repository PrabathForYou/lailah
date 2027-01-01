import { Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "../pages/Login/login";
import RegisterPage from "../pages/Register/Register";
import Dashboard from "../pages/dashboard/Dashboard";
import MyProducts from "../pages/Seller/MyProducts";
import {
  AuthenticationContext,
  AuthenticationProvider,
  useAuth,
} from "../context/AuthenticationContext";
import { CartProvider } from "../context/CartContext";

const AppRouteList = () => {
  const { isAuthenticated, role, loading } = useAuth();
  const canAccessSeller = role === "seller" || role === "admin";

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/dashboard"
        element={
          isAuthenticated ? <Dashboard /> : <Navigate to="/login" replace />
        }
      />
      <Route
        path="/seller/products"
        element={
          !isAuthenticated ? (
            <Navigate to="/login" replace />
          ) : loading || canAccessSeller ? (
            <MyProducts />
          ) : (
            <Navigate to="/dashboard" replace />
          )
        }
      />
      <Route
        path="*"
        element={
          <Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />
        }
      />
    </Routes>
  );
};

const AppRoutes = () => {
  return (
    <AuthenticationProvider>
      <CartProvider>
        <AppRouteList />
      </CartProvider>
    </AuthenticationProvider>
  );
};

export default AppRoutes;
export { AuthenticationContext };
