import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import TicketCard from '../components/TicketCard';
import { useAuth } from '../context/AuthContext';

const RequesterDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ status: '', priority: '', breached: '' });
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });

  const fetchTickets = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (filter.status) params.status = filter.status;
      if (filter.priority) params.priority = filter.priority;
      if (filter.breached) params.breached = filter.breached;
      const res = await api.get('/tickets', { params });
      setTickets(res.data.tickets);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTickets(1); }, [filter]);

  const stats = {
    total: tickets.length,
    open: tickets.filter(t => t.status === 'OPEN').length,
    inProgress: tickets.filter(t => t.status === 'IN_PROGRESS').length,
    breached: tickets.filter(t => t.response_breached || t.resolution_breached).length,
  };

  const StatCard = ({ label, value, color }) => (
    <div style={{
      background: '#fff', borderRadius: '10px', padding: '16px 20px',
      border: '1px solid #e2e8f0', borderTop: `3px solid ${color}`,
    }}>
      <div style={{ fontSize: '1.6rem', fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>{label}</div>
    </div>
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1e293b' }}>My Tickets</h1>
          <p style={{ color: '#64748b', marginTop: '2px' }}>Welcome back, {user?.name}</p>
        </div>
        <button
          onClick={() => navigate('/tickets/new')}
          style={{
            padding: '10px 20px', background: '#2563eb', color: '#fff',
            border: 'none', borderRadius: '8px', fontWeight: 600, fontSize: '0.9rem',
          }}
        >
          + New Ticket
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '24px' }}>
        <StatCard label="Total Tickets" value={pagination.total || 0} color="#2563eb" />
        <StatCard label="Open" value={stats.open} color="#0369a1" />
        <StatCard label="In Progress" value={stats.inProgress} color="#ca8a04" />
        <StatCard label="SLA Breached" value={stats.breached} color="#dc2626" />
      </div>

      {/* Filters */}
      <div style={{
        background: '#fff', borderRadius: '10px', padding: '16px',
        border: '1px solid #e2e8f0', marginBottom: '16px',
        display: 'flex', gap: '12px', flexWrap: 'wrap',
      }}>
        <select
          value={filter.status}
          onChange={e => setFilter({ ...filter, status: e.target.value })}
          style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.85rem' }}
        >
          <option value="">All Statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="CLOSED">Closed</option>
        </select>

        <select
          value={filter.priority}
          onChange={e => setFilter({ ...filter, priority: e.target.value })}
          style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.85rem' }}
        >
          <option value="">All Priorities</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>

        <select
          value={filter.breached}
          onChange={e => setFilter({ ...filter, breached: e.target.value })}
          style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.85rem' }}
        >
          <option value="">All Tickets</option>
          <option value="true">SLA Breached Only</option>
        </select>

        <button
          onClick={() => setFilter({ status: '', priority: '', breached: '' })}
          style={{
            padding: '8px 14px', background: '#f1f5f9', border: '1px solid #e2e8f0',
            borderRadius: '6px', fontSize: '0.85rem', color: '#475569',
          }}
        >
          Clear Filters
        </button>
      </div>

      {/* Ticket list */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Loading tickets...</div>
      ) : tickets.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '60px', background: '#fff',
          borderRadius: '12px', border: '1px solid #e2e8f0',
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '12px' }}>📭</div>
          <div style={{ fontWeight: 600, color: '#374151' }}>No tickets found</div>
          <div style={{ color: '#64748b', marginTop: '4px', fontSize: '0.9rem' }}>
            Create your first ticket to get started
          </div>
          <button
            onClick={() => navigate('/tickets/new')}
            style={{
              marginTop: '16px', padding: '10px 20px', background: '#2563eb',
              color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 600,
            }}
          >
            Create Ticket
          </button>
        </div>
      ) : (
        <>
          {tickets.map(ticket => <TicketCard key={ticket.id} ticket={ticket} />)}
          {pagination.totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '16px' }}>
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  onClick={() => fetchTickets(p)}
                  style={{
                    padding: '6px 12px', border: '1px solid #e2e8f0', borderRadius: '6px',
                    background: p === pagination.page ? '#2563eb' : '#fff',
                    color: p === pagination.page ? '#fff' : '#475569',
                    fontWeight: p === pagination.page ? 600 : 400,
                  }}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default RequesterDashboard;
