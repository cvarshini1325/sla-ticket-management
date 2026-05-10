import React from 'react';

const formatMinutes = (minutes) => {
  if (minutes === null || minutes === undefined) return '—';
  const abs = Math.abs(Math.round(minutes));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const sign = minutes < 0 ? '-' : '';
  if (h > 0) return `${sign}${h}h ${m}m`;
  return `${sign}${m}m`;
};

const SlaTimer = ({ ticket }) => {
  const responseRemaining = parseFloat(ticket.response_minutes_remaining);
  const resolutionRemaining = parseFloat(ticket.resolution_minutes_remaining);
  const responseBreached = ticket.response_breached;
  const resolutionBreached = ticket.resolution_breached;

  const getColor = (remaining, breached) => {
    if (breached) return '#dc2626';
    if (remaining <= 0) return '#dc2626';
    if (remaining <= 30) return '#f59e0b';
    return '#16a34a';
  };

  const getLabel = (remaining, breached) => {
    if (breached) return 'BREACHED';
    if (remaining <= 0) return 'BREACHED';
    if (remaining <= 30) return 'WARNING';
    return 'OK';
  };

  return (
    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
      {/* Response SLA */}
      <div style={{
        padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 600,
        background: getColor(responseRemaining, responseBreached) + '20',
        color: getColor(responseRemaining, responseBreached),
        border: `1px solid ${getColor(responseRemaining, responseBreached)}40`,
        whiteSpace: 'nowrap',
      }}>
        Response: {responseBreached ? '⚠ BREACHED' : formatMinutes(responseRemaining)}
      </div>

      {/* Resolution SLA */}
      <div style={{
        padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 600,
        background: getColor(resolutionRemaining, resolutionBreached) + '20',
        color: getColor(resolutionRemaining, resolutionBreached),
        border: `1px solid ${getColor(resolutionRemaining, resolutionBreached)}40`,
        whiteSpace: 'nowrap',
      }}>
        Resolution: {resolutionBreached ? '⚠ BREACHED' : formatMinutes(resolutionRemaining)}
      </div>
    </div>
  );
};

export default SlaTimer;
