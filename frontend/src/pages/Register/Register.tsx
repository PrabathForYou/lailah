import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { registerUser } from "../../services/authService";
import logoBackgroundRemoved from "../../assets/logo-background-removed.png";

interface ApiErrorResponse {
  message?: string;
  errors?: Record<string, string | string[]>;
}

const RegisterPage = () => {
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [userType, setUserType] = useState("1");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [address, setAddress] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        firstName,
        lastName,
        fullName,
        email,
        userType: Number(userType),
        password,
        password_confirmation: confirmPassword,
        ...(address ? { address } : {}),
        ...(code ? { code } : {}),
      };

      await registerUser(payload);
      toast.success("Account created successfully");
      navigate("/login");
    } catch (err: unknown) {
      let errorMessage = "Registration failed";

      if (axios.isAxiosError<ApiErrorResponse>(err)) {
        const data = err.response?.data;
        const message = data?.message;
        const errors = data?.errors;
        let firstFieldError: string | undefined;

        if (errors && typeof errors === "object") {
          const firstValue = Object.values(errors)[0];
          if (Array.isArray(firstValue) && firstValue.length > 0) {
            firstFieldError = String(firstValue[0]);
          } else if (typeof firstValue === "string" && firstValue.length > 0) {
            firstFieldError = firstValue;
          }
        }

        if (message && firstFieldError && firstFieldError !== message) {
          errorMessage = `${message}: ${firstFieldError}`;
        } else if (message) {
          errorMessage = message;
        } else if (firstFieldError) {
          errorMessage = firstFieldError;
        } else if (err.message) {
          errorMessage = err.message;
        }
      } else if (err instanceof Error) {
        errorMessage = err.message;
      }

      setError(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#242424] px-4 py-10">
      <div className="w-full max-w-[420px] rounded-xl bg-[#2d2a2d] p-8 shadow-lg">
        {/* Logo */}
        <div className="mb-6">
          <img
            src={logoBackgroundRemoved}
            className="h-14 w-14"
            alt="brand-logo"
          />
        </div>

        {/* Heading */}
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-white mb-1.5">
            Create your Lailah account
          </h1>
          <p className="text-sm text-gray-400">
            Ship Faster and Focus on Growth.
          </p>
        </div>

        {/* Inline Error */}
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-sm text-red-400"
          >
            {error}
          </div>
        )}

        {/* Form */}
        <form className="space-y-4" onSubmit={handleSubmit}>
          {/* First Name & Last Name */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="firstName"
                className="text-sm font-medium text-gray-300"
              >
                First Name*
              </label>
              <input
                type="text"
                id="firstName"
                placeholder="First name"
                required
                className="w-full rounded-lg border border-[#3d3a3d] bg-[#2d2a2d] px-4 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="lastName"
                className="text-sm font-medium text-gray-300"
              >
                Last Name*
              </label>
              <input
                type="text"
                id="lastName"
                placeholder="Last name"
                required
                className="w-full rounded-lg border border-[#3d3a3d] bg-[#2d2a2d] px-4 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </div>

          {/* Full Name */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="fullName"
              className="text-sm font-medium text-gray-300"
            >
              Full Name*
            </label>
            <input
              type="text"
              id="fullName"
              placeholder="Enter your full name"
              required
              className="w-full rounded-lg border border-[#3d3a3d] bg-[#2d2a2d] px-4 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>

          {/* Email */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="registerEmail"
              className="text-sm font-medium text-gray-300"
            >
              Email address*
            </label>
            <input
              type="email"
              id="registerEmail"
              placeholder="Enter your email address"
              required
              className="w-full rounded-lg border border-[#3d3a3d] bg-[#2d2a2d] px-4 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {/* User Type */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="userType"
              className="text-sm font-medium text-gray-300"
            >
              Account Type*
            </label>
            <select
              id="userType"
              required
              className="w-full rounded-lg border border-[#3d3a3d] bg-[#2d2a2d] px-4 py-2.5 text-sm text-white outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
              value={userType}
              onChange={(e) => setUserType(e.target.value)}
            >
              <option value="1">Customer</option>
              <option value="2">Seller</option>
              <option value="3">Admin</option>
            </select>
          </div>

          {/* Password */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="registerPassword"
              className="text-sm font-medium text-gray-300"
            >
              Password*
            </label>
            <div className="flex items-center rounded-lg border border-[#3d3a3d] bg-[#2d2a2d] px-4 focus-within:border-purple-500 focus-within:ring-1 focus-within:ring-purple-500">
              <input
                id="registerPassword"
                type={showPassword ? "text" : "password"}
                placeholder="············"
                required
                minLength={8}
                className="grow bg-transparent py-2.5 text-sm text-white placeholder-gray-500 outline-none"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="toggle password"
                className="ml-2 text-gray-400 hover:text-white transition-colors"
              >
                {showPassword ? (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"
                    />
                  </svg>
                ) : (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                    />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="confirmPassword"
              className="text-sm font-medium text-gray-300"
            >
              Confirm Password*
            </label>
            <div className="flex items-center rounded-lg border border-[#3d3a3d] bg-[#2d2a2d] px-4 focus-within:border-purple-500 focus-within:ring-1 focus-within:ring-purple-500">
              <input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="············"
                required
                className="grow bg-transparent py-2.5 text-sm text-white placeholder-gray-500 outline-none"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label="toggle confirm password"
                className="ml-2 text-gray-400 hover:text-white transition-colors"
              >
                {showConfirmPassword ? (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"
                    />
                  </svg>
                ) : (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                    />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Address (Optional) */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="address"
              className="text-sm font-medium text-gray-300"
            >
              Address <span className="text-gray-500">(optional)</span>
            </label>
            <input
              type="text"
              id="address"
              placeholder="Enter your address"
              className="w-full rounded-lg border border-[#3d3a3d] bg-[#2d2a2d] px-4 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          {/* Code (Optional) */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="code"
              className="text-sm font-medium text-gray-300"
            >
              Code <span className="text-gray-500">(optional)</span>
            </label>
            <input
              type="text"
              id="code"
              placeholder="Enter referral or invite code"
              className="w-full rounded-lg border border-[#3d3a3d] bg-[#2d2a2d] px-4 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#2d2a2d] border border-[#3d3a3d] py-2.5 text-sm font-medium text-white hover:bg-[#3d3a3d] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? "Creating account..." : "Create account"}
          </button>

          {/* Login Link */}
          <p className="text-center text-sm text-gray-400">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-medium text-purple-500 hover:text-purple-400 transition-colors"
            >
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default RegisterPage;
