const Ticket = require('../models/Ticket');

/**
 * SLA Engine — MongoDB version
 * Breach status is PERMANENT once set (core business rule)
 */

const computeAndUpdateBreaches = async (ticketId = null) => {
  try {
    const filter = { status: { $nin: ['CLOSED'] } };
    if (ticketId) filter._id = ticketId;

    const tickets = await Ticket.find(filter);
    const now = new Date();

    for (const ticket of tickets) {
      let changed = false;
      const newBreaches = [];

      // --- Response SLA breach ---
      // Never revert once true (permanent)
      if (!ticket.response_breached) {
        const noResponse = !ticket.first_response_at;
        const deadlinePassed = now > ticket.sla_response_deadline;
        if (noResponse && deadlinePassed) {
          ticket.response_breached = true;
          newBreaches.push({ type: 'RESPONSE', deadline: ticket.sla_response_deadline });
          changed = true;
        }
      }

      // --- Resolution SLA breach ---
      if (!ticket.resolution_breached) {
        const isResolved = ticket.status === 'RESOLVED' || ticket.status === 'CLOSED';
        const deadlinePassed = now > ticket.sla_resolution_deadline;

        // Not resolved and deadline passed
        if (!isResolved && deadlinePassed) {
          ticket.resolution_breached = true;
          newBreaches.push({ type: 'RESOLUTION', deadline: ticket.sla_resolution_deadline });
          changed = true;
        }

        // Resolved AFTER the deadline (late resolution = still breached)
        if (isResolved && ticket.resolved_at && ticket.resolved_at > ticket.sla_resolution_deadline) {
          ticket.resolution_breached = true;
          newBreaches.push({ type: 'RESOLUTION', deadline: ticket.sla_resolution_deadline });
          changed = true;
        }
      }

      if (changed) {
        if (!ticket.breach_detected_at) {
          ticket.breach_detected_at = now;
        }

        // Add to breach log (only if not already logged for this type)
        for (const breach of newBreaches) {
          const alreadyLogged = ticket.breach_log.some((b) => b.breach_type === breach.type);
          if (!alreadyLogged) {
            ticket.breach_log.push({
              breach_type: breach.type,
              deadline: breach.deadline,
              detected_at: now,
              ticket_status_at_breach: ticket.status,
            });
            console.log(`[SLA Engine] Breach: Ticket ${ticket._id} — ${breach.type}`);
          }
        }

        await ticket.save();
      }
    }
  } catch (err) {
    console.error('[SLA Engine] Error:', err);
  }
};

module.exports = { computeAndUpdateBreaches };
