import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import AccountPage from './pages/AccountPage.jsx';
import AdminPage from './pages/admin/AdminPage.jsx';
import StorePage from './pages/StorePage.jsx';

export default function App() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const isAccountPage = location.pathname === '/account';
  const isAdminPage = location.pathname === '/admin';
  return (
    <>
      {(isAccountPage || isAdminPage) && (
        <header className="top">
          <h1>
            <Link to="/">YorkStore</Link>
          </h1>
          <Link to="/">Home</Link>
          <Link to="/account">Account</Link>
          {user?.role === 'ADMIN' && <Link to="/admin">Admin</Link>}
          {user && <button className="secondary" onClick={logout}>Sign out</button>}
        </header>
      )}
      <main>
        <Routes>
          <Route path="/" element={<StorePage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
