import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import { session } from './api';
import Login from './Login';
import Products from './Products';
import Review from './Review';
import Stats from './Stats';
import './styles.css';

function Shell() {
  const navigate = useNavigate();
  if (!session.token) return <Navigate to="/login" replace />;
  return (
    <>
      <header className="top">
        <Link to="/dashboard" className="brand">
          <img src={`${import.meta.env.BASE_URL}Logo.svg`} alt="" />
          سالمینا
        </Link>
        <nav>
          <NavLink to="/dashboard">محصولات</NavLink>
          <NavLink to="/user-stats">آمار</NavLink>
        </nav>
        <span className="who">{session.username}</span>
        <button className="quiet" onClick={() => { session.clear(); navigate('/login'); }}>خروج</button>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename="/datapanel">
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Shell />}>
          <Route path="/dashboard" element={<Products />} />
          <Route path="/review/:id" element={<Review />} />
          <Route path="/user-stats" element={<Stats />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
