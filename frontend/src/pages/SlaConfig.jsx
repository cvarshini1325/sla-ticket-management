import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';

const SlaConfig = () => {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    priority: 'HIGH',
    response_time_minutes: '',
    resolution_time_minutes: '',
  });

  const fetchRules = async () => {
    try {
      const res = await api.get('/sla/rules');
      setRules(res.data.slaRules);
    } catch (err) {
      toast.error('Failed to load SLA rules');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRules(); }, []);

  const handleEdit = (rule) => {
    setEditForm({
      priority: rule.priority,
      response_time_minutes: rule.response_time_minutes,
      resolution_time_minutes: rule.resolution_time_minutes,
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editForm.response_time_minutes || !editForm.resolution_time_minutes) {
      toast.error('All fields are required');
      return;
    }
    setSaving(true);
    try {
      await api.post('/sla/rules', {
        priority: editForm.priority,
        response_time_minutes: parseInt(editForm.response_time_minutes),
        resolution_time_minutes: parseInt(editForm.resolution_time_minutes),
      });
      toast.success(`SLA rule for ${editForm.priority} saved`);
      fetchRules();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save rule');
    } finally {
      setSaving(false);
    }
  };

  const formatTime = (minutes) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h > 0 && m > 0) return `${h}h ${m}m`;
    if (h > 0) return `${h}h`;
    return `${m}m`;
  };

  const priorityColors = {
    CRITICAL: '#dc2626', HIGH: '#ea580c', MEDIUM: '#ca8a04', LOW: '#16a34a',
  };

  return (
    <div style={{ maxWidth: '800px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1e293b' }}>SLA Configuration</h1>
        <p style={{ color: '#64748b', marginTop: '4px' }}>Define response and resolution time limits per priority</p>
      </div>

      {/* Current rules */}
      <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', border: '1px solid #e2e8f0', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#374151', marginBottom: '16px' }}>Current SLA Rules</h2>

        {loading ? (
          <div style={{ color: '#64748b', textAlign: 'center', padding: '20px' }}>Loading...</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc' }}>
                  {['Priority', 'Response Limit', 'Resolution Limit', 'Last Updated', 'Action'].map(h => (
                    <th key={h} style={{
                      padding: '10px 14px', textAlign: 'left', fontSize: '0.8rem',
                      fontWeight: 600, color: '#64748b', borderBottom: '1px solid #e2e8f0',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rules.map(rule => (
                  <tr key={rule.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{
                        padding: '3px 10px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 600,
                        background: priorityColors[rule.priority] + '20',
                        color: priorityColors[rule.priority],
                      }}>
                        {rule.priority}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px', fontSize: '0.9rem', fontWeight: 500 }}>
                      {formatTime(rule.response_time_minutes)}
                      <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginLeft: '6px' }}>
                        ({rule.response_time_minutes} min)
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px', fontSize: '0.9rem', fontWeight: 500 }}>
                      {formatTime(rule.resolution_time_minutes)}
                      <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginLeft: '6px' }}>
                        ({rule.resolution_time_minutes} min)
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px', fontSize: '0.8rem', color: '#64748b' }}>
                      {new Date(rule.updated_at).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <button
                        onClick={() => handleEdit(rule)}
                        style={{
                          padding: '5px 12px', background: '#eff6ff', color: '#2563eb',
                          border: '1px solid #bfdbfe', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 500,
                        }}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit form */}
      <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', border: '1px solid #e2e8f0' }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#374151', marginBottom: '16px' }}>
          {rules.find(r => r.priority === editForm.priority) ? 'Edit' : 'Create'} SLA Rule
        </h2>

        <form onSubmit={handleSave}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '20px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '6px', color: '#374151' }}>
                Priority
              </label>
              <select
                value={editForm.priority}
                onChange={e => {
                  const rule = rules.find(r => r.priority === e.target.value);
                  setEditForm({
                    priority: e.target.value,
                    response_time_minutes: rule?.response_time_minutes || '',
                    resolution_time_minutes: rule?.resolution_time_minutes || '',
                  });
                }}
                style={{ width: '100%', padding: '10px', border: '1px solid #d1d5db', borderRadius: '6px' }}
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '6px', color: '#374151' }}>
                Response Time (minutes)
              </label>
              <input
                type="number"
                min="1"
                value={editForm.response_time_minutes}
                onChange={e => setEditForm({ ...editForm, response_time_minutes: e.target.value })}
                placeholder="e.g. 60"
                style={{ width: '100%', padding: '10px', border: '1px solid #d1d5db', borderRadius: '6px' }}
              />
              {editForm.response_time_minutes && (
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '3px' }}>
                  = {formatTime(parseInt(editForm.response_time_minutes))}
                </div>
              )}
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '6px', color: '#374151' }}>
                Resolution Time (minutes)
              </label>
              <input
                type="number"
                min="1"
                value={editForm.resolution_time_minutes}
                onChange={e => setEditForm({ ...editForm, resolution_time_minutes: e.target.value })}
                placeholder="e.g. 480"
                style={{ width: '100%', padding: '10px', border: '1px solid #d1d5db', borderRadius: '6px' }}
              />
              {editForm.resolution_time_minutes && (
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '3px' }}>
                  = {formatTime(parseInt(editForm.resolution_time_minutes))}
                </div>
              )}
            </div>
          </div>

          <div style={{
            padding: '12px', background: '#fffbeb', borderRadius: '6px',
            border: '1px solid #fde68a', marginBottom: '16px', fontSize: '0.82rem', color: '#92400e',
          }}>
            ⚠️ Changing SLA rules only affects new tickets. Existing tickets retain their original deadlines.
          </div>

          <button
            type="submit" disabled={saving}
            style={{
              padding: '10px 24px', background: saving ? '#93c5fd' : '#2563eb',
              color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 600,
            }}
          >
            {saving ? 'Saving...' : 'Save SLA Rule'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default SlaConfig;
