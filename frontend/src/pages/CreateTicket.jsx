import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';

const CreateTicket = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', description: '', priority: 'MEDIUM' });
  const [slaRules, setSlaRules] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/sla/rules').then(res => setSlaRules(res.data.slaRules)).catch(() => {});
  }, []);

  const selectedSla = slaRules.find(r => r.priority === form.priority);

  const formatTime = (minutes) => {
    if (!minutes) return '—';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h > 0 && m > 0) return `${h}h ${m}m`;
    if (h > 0) return `${h}h`;
    return `${m}m`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    setLoading(true);
    try {
      const res = await api.post('/tickets', form);
      toast.success('Ticket created successfully!');
      navigate(`/tickets/${res.data.ticket.id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create ticket');
    } finally {
      setLoading(false);
    }
  };

  const priorityInfo = {
    LOW:      { color: '#16a34a', bg: '#f0fdf4', label: 'Low Priority' },
    MEDIUM:   { color: '#ca8a04', bg: '#fefce8', label: 'Medium Priority' },
    HIGH:     { color: '#ea580c', bg: '#fff7ed', label: 'High Priority' },
    CRITICAL: { color: '#dc2626', bg: '#fef2f2', label: 'Critical Priority' },
  };

  const pi = priorityInfo[form.priority];

  return (
    <div style={{ maxWidth: '640px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1e293b' }}>Create New Ticket</h1>
        <p style={{ color: '#64748b', marginTop: '4px' }}>Submit a support request with priority</p>
      </div>

      <div style={{ background: '#fff', borderRadius: '12px', padding: '28px', border: '1px solid #e2e8f0' }}>
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontWeight: 500, marginBottom: '6px', color: '#374151' }}>
              Title <span style={{ color: '#dc2626' }}>*</span>
            </label>
            <input
              type="text"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              required
              placeholder="Brief description of the issue"
              maxLength={500}
              style={{
                width: '100%', padding: '10px 14px', border: '1px solid #d1d5db',
                borderRadius: '8px', fontSize: '0.95rem', outline: 'none',
              }}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontWeight: 500, marginBottom: '6px', color: '#374151' }}>
              Description
            </label>
            <textarea
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              placeholder="Provide detailed information about the issue..."
              rows={5}
              style={{
                width: '100%', padding: '10px 14px', border: '1px solid #d1d5db',
                borderRadius: '8px', fontSize: '0.95rem', outline: 'none',
                resize: 'vertical',
              }}
            />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', fontWeight: 500, marginBottom: '6px', color: '#374151' }}>
              Priority <span style={{ color: '#dc2626' }}>*</span>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
              {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map(p => {
                const info = priorityInfo[p];
                const isSelected = form.priority === p;
                return (
                  <button
                    key={p} type="button"
                    onClick={() => setForm({ ...form, priority: p })}
                    style={{
                      padding: '10px 8px', border: `2px solid ${isSelected ? info.color : '#e2e8f0'}`,
                      borderRadius: '8px', background: isSelected ? info.bg : '#fff',
                      color: isSelected ? info.color : '#64748b',
                      fontWeight: isSelected ? 700 : 400, fontSize: '0.85rem',
                      transition: 'all 0.15s',
                    }}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          {/* SLA Preview */}
          {selectedSla && (
            <div style={{
              padding: '14px', background: pi.bg, borderRadius: '8px',
              border: `1px solid ${pi.color}30`, marginBottom: '24px',
            }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: pi.color, marginBottom: '8px' }}>
                📋 SLA for {form.priority} priority
              </div>
              <div style={{ display: 'flex', gap: '24px', fontSize: '0.85rem', color: '#475569' }}>
                <div>
                  <span style={{ fontWeight: 500 }}>Response deadline:</span>{' '}
                  {formatTime(selectedSla.response_time_minutes)}
                </div>
                <div>
                  <span style={{ fontWeight: 500 }}>Resolution deadline:</span>{' '}
                  {formatTime(selectedSla.resolution_time_minutes)}
                </div>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              type="button"
              onClick={() => navigate('/requester')}
              style={{
                flex: 1, padding: '12px', background: '#f1f5f9', color: '#475569',
                border: '1px solid #e2e8f0', borderRadius: '8px', fontWeight: 500,
              }}
            >
              Cancel
            </button>
            <button
              type="submit" disabled={loading}
              style={{
                flex: 2, padding: '12px',
                background: loading ? '#93c5fd' : '#2563eb',
                color: '#fff', border: 'none', borderRadius: '8px',
                fontWeight: 600, fontSize: '1rem',
              }}
            >
              {loading ? 'Creating...' : 'Create Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateTicket;
