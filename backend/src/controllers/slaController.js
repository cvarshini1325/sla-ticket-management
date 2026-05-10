const SlaRule = require('../models/SlaRule');
const Ticket = require('../models/Ticket');

// GET /api/sla/rules
const getSlaRules = async (req, res) => {
  try {
    const rules = await SlaRule.find()
      .populate('created_by', 'name')
      .sort({ priority: 1 });

    // Sort by severity
    const order = { CRITICAL: 1, HIGH: 2, MEDIUM: 3, LOW: 4 };
    rules.sort((a, b) => order[a.priority] - order[b.priority]);

    res.json({ slaRules: rules });
  } catch (err) {
    console.error('Get SLA rules error:', err);
    res.status(500).json({ message: 'Server error fetching SLA rules' });
  }
};

// GET /api/sla/rules/:priority
const getSlaRuleByPriority = async (req, res) => {
  try {
    const rule = await SlaRule.findOne({ priority: req.params.priority.toUpperCase() });
    if (!rule) {
      return res.status(404).json({ message: 'SLA rule not found for this priority' });
    }
    res.json({ slaRule: rule });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/sla/rules — ADMIN creates or updates
const upsertSlaRule = async (req, res) => {
  try {
    const { priority, response_time_minutes, resolution_time_minutes } = req.body;

    if (!priority || !response_time_minutes || !resolution_time_minutes) {
      return res.status(400).json({
        message: 'priority, response_time_minutes, and resolution_time_minutes are required',
      });
    }

    const validPriorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
    if (!validPriorities.includes(priority.toUpperCase())) {
      return res.status(400).json({ message: 'Invalid priority' });
    }

    if (parseInt(response_time_minutes) <= 0 || parseInt(resolution_time_minutes) <= 0) {
      return res.status(400).json({ message: 'Time values must be positive integers' });
    }

    if (parseInt(resolution_time_minutes) <= parseInt(response_time_minutes)) {
      return res.status(400).json({
        message: 'Resolution time must be greater than response time',
      });
    }

    const rule = await SlaRule.findOneAndUpdate(
      { priority: priority.toUpperCase() },
      {
        priority: priority.toUpperCase(),
        response_time_minutes: parseInt(response_time_minutes),
        resolution_time_minutes: parseInt(resolution_time_minutes),
        created_by: req.user._id,
      },
      { upsert: true, new: true, runValidators: true }
    );

    res.status(200).json({ message: 'SLA rule saved successfully', slaRule: rule });
  } catch (err) {
    console.error('Upsert SLA rule error:', err);
    res.status(500).json({ message: 'Server error saving SLA rule' });
  }
};

// GET /api/sla/report — ADMIN compliance report
const getSlaReport = async (req, res) => {
  try {
    const totalTickets = await Ticket.countDocuments();
    const responseBreachedCount = await Ticket.countDocuments({ response_breached: true });
    const resolutionBreachedCount = await Ticket.countDocuments({ resolution_breached: true });
    const compliantCount = await Ticket.countDocuments({
      response_breached: false,
      resolution_breached: false,
    });
    const resolvedCount = await Ticket.countDocuments({ status: { $in: ['RESOLVED', 'CLOSED'] } });
    const openCount = await Ticket.countDocuments({ status: 'OPEN' });
    const inProgressCount = await Ticket.countDocuments({ status: 'IN_PROGRESS' });

    // By priority breakdown
    const priorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
    const byPriority = await Promise.all(
      priorities.map(async (p) => {
        const total = await Ticket.countDocuments({ priority: p });
        const response_breached = await Ticket.countDocuments({ priority: p, response_breached: true });
        const resolution_breached = await Ticket.countDocuments({ priority: p, resolution_breached: true });
        const compliant = await Ticket.countDocuments({
          priority: p,
          response_breached: false,
          resolution_breached: false,
        });
        const compliance_rate = total > 0 ? Math.round((compliant / total) * 100) : 100;
        return { priority: p, total, response_breached, resolution_breached, compliant, compliance_rate };
      })
    );

    // Recent breaches — flatten breach_log from all tickets
    const ticketsWithBreaches = await Ticket.find({
      $or: [{ response_breached: true }, { resolution_breached: true }],
    })
      .populate('requester', 'name')
      .sort({ updatedAt: -1 })
      .limit(20)
      .lean();

    const recentBreaches = [];
    for (const t of ticketsWithBreaches) {
      for (const b of t.breach_log || []) {
        recentBreaches.push({
          id: b._id,
          ticket_id: t._id,
          ticket_title: t.title,
          priority: t.priority,
          breach_type: b.breach_type,
          deadline: b.deadline,
          detected_at: b.detected_at,
          ticket_status_at_breach: b.ticket_status_at_breach,
          requester_name: t.requester?.name,
        });
      }
    }
    recentBreaches.sort((a, b) => new Date(b.detected_at) - new Date(a.detected_at));

    res.json({
      overall: {
        total_tickets: totalTickets,
        response_breached_count: responseBreachedCount,
        resolution_breached_count: resolutionBreachedCount,
        compliant_count: compliantCount,
        resolved_count: resolvedCount,
        open_count: openCount,
        in_progress_count: inProgressCount,
      },
      byPriority,
      recentBreaches: recentBreaches.slice(0, 20),
    });
  } catch (err) {
    console.error('SLA report error:', err);
    res.status(500).json({ message: 'Server error generating SLA report' });
  }
};

module.exports = { getSlaRules, getSlaRuleByPriority, upsertSlaRule, getSlaReport };
