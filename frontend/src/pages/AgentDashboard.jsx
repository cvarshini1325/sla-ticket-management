import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import TicketCard from '../components/TicketCard';
import { useAuth } from '../context/AuthContext';

const AgentDashboard = () => {
  const { user } = useAuth();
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

  const breachedCount = tickets.filter(t => t.response_breached || t.resolution_breached).length;
  const myTickets = tickets.filter(t => t.agent_id === user?.id).length;
  const openCount = tickets.filter(t => t.status === 'OPEN').length;

  const StatCard = ({ label, value, color, sub }) => (
    <div style={{
      background: '#fff', borderRadius: '10px', padding: '16px 20px',
      border: '1px solid #e2e8f0', borderTop: `3px solid ${color}`,
    }}>
      <div style={{ fontSize: '1.6rem', fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>{label}</div>
      {sub && <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '2px' }}>{sub}</div>}
    </div>
  );

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1e293b' }}>Agent Dashboard</h1>
        <p style={{ color: '#64748b', marginTop: '2px' }}>Welcome, {user?.name} — manage and resolve tickets</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '24px' }}>
        <StatCard label="Total Visible" value={pagination.total || 0} color="#2563eb" />
        <StatCard label="Assigned to Me" value={myTickets} color="#0369a1" />
        <StatCard label="Open / Unassigned" value={openCount} color="#ca8a04" />
        <StatCard label="SLA Breached" value={breachedCount} color="#dc2626" sub="Needs immediate attention" />
      </div>

      {/* Filters */}
      <div style={{
        background: '#fff', borderRadius: '10px', padding: '16px',
        border: '1px solid #e2e8f0', marginBottom: '16px',
        display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center',
      }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#374151' }}>Filter:</span>

        <select
          value={filter.status}
          onChange={e => setFilter({ ...filter, status: e.target.value })}
          style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.85rem' }}
        >
          <option value="">All Statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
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
          <option value="true">🚨 Breached Only</option>
        </select>

        <button
          onClick={() => setFilter({ status: '', priority: '', breached: '' })}
          style={{
            padding: '8px 14px', background: '#f1f5f9', border: '1px solid #e2e8f0',
            borderRadius: '6px', fontSize: '0.85rem', color: '#475569',
          }}
        >
          Clear
        </button>
      </div>

      {/* Breached alert banner */}
      {breachedCount > 0 && (
        <div style={{
          background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '8px',
          padding: '12px 16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px',
        }}>
          <span style={{ fontSize: '1.2rem' }}>🚨</span>
          <span style={{ color: '#dc2626', fontWeight: 600, fontSize: '0.9rem' }}>
            {breachedCount} ticket{breachedCount > 1 ? 's have' : ' has'} breached SLA — immediate action required
          </span>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Loading tickets...</div>
      ) : tickets.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '60px', background: '#fff',
          borderRadius: '12px', border: '1px solid #e2e8f0',
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '12px' }}>✅</div>
          <div style={{ fontWeight: 600, color: '#374151' }}>No tickets to show</div>
          <div style={{ color: '#64748b', marginTop: '4px', fontSize: '0.9rem' }}>All caught up!</div>
        </div>
      ) : (
        <>
          {tickets.map(ticket => <TicketCard key={ticket.id} ticket={ticket} />)}
          {pagination.totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '16px' }}>
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(p => (
                <button
                  key={p} onClick={() => fetchTickets(p)}
                  style={{
                    padding: '6px 12px', border: '1px solid #e2e8f0', borderRadius: '6px',
                    background: p === pagination.page ? '#2563eb' : '#fff',
                    color: p === pagination.page ? '#fff' : '#475569',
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

export default AgentDashboard;
