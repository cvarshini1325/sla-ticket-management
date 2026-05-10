import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

import Login from './pages/Login';
import Register from './pages/Register';
import RequesterDashboard from './pages/RequesterDashboard';
import AgentDashboard from './pages/AgentDashboard';
import AdminDashboard from './pages/AdminDashboard';
import CreateTicket from './pages/CreateTicket';
import TicketDetail from './pages/TicketDetail';
import SlaConfig from './pages/SlaConfig';
import SlaReport from './pages/SlaReport';
import Layout from './components/Layout';

const ProtectedRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ display:'flex', justifyContent:'center', alignItems:'center', height:'100vh' }}>Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
};

const DashboardRedirect = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'REQUESTER') return <Navigate to="/requester" replace />;
  if (user.role === 'AGENT') return <Navigate to="/agent" replace />;
  if (user.role === 'ADMIN') return <Navigate to="/admin" replace />;
  return <Navigate to="/login" replace />;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<ProtectedRoute><DashboardRedirect /></ProtectedRoute>} />

          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<DashboardRedirect />} />

            {/* REQUESTER */}
            <Route path="requester" element={
              <ProtectedRoute roles={['REQUESTER']}>
                <RequesterDashboard />
              </ProtectedRoute>
            } />
            <Route path="tickets/new" element={
              <ProtectedRoute roles={['REQUESTER']}>
                <CreateTicket />
              </ProtectedRoute>
            } />

            {/* AGENT */}
            <Route path="agent" element={
              <ProtectedRoute roles={['AGENT']}>
                <AgentDashboard />
              </ProtectedRoute>
            } />

            {/* ADMIN */}
            <Route path="admin" element={
              <ProtectedRoute roles={['ADMIN']}>
                <AdminDashboard />
              </ProtectedRoute>
            } />
            <Route path="admin/sla-config" element={
              <ProtectedRoute roles={['ADMIN']}>
                <SlaConfig />
              </ProtectedRoute>
            } />
            <Route path="admin/sla-report" element={
              <ProtectedRoute roles={['ADMIN']}>
                <SlaReport />
              </ProtectedRoute>
            } />

            {/* Shared */}
            <Route path="tickets/:id" element={
              <ProtectedRoute roles={['REQUESTER', 'AGENT', 'ADMIN']}>
                <TicketDetail />
              </ProtectedRoute>
            } />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
