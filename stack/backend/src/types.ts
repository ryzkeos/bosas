export interface Category {
  id: string;
  name: string;
  description: string;
  image_url: string;
}

export interface Theme {
  id: string;
  category_id: string;
  name: string;
  description: string;
  image_url: string;
}

export interface Inclusion {
  id: string;
  theme_id: string;
  name: string;
  unit: string;
  price_php: number;
  description: string;
  image_url: string;
}

export type UserRole = 'admin' | 'user';

export interface User {
  id: string;
  email: string;
  name: string;
  avatar_url: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

export type PublicUser = Omit<User, 'password_hash'>;
