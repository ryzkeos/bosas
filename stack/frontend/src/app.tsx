import { Navigate, Route, Routes } from 'react-router-dom';
import { BrowseLayout } from './components/browse_layout';
import { AuthPage } from './pages/auth_page';
import { CoverPage } from './pages/cover_page';
import { NotFoundPage } from './pages/not_found_page';
import { SearchPage } from './pages/search_page';
import { ThemePage } from './pages/theme_page';
import { BoardPage } from './pages/board_page';
import { InputPage } from './pages/input_page';
import { SummaryPage } from './pages/summary_page';
import { CategoryPage } from './pages/category_page';
import { InclusionPage } from './pages/inclusion_page';
import { UsersPage } from './pages/users_page';
import { ProfilePage } from './pages/profile_page';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<CoverPage />} />
      <Route element={<BrowseLayout />}>
        <Route path="browse" element={<BoardPage />} />
        <Route path="categories/:category_id" element={<CategoryPage />} />
        <Route path="themes/:theme_id" element={<ThemePage />} />
        <Route path="inclusions/:inclusion_id" element={<InclusionPage />} />
        <Route path="summary" element={<SummaryPage />} />
        <Route path="input" element={<InputPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="signup" element={<AuthPage mode="signup" />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="admin" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
