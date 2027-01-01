import axios from "axios";
import Cookies from "js-cookie";
import type { UserCreateRequestPayload } from "../interfaces/auth/UserCreateRequestPayload";
import type { UserProfile } from "../interfaces/auth/UserProfile";

const API_BASE_URL =
  import.meta.env.VITE_BACKEND_API_URL ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:8082/api";

const USER_PROFILE_STORAGE_KEY = "lailah_user_profile";

function storeAuthToken(token: string) {
  Cookies.set("bearerToken", token, { expires: 7 });
}

function getAuthToken(): string | undefined {
  return Cookies.get("bearerToken") || Cookies.get("auth_token");
}

function getAuthHeaders(token?: string): Record<string, string> {
  const authToken = token ?? getAuthToken();
  return {
    Accept: "application/json",
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
  };
}

function storeUserProfile(profile: UserProfile) {
  try {
    localStorage.setItem(USER_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage errors (e.g. private browsing / quota exceeded)
  }
}

function getStoredUserProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(USER_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

function clearStoredUserProfile() {
  try {
    localStorage.removeItem(USER_PROFILE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

async function loginUser(email: string, password: string): Promise<string> {
  const response = await axios.post(`${API_BASE_URL}/auth/login`, {
    email,
    password,
  });
  const { access_token } = response.data;
  storeAuthToken(access_token);
  return access_token;
}

async function registerUser(payload: UserCreateRequestPayload) {
  const response = await axios.post(`${API_BASE_URL}/user`, payload, {
    headers: { Accept: "application/json" },
  });
  return response.data;
}

async function getUserProfile(token?: string): Promise<UserProfile> {
  const authToken = token ?? getAuthToken();
  if (!authToken) {
    throw new Error("No authentication token available");
  }

  const response = await axios.get(`${API_BASE_URL}/user/profile`, {
    headers: getAuthHeaders(authToken),
  });

  const profile: UserProfile = response.data?.user ?? response.data;
  storeUserProfile(profile);
  return profile;
}

function logoutUser() {
  Cookies.remove("bearerToken");
  Cookies.remove("auth_token");
  clearStoredUserProfile();
}

export {
  loginUser,
  registerUser,
  getUserProfile,
  storeAuthToken,
  getAuthToken,
  getAuthHeaders,
  storeUserProfile,
  getStoredUserProfile,
  clearStoredUserProfile,
  logoutUser,
};
