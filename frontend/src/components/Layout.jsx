import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const Layout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    toast.success('Logged out');
    navigate('/login');
  };

  const navLinks = {
    REQUESTER: [
      { to: '/requester', label: '📋 My Tickets' },
      { to: '/tickets/new', label: '➕ New Ticket' },
    ],
    AGENT: [
      { to: '/agent', label: '🎫 Assigned Tickets' },
    ],
    ADMIN: [
      { to: '/admin', label: '🏠 Dashboard' },
      { to: '/admin/sla-config', label: '⚙️ SLA Config' },
      { to: '/admin/sla-report', label: '📊 SLA Report' },
    ],
  };

  const links = navLinks[user?.role] || [];

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <aside style={{
        width: '240px', background: '#1e293b', color: '#e2e8f0',
        display: 'flex', flexDirection: 'column', padding: '0',
        position: 'fixed', top: 0, left: 0, height: '100vh', zIndex: 100,
      }}>
        <div style={{ padding: '24px 20px', borderBottom: '1px solid #334155' }}>
          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#f8fafc' }}>🎯 SLA Tracker</div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '4px' }}>Ticket Management</div>
        </div>

        <nav style={{ flex: 1, padding: '16px 0' }}>
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end
              style={({ isActive }) => ({
                display: 'block', padding: '10px 20px',
                color: isActive ? '#38bdf8' : '#cbd5e1',
                background: isActive ? '#0f172a' : 'transparent',
                borderLeft: isActive ? '3px solid #38bdf8' : '3px solid transparent',
                fontSize: '0.9rem', fontWeight: isActive ? 600 : 400,
                transition: 'all 0.15s',
              })}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div style={{ padding: '16px 20px', borderTop: '1px solid #334155' }}>
          <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>{user?.name}</div>
          <div style={{
            display: 'inline-block', padding: '2px 8px', borderRadius: '12px',
            fontSize: '0.7rem', fontWeight: 600, marginBottom: '12px',
            background: user?.role === 'ADMIN' ? '#7c3aed' : user?.role === 'AGENT' ? '#0369a1' : '#065f46',
            color: '#fff',
          }}>
            {user?.role}
          </div>
          <button
            onClick={handleLogout}
            style={{
              display: 'block', width: '100%', padding: '8px',
              background: '#dc2626', color: '#fff', border: 'none',
              borderRadius: '6px', fontSize: '0.85rem', fontWeight: 500,
            }}
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main style={{ marginLeft: '240px', flex: 1, padding: '32px', minHeight: '100vh' }}>
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
