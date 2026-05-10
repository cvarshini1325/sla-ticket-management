import React from 'react';
import { useNavigate } from 'react-router-dom';
import SlaTimer from './SlaTimer';

const priorityColors = {
  CRITICAL: { bg: '#fef2f2', border: '#fca5a5', text: '#dc2626' },
  HIGH:     { bg: '#fff7ed', border: '#fdba74', text: '#ea580c' },
  MEDIUM:   { bg: '#fefce8', border: '#fde047', text: '#ca8a04' },
  LOW:      { bg: '#f0fdf4', border: '#86efac', text: '#16a34a' },
};

const statusColors = {
  OPEN:        { bg: '#eff6ff', text: '#2563eb' },
  IN_PROGRESS: { bg: '#fef9c3', text: '#854d0e' },
  RESOLVED:    { bg: '#f0fdf4', text: '#15803d' },
  CLOSED:      { bg: '#f1f5f9', text: '#475569' },
};

const TicketCard = ({ ticket }) => {
  const navigate = useNavigate();
  const pc = priorityColors[ticket.priority] || priorityColors.LOW;
  const sc = statusColors[ticket.status] || statusColors.OPEN;
  const isBreached = ticket.response_breached || ticket.resolution_breached;

  return (
    <div
      onClick={() => navigate(`/tickets/${ticket.id}`)}
      style={{
        background: '#fff',
        border: `1px solid ${isBreached ? '#fca5a5' : '#e2e8f0'}`,
        borderLeft: `4px solid ${isBreached ? '#dc2626' : pc.border}`,
        borderRadius: '8px',
        padding: '16px',
        cursor: 'pointer',
        transition: 'box-shadow 0.15s',
        marginBottom: '10px',
      }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'}
      onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>#{ticket.id}</span>
            {isBreached && (
              <span style={{
                padding: '2px 8px', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 700,
                background: '#fef2f2', color: '#dc2626', border: '1px solid #fca5a5',
              }}>
                🚨 SLA BREACHED
              </span>
            )}
          </div>
          <div style={{ fontWeight: 600, fontSize: '0.95rem', color: '#1e293b' }}>{ticket.title}</div>
        </div>
        <div style={{ display: 'flex', gap: '6px', flexShrink: 0, marginLeft: '12px' }}>
          <span style={{
            padding: '3px 10px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 600,
            background: pc.bg, color: pc.text, border: `1px solid ${pc.border}`,
          }}>
            {ticket.priority}
          </span>
          <span style={{
            padding: '3px 10px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 600,
            background: sc.bg, color: sc.text,
          }}>
            {ticket.status.replace('_', ' ')}
          </span>
        </div>
      </div>

      <div style={{ marginBottom: '10px' }}>
        <SlaTimer ticket={ticket} />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#64748b' }}>
        <span>By: {ticket.requester_name}</span>
        {ticket.agent_name && <span>Agent: {ticket.agent_name}</span>}
        <span>{new Date(ticket.created_at).toLocaleDateString()}</span>
      </div>
    </div>
  );
};

export default TicketCard;
