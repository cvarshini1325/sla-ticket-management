import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import TicketCard from '../components/TicketCard';
import toast from 'react-hot-toast';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ status: '', priority: '', breached: '' });
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [assignModal, setAssignModal] = useState(null); // ticket id
  const [selectedAgent, setSelectedAgent] = useState('');

  const fetchData = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (filter.status) params.status = filter.status;
      if (filter.priority) params.priority = filter.priority;
      if (filter.breached) params.breached = filter.breached;

      const [ticketsRes, agentsRes] = await Promise.all([
        api.get('/tickets', { params }),
        api.get('/tickets/agents'),
      ]);
      setTickets(ticketsRes.data.tickets);
      setPagination(ticketsRes.data.pagination);
      setAgents(agentsRes.data.agents);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(1); }, [filter]);

  const handleAssign = async () => {
    if (!selectedAgent) { toast.error('Select an agent'); return; }
    try {
      await api.patch(`/tickets/${assignModal}/assign`, { agent_id: parseInt(selectedAgent) });
      toast.success('Ticket assigned');
      setAssignModal(null);
      setSelectedAgent('');
      fetchData(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Assignment failed');
    }
  };

  const breachedCount = tickets.filter(t => t.response_breached || t.resolution_breached).length;
  const openCount = tickets.filter(t => t.status === 'OPEN').length;
  const resolvedCount = tickets.filter(t => t.status === 'RESOLVED').length;

  const StatCard = ({ label, value, color, onClick }) => (
    <div
      onClick={onClick}
      style={{
        background: '#fff', borderRadius: '10px', padding: '16px 20px',
        border: '1px solid #e2e8f0', borderTop: `3px solid ${color}`,
        cursor: onClick ? 'pointer' : 'default',
        transition: 'box-shadow 0.15s',
      }}
      onMouseEnter={e => onClick && (e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)')}
      onMouseLeave={e => (e.currentTarget.style.boxShadow = 'none')}
    >
      <div style={{ fontSize: '1.6rem', fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>{label}</div>
    </div>
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1e293b' }}>Admin Dashboard</h1>
          <p style={{ color: '#64748b', marginTop: '2px' }}>Manage all tickets and SLA compliance</p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => navigate('/admin/sla-config')}
            style={{
              padding: '10px 16px', background: '#7c3aed', color: '#fff',
              border: 'none', borderRadius: '8px', fontWeight: 600, fontSize: '0.85rem',
            }}
          >
            ⚙️ SLA Config
          </button>
          <button
            onClick={() => navigate('/admin/sla-report')}
            style={{
              padding: '10px 16px', background: '#0369a1', color: '#fff',
              border: 'none', borderRadius: '8px', fontWeight: 600, fontSize: '0.85rem',
            }}
          >
            📊 SLA Report
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px', marginBottom: '24px' }}>
        <StatCard label="Total Tickets" value={pagination.total || 0} color="#2563eb" />
        <StatCard label="Open" value={openCount} color="#0369a1" />
        <StatCard label="Resolved" value={resolvedCount} color="#16a34a" />
        <StatCard label="SLA Breached" value={breachedCount} color="#dc2626"
          onClick={() => setFilter({ ...filter, breached: 'true' })} />
        <StatCard label="Agents" value={agents.length} color="#7c3aed" />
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
          <option value="true">🚨 Breached Only</option>
        </select>
        <button
          onClick={() => setFilter({ status: '', priority: '', breached: '' })}
          style={{ padding: '8px 14px', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.85rem', color: '#475569' }}
        >
          Clear
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Loading...</div>
      ) : tickets.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px', background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '3rem', marginBottom: '12px' }}>📭</div>
          <div style={{ fontWeight: 600, color: '#374151' }}>No tickets found</div>
        </div>
      ) : (
        <>
          {tickets.map(ticket => (
            <div key={ticket.id} style={{ position: 'relative' }}>
              <TicketCard ticket={ticket} />
              {/* Assign button overlay */}
              <button
                onClick={(e) => { e.stopPropagation(); setAssignModal(ticket.id); setSelectedAgent(ticket.agent_id || ''); }}
                style={{
                  position: 'absolute', top: '12px', right: '12px',
                  padding: '4px 10px', background: '#f1f5f9', border: '1px solid #e2e8f0',
                  borderRadius: '6px', fontSize: '0.75rem', color: '#475569', zIndex: 10,
                }}
              >
                {ticket.agent_name ? '🔄 Reassign' : '👤 Assign'}
              </button>
            </div>
          ))}
          {pagination.totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '16px' }}>
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => fetchData(p)}
                  style={{
                    padding: '6px 12px', border: '1px solid #e2e8f0', borderRadius: '6px',
                    background: p === pagination.page ? '#2563eb' : '#fff',
                    color: p === pagination.page ? '#fff' : '#475569',
                  }}
                >{p}</button>
              ))}
            </div>
          )}
        </>
      )}

      {/* Assign Modal */}
      {assignModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        }}>
          <div style={{ background: '#fff', borderRadius: '12px', padding: '28px', width: '380px' }}>
            <h3 style={{ fontWeight: 700, marginBottom: '16px' }}>Assign Ticket #{assignModal}</h3>
            <select
              value={selectedAgent}
              onChange={e => setSelectedAgent(e.target.value)}
              style={{ width: '100%', padding: '10px', border: '1px solid #d1d5db', borderRadius: '6px', marginBottom: '16px' }}
            >
              <option value="">Select an agent...</option>
              {agents.map(a => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.open_tickets} open tickets)
                </option>
              ))}
            </select>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => { setAssignModal(null); setSelectedAgent(''); }}
                style={{ flex: 1, padding: '10px', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '6px' }}
              >
                Cancel
              </button>
              <button
                onClick={handleAssign}
                style={{ flex: 1, padding: '10px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 600 }}
              >
                Assign
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
