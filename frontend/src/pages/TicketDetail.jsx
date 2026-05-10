import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const formatMinutes = (minutes) => {
  if (minutes === null || minutes === undefined) return '—';
  const abs = Math.abs(Math.round(parseFloat(minutes)));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const sign = parseFloat(minutes) < 0 ? 'Overdue by ' : '';
  if (h > 0) return `${sign}${h}h ${m}m`;
  return `${sign}${m}m`;
};

const priorityColors = {
  CRITICAL: '#dc2626', HIGH: '#ea580c', MEDIUM: '#ca8a04', LOW: '#16a34a',
};

const statusColors = {
  OPEN: '#2563eb', IN_PROGRESS: '#ca8a04', RESOLVED: '#16a34a', CLOSED: '#475569',
};

const TicketDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [activities, setActivities] = useState([]);
  const [slaData, setSlaData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [updateForm, setUpdateForm] = useState({ status: '', notes: '' });
  const [showUpdate, setShowUpdate] = useState(false);

  const fetchData = async () => {
    try {
      const [ticketRes, slaRes] = await Promise.all([
        api.get(`/tickets/${id}`),
        api.get(`/tickets/${id}/sla`),
      ]);
      setTicket(ticketRes.data.ticket);
      setActivities(ticketRes.data.activities);
      setSlaData(slaRes.data);
      setUpdateForm({ status: ticketRes.data.ticket.status, notes: '' });
    } catch (err) {
      toast.error('Failed to load ticket');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [id]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      await api.patch(`/tickets/${id}`, updateForm);
      toast.success('Ticket updated');
      setShowUpdate(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '60px', color: '#64748b' }}>Loading...</div>;
  if (!ticket) return null;

  const isBreached = ticket.response_breached || ticket.resolution_breached;
  const canUpdate = user?.role === 'AGENT' || user?.role === 'ADMIN';

  const InfoRow = ({ label, value }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
      <span style={{ fontSize: '0.85rem', color: '#64748b' }}>{label}</span>
      <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#1e293b' }}>{value}</span>
    </div>
  );

  return (
    <div style={{ maxWidth: '900px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
        <button
          onClick={() => navigate(-1)}
          style={{ padding: '8px 14px', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.85rem' }}
        >
          ← Back
        </button>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Ticket #{ticket.id}</span>
            {isBreached && (
              <span style={{
                padding: '3px 10px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 700,
                background: '#fef2f2', color: '#dc2626', border: '1px solid #fca5a5',
              }}>
                🚨 SLA BREACHED
              </span>
            )}
          </div>
          <h1 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#1e293b', marginTop: '2px' }}>{ticket.title}</h1>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px' }}>
        {/* Left column */}
        <div>
          {/* Description */}
          <div style={{ background: '#fff', borderRadius: '10px', padding: '20px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#374151', marginBottom: '10px' }}>Description</h3>
            <p style={{ color: '#475569', fontSize: '0.9rem', lineHeight: 1.6 }}>
              {ticket.description || <em style={{ color: '#94a3b8' }}>No description provided</em>}
            </p>
          </div>

          {/* SLA Timers */}
          <div style={{
            background: isBreached ? '#fef2f2' : '#fff',
            borderRadius: '10px', padding: '20px',
            border: `1px solid ${isBreached ? '#fca5a5' : '#e2e8f0'}`,
            marginBottom: '16px',
          }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#374151', marginBottom: '14px' }}>
              ⏱ SLA Status
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              {/* Response SLA */}
              <div style={{
                padding: '14px', borderRadius: '8px',
                background: ticket.response_breached ? '#fef2f2' : '#f0fdf4',
                border: `1px solid ${ticket.response_breached ? '#fca5a5' : '#86efac'}`,
              }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', marginBottom: '6px' }}>
                  RESPONSE SLA
                </div>
                <div style={{
                  fontSize: '1.1rem', fontWeight: 700,
                  color: ticket.response_breached ? '#dc2626' : '#16a34a',
                }}>
                  {ticket.response_breached ? '🚨 BREACHED' : formatMinutes(ticket.response_minutes_remaining)}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '4px' }}>
                  Deadline: {new Date(ticket.sla_response_deadline).toLocaleString()}
                </div>
                {ticket.first_response_at && (
                  <div style={{ fontSize: '0.72rem', color: '#16a34a', marginTop: '2px' }}>
                    ✓ Responded: {new Date(ticket.first_response_at).toLocaleString()}
                  </div>
                )}
              </div>

              {/* Resolution SLA */}
              <div style={{
                padding: '14px', borderRadius: '8px',
                background: ticket.resolution_breached ? '#fef2f2' : '#f0fdf4',
                border: `1px solid ${ticket.resolution_breached ? '#fca5a5' : '#86efac'}`,
              }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', marginBottom: '6px' }}>
                  RESOLUTION SLA
                </div>
                <div style={{
                  fontSize: '1.1rem', fontWeight: 700,
                  color: ticket.resolution_breached ? '#dc2626' : '#16a34a',
                }}>
                  {ticket.resolution_breached ? '🚨 BREACHED' : formatMinutes(ticket.resolution_minutes_remaining)}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '4px' }}>
                  Deadline: {new Date(ticket.sla_resolution_deadline).toLocaleString()}
                </div>
                {ticket.resolved_at && (
                  <div style={{ fontSize: '0.72rem', color: '#16a34a', marginTop: '2px' }}>
                    ✓ Resolved: {new Date(ticket.resolved_at).toLocaleString()}
                  </div>
                )}
              </div>
            </div>

            {/* Breach log */}
            {slaData?.breachLog?.length > 0 && (
              <div style={{ marginTop: '14px', padding: '12px', background: '#fef2f2', borderRadius: '6px' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#dc2626', marginBottom: '6px' }}>
                  Breach History (Permanent)
                </div>
                {slaData.breachLog.map(b => (
                  <div key={b.id} style={{ fontSize: '0.78rem', color: '#7f1d1d', marginBottom: '3px' }}>
                    • {b.breach_type} breach detected at {new Date(b.detected_at).toLocaleString()}
                    {' '}(ticket was {b.ticket_status_at_breach})
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Update form */}
          {canUpdate && ticket.status !== 'CLOSED' && (
            <div style={{ background: '#fff', borderRadius: '10px', padding: '20px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#374151' }}>Update Ticket</h3>
                <button
                  onClick={() => setShowUpdate(!showUpdate)}
                  style={{
                    padding: '6px 14px', background: showUpdate ? '#f1f5f9' : '#2563eb',
                    color: showUpdate ? '#475569' : '#fff', border: 'none', borderRadius: '6px', fontSize: '0.85rem',
                  }}
                >
                  {showUpdate ? 'Cancel' : 'Update Status'}
                </button>
              </div>

              {showUpdate && (
                <form onSubmit={handleUpdate}>
                  <div style={{ marginBottom: '14px' }}>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '6px' }}>
                      New Status
                    </label>
                    <select
                      value={updateForm.status}
                      onChange={e => setUpdateForm({ ...updateForm, status: e.target.value })}
                      style={{ width: '100%', padding: '10px', border: '1px solid #d1d5db', borderRadius: '6px' }}
                    >
                      <option value="OPEN">Open</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="RESOLVED">Resolved</option>
                      {user?.role === 'ADMIN' && <option value="CLOSED">Closed</option>}
                    </select>
                  </div>
                  <div style={{ marginBottom: '14px' }}>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '6px' }}>
                      Notes (optional)
                    </label>
                    <textarea
                      value={updateForm.notes}
                      onChange={e => setUpdateForm({ ...updateForm, notes: e.target.value })}
                      placeholder="Add a note about this update..."
                      rows={3}
                      style={{ width: '100%', padding: '10px', border: '1px solid #d1d5db', borderRadius: '6px', resize: 'vertical' }}
                    />
                  </div>
                  <button
                    type="submit" disabled={updating}
                    style={{
                      padding: '10px 20px', background: updating ? '#93c5fd' : '#2563eb',
                      color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 600,
                    }}
                  >
                    {updating ? 'Saving...' : 'Save Update'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Activity log */}
          <div style={{ background: '#fff', borderRadius: '10px', padding: '20px', border: '1px solid #e2e8f0' }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#374151', marginBottom: '14px' }}>
              Activity Log
            </h3>
            {activities.length === 0 ? (
              <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>No activity yet</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {activities.map(a => (
                  <div key={a.id} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                    <div style={{
                      width: '32px', height: '32px', borderRadius: '50%', background: '#e0f2fe',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '0.75rem', fontWeight: 700, color: '#0369a1', flexShrink: 0,
                    }}>
                      {a.user_name?.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.85rem' }}>
                        <strong>{a.user_name}</strong>
                        <span style={{ color: '#64748b' }}> ({a.user_role})</span>
                        {' — '}
                        <span style={{ color: '#374151' }}>{a.action.replace('_', ' ')}</span>
                        {a.old_status && a.new_status && (
                          <span style={{ color: '#64748b' }}>
                            {' '}({a.old_status} → {a.new_status})
                          </span>
                        )}
                      </div>
                      {a.notes && (
                        <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>{a.notes}</div>
                      )}
                      <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '2px' }}>
                        {new Date(a.created_at).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column — ticket info */}
        <div>
          <div style={{ background: '#fff', borderRadius: '10px', padding: '20px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#374151', marginBottom: '14px' }}>Ticket Info</h3>

            <div style={{ marginBottom: '12px' }}>
              <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>STATUS</span>
              <span style={{
                padding: '4px 12px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 600,
                background: statusColors[ticket.status] + '20', color: statusColors[ticket.status],
              }}>
                {ticket.status.replace('_', ' ')}
              </span>
            </div>

            <div style={{ marginBottom: '12px' }}>
              <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>PRIORITY</span>
              <span style={{
                padding: '4px 12px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 600,
                background: priorityColors[ticket.priority] + '20', color: priorityColors[ticket.priority],
              }}>
                {ticket.priority}
              </span>
            </div>

            <InfoRow label="Requester" value={ticket.requester_name} />
            <InfoRow label="Agent" value={ticket.agent_name || 'Unassigned'} />
            <InfoRow label="Created" value={new Date(ticket.created_at).toLocaleString()} />
            <InfoRow label="Last Updated" value={new Date(ticket.updated_at).toLocaleString()} />
            {ticket.resolved_at && (
              <InfoRow label="Resolved At" value={new Date(ticket.resolved_at).toLocaleString()} />
            )}
            <InfoRow
              label="Age"
              value={formatMinutes(ticket.age_minutes)}
            />
          </div>

          {/* SLA limits */}
          {ticket.response_time_minutes && (
            <div style={{ background: '#fff', borderRadius: '10px', padding: '20px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#374151', marginBottom: '14px' }}>SLA Limits</h3>
              <InfoRow label="Response Limit" value={formatMinutes(ticket.response_time_minutes)} />
              <InfoRow label="Resolution Limit" value={formatMinutes(ticket.resolution_time_minutes)} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TicketDetail;
