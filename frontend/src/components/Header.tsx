import { useContext, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import logoBackgroundRemoved from "../assets/logo-background-removed.png";
import { AuthenticationContext } from "../context/AuthenticationContext";
import { useOptionalCart } from "../context/CartContext";

export interface HeaderProps {
  cartItemCount?: number;
}

interface NavItem {
  label: string;
  to: string;
  sectionId?: string;
}

const BASE_NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", to: "/dashboard" },
  { label: "Products", to: "/dashboard#products", sectionId: "products" },
  { label: "Cart", to: "/dashboard#cart", sectionId: "cart" },
];

export const Header = ({ cartItemCount }: HeaderProps) => {
  const { isAuthenticated, user, role, logout } = useContext(
    AuthenticationContext
  );
  const cart = useOptionalCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const itemCount = cartItemCount ?? cart?.totalItems ?? 0;
  const canAccessMyShop =
    isAuthenticated && (role === "seller" || role === "admin");

  const navItems = useMemo<NavItem[]>(() => {
    if (!canAccessMyShop) {
      return BASE_NAV_ITEMS;
    }
    return [
      ...BASE_NAV_ITEMS,
      { label: "My Shop", to: "/seller/products" },
    ];
  }, [canAccessMyShop]);

  const isActive = (item: NavItem) => {
    if (item.sectionId) {
      return (
        location.pathname === "/dashboard" &&
        location.hash === `#${item.sectionId}`
      );
    }
    if (item.to === "/seller/products") {
      return location.pathname.startsWith("/seller");
    }
    return location.pathname === item.to && !location.hash;
  };

  const handleNavClick = (item: NavItem) => {
    setMobileMenuOpen(false);
    if (item.sectionId && location.pathname === "/dashboard") {
      const target = document.getElementById(item.sectionId);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  const handleCartShortcut = () => {
    setMobileMenuOpen(false);
    if (location.pathname === "/dashboard") {
      const target = document.getElementById("cart");
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      navigate("/dashboard#cart", { replace: true });
    } else {
      navigate("/dashboard#cart");
    }
  };

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#3d3a3d] bg-[#2d2a2d]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to={isAuthenticated ? "/dashboard" : "/login"}
          className="flex items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 rounded-lg"
        >
          <img
            src={logoBackgroundRemoved}
            alt="Lailah logo"
            className="h-9 w-9 object-contain"
          />
          <div className="flex flex-col">
            <span className="text-lg font-bold leading-none tracking-tight text-white">
              Lailah
            </span>
            <span className="hidden text-[11px] font-medium text-gray-400 sm:block">
              Storefront
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1"
        >
          {navItems.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => handleNavClick(item)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-purple-600/20 text-purple-300 border border-purple-500/30"
                    : "text-gray-300 hover:bg-[#3d3a3d] hover:text-white border border-transparent"
                }`}
              >
                <span>{item.label}</span>
                {item.sectionId === "cart" && itemCount > 0 && (
                  <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-purple-600 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white tabular-nums">
                    {itemCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Quick Cart Button */}
          {isAuthenticated && (
            <button
              type="button"
              onClick={handleCartShortcut}
              aria-label={`View cart (${itemCount} items)`}
              className="relative inline-flex items-center gap-2 rounded-lg border border-[#3d3a3d] bg-[#242424] px-3 py-2 text-sm font-medium text-gray-200 transition-colors hover:border-purple-500/50 hover:bg-[#3d3a3d] hover:text-white"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 text-purple-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
                />
              </svg>
              <span className="hidden sm:inline">Cart</span>
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-purple-600/25 px-1.5 py-0.5 text-xs font-semibold text-purple-300 tabular-nums">
                {itemCount}
              </span>
            </button>
          )}

          {/* Auth Actions (Desktop) */}
          <div className="hidden md:flex items-center gap-2">
            {isAuthenticated ? (
              <>
                {user && (
                  <span className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-[#3d3a3d] bg-[#242424] px-2.5 py-1.5 text-xs text-gray-300">
                    <span className="max-w-28 truncate font-medium text-white">
                      {user.full_name || user.first_name || user.email}
                    </span>
                    <span className="rounded bg-purple-600/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-purple-300">
                      {user.role}
                    </span>
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#3d3a3d] bg-[#242424] px-3.5 py-2 text-sm font-medium text-gray-300 transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9"
                    />
                  </svg>
                  <span>Sign out</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-gray-300 transition-colors hover:bg-[#3d3a3d] hover:text-white"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-purple-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-purple-500"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            className="inline-flex items-center justify-center rounded-lg border border-[#3d3a3d] bg-[#242424] p-2 text-gray-300 transition-colors hover:bg-[#3d3a3d] hover:text-white md:hidden"
          >
            {mobileMenuOpen ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18 18 6M6 6l12 12"
                />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
                />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#3d3a3d] bg-[#2d2a2d] px-4 py-3 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = isActive(item);
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => handleNavClick(item)}
                  className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-purple-600/20 text-purple-300"
                      : "text-gray-300 hover:bg-[#3d3a3d] hover:text-white"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.sectionId === "cart" && itemCount > 0 && (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-purple-600 px-1.5 py-0.5 text-xs font-semibold text-white tabular-nums">
                      {itemCount}
                    </span>
                  )}
                </Link>
              );
            })}

            <div className="mt-2 border-t border-[#3d3a3d] pt-2">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-red-400 transition-colors hover:bg-red-500/10 hover:text-red-300"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9"
                    />
                  </svg>
                  <span>Sign out</span>
                </button>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2 text-center text-sm font-medium text-gray-300 hover:bg-[#3d3a3d] hover:text-white"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg bg-purple-600 px-3 py-2 text-center text-sm font-medium text-white hover:bg-purple-500"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};

export default Header;
