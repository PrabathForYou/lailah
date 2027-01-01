export type UserRole = "customer" | "seller" | "admin";

export interface UserProfile {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  user_type?: number;
  code?: string | null;
  address?: string | null;
  role: UserRole;
  is_admin?: boolean;
}
