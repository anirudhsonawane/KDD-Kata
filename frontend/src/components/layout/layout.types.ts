export interface LayoutUser {
  id: string;
  name: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
}

export interface LayoutProps {
  user: LayoutUser | null;
  onSignOut?: () => void;
}
