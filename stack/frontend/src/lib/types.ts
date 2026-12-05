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

export type CategoryListItem = Category & { theme_count: number; inclusion_count: number };
export type ThemeListItem = Theme & { inclusion_count: number };
export type BoardInclusion = Inclusion & { theme_name: string; category_id: string; category_name: string };

export interface BoardData {
  categories: CategoryListItem[];
  themes: ThemeListItem[];
  inclusions: BoardInclusion[];
}

export interface CategoryDetail {
  category: Category;
  themes: ThemeListItem[];
}

export interface ThemeDetail {
  theme: Theme;
  category: Category;
  themes: ThemeListItem[];
  inclusions: Inclusion[];
}

export interface InclusionDetail {
  inclusion: Inclusion;
  theme: Theme;
  category: Category;
  themes: ThemeListItem[];
  siblings: Inclusion[];
}

export interface SearchResults {
  query: string;
  categories: Category[];
  themes: (Theme & { category_name: string })[];
  inclusions: BoardInclusion[];
}

export type SearchType = 'categories' | 'themes' | 'inclusions';

export type UserRole = 'admin' | 'user';

export interface AppUser {
  id: string;
  email: string;
  name: string;
  avatar_url: string;
  role: UserRole;
  created_at: string;
}
