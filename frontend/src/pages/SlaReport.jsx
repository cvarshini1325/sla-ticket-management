import React, { useState, useEffect } from 'react';
import api from '../api/axios';

const SlaReport = () => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/sla/report')
      .then(res => setReport(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ textAlign: 'center', padding: '60px', color: '#64748b' }}>Loading report...</div>;
  if (!report) return null;

  const { overall, byPriority, recentBreaches } = report;

  const priorityColors = {
    CRITICAL: '#dc2626', HIGH: '#ea580c', MEDIUM: '#ca8a04', LOW: '#16a34a',
  };

  const StatCard = ({ label, value, color, sub }) => (
    <div style={{
      background: '#fff', borderRadius: '10px', padding: '20px',
      border: '1px solid #e2e8f0', borderTop: `3px solid ${color}`,
    }}>
      <div style={{ fontSize: '2rem', fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '4px' }}>{label}</div>
      {sub && <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '2px' }}>{sub}</div>}
    </div>
  );

  const complianceRate = overall.total_tickets > 0
    ? Math.round((overall.compliant_count / overall.total_tickets) * 100)
    : 100;

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1e293b' }}>SLA Compliance Report</h1>
        <p style={{ color: '#64748b', marginTop: '4px' }}>Overview of SLA performance and breach statistics</p>
      </div>

      {/* Overall stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '24px' }}>
        <StatCard label="Total Tickets" value={overall.total_tickets} color="#2563eb" />
        <StatCard
          label="Compliance Rate"
          value={`${complianceRate}%`}
          color={complianceRate >= 80 ? '#16a34a' : complianceRate >= 60 ? '#ca8a04' : '#dc2626'}
          sub={`${overall.compliant_count} compliant tickets`}
        />
        <StatCard
          label="Response Breaches"
          value={overall.response_breached_count}
          color="#f59e0b"
          sub="Response SLA exceeded"
        />
        <StatCard
          label="Resolution Breaches"
          value={overall.resolution_breached_count}
          color="#dc2626"
          sub="Resolution SLA exceeded"
        />
      </div>

      {/* Status breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '24px' }}>
        <StatCard label="Open Tickets" value={overall.open_count} color="#2563eb" />
        <StatCard label="In Progress" value={overall.in_progress_count} color="#ca8a04" />
        <StatCard label="Resolved" value={overall.resolved_count} color="#16a34a" />
      </div>

      {/* Compliance bar */}
      <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', border: '1px solid #e2e8f0', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#374151', marginBottom: '16px' }}>Overall Compliance</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ flex: 1, height: '20px', background: '#f1f5f9', borderRadius: '10px', overflow: 'hidden' }}>
            <div style={{
              height: '100%', borderRadius: '10px',
              width: `${complianceRate}%`,
              background: complianceRate >= 80 ? '#16a34a' : complianceRate >= 60 ? '#f59e0b' : '#dc2626',
              transition: 'width 0.5s ease',
            }} />
          </div>
          <span style={{ fontWeight: 700, fontSize: '1.1rem', color: '#1e293b', minWidth: '50px' }}>
            {complianceRate}%
          </span>
        </div>
      </div>

      {/* By priority */}
      <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', border: '1px solid #e2e8f0', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#374151', marginBottom: '16px' }}>Breakdown by Priority</h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8fafc' }}>
                {['Priority', 'Total', 'Compliant', 'Response Breached', 'Resolution Breached', 'Compliance Rate'].map(h => (
                  <th key={h} style={{
                    padding: '10px 14px', textAlign: 'left', fontSize: '0.8rem',
                    fontWeight: 600, color: '#64748b', borderBottom: '1px solid #e2e8f0',
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {byPriority.map(row => (
                <tr key={row.priority} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 14px' }}>
                    <span style={{
                      padding: '3px 10px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 600,
                      background: priorityColors[row.priority] + '20',
                      color: priorityColors[row.priority],
                    }}>
                      {row.priority}
                    </span>
                  </td>
                  <td style={{ padding: '12px 14px', fontWeight: 600 }}>{row.total}</td>
                  <td style={{ padding: '12px 14px', color: '#16a34a', fontWeight: 500 }}>{row.compliant}</td>
                  <td style={{ padding: '12px 14px', color: row.response_breached > 0 ? '#f59e0b' : '#64748b' }}>
                    {row.response_breached}
                  </td>
                  <td style={{ padding: '12px 14px', color: row.resolution_breached > 0 ? '#dc2626' : '#64748b' }}>
                    {row.resolution_breached}
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ flex: 1, height: '8px', background: '#f1f5f9', borderRadius: '4px', overflow: 'hidden', minWidth: '80px' }}>
                        <div style={{
                          height: '100%', borderRadius: '4px',
                          width: `${row.compliance_rate || 0}%`,
                          background: row.compliance_rate >= 80 ? '#16a34a' : row.compliance_rate >= 60 ? '#f59e0b' : '#dc2626',
                        }} />
                      </div>
                      <span style={{ fontSize: '0.85rem', fontWeight: 600, minWidth: '40px' }}>
                        {row.compliance_rate || 0}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent breaches */}
      <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', border: '1px solid #e2e8f0' }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#374151', marginBottom: '16px' }}>
          Recent SLA Breaches
          <span style={{
            marginLeft: '8px', padding: '2px 8px', borderRadius: '12px',
            fontSize: '0.75rem', background: '#fef2f2', color: '#dc2626',
          }}>
            Permanent — cannot be cleared
          </span>
        </h2>

        {recentBreaches.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}>
            <div style={{ fontSize: '2rem', marginBottom: '8px' }}>✅</div>
            No SLA breaches recorded
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc' }}>
                  {['Ticket', 'Priority', 'Breach Type', 'Deadline', 'Detected At', 'Status at Breach', 'Requester'].map(h => (
                    <th key={h} style={{
                      padding: '10px 14px', textAlign: 'left', fontSize: '0.8rem',
                      fontWeight: 600, color: '#64748b', borderBottom: '1px solid #e2e8f0',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentBreaches.map(b => (
                  <tr key={b.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ fontWeight: 500, fontSize: '0.85rem' }}>#{b.ticket_id}</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {b.ticket_title}
                      </div>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{
                        padding: '2px 8px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 600,
                        background: priorityColors[b.priority] + '20', color: priorityColors[b.priority],
                      }}>
                        {b.priority}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{
                        padding: '2px 8px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 600,
                        background: b.breach_type === 'RESOLUTION' ? '#fef2f2' : '#fffbeb',
                        color: b.breach_type === 'RESOLUTION' ? '#dc2626' : '#92400e',
                      }}>
                        {b.breach_type}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', fontSize: '0.8rem', color: '#64748b' }}>
                      {new Date(b.deadline).toLocaleString()}
                    </td>
                    <td style={{ padding: '10px 14px', fontSize: '0.8rem', color: '#64748b' }}>
                      {new Date(b.detected_at).toLocaleString()}
                    </td>
                    <td style={{ padding: '10px 14px', fontSize: '0.8rem' }}>
                      {b.ticket_status_at_breach?.replace('_', ' ')}
                    </td>
                    <td style={{ padding: '10px 14px', fontSize: '0.8rem', color: '#64748b' }}>
                      {b.requester_name}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default SlaReport;
