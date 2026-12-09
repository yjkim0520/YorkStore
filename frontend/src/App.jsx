import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import AccountPage from './pages/AccountPage.jsx';
import AdminPage from './pages/admin/AdminPage.jsx';
import StorePage from './pages/StorePage.jsx';

export default function App() {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="top">
        <h1>YorkStore</h1>
        <Link to="/account">Account</Link>
        {user?.role === 'ADMIN' && <Link to="/admin">Admin</Link>}
        {user && <button className="secondary" onClick={logout}>Sign out</button>}
      </header>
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
