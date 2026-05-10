const Ticket = require('../models/Ticket');
const SlaRule = require('../models/SlaRule');
const User = require('../models/User');
const { computeAndUpdateBreaches } = require('../services/slaEngine');

// POST /api/tickets — REQUESTER creates ticket
const createTicket = async (req, res) => {
  try {
    const { title, description, priority } = req.body;

    if (!title || !priority) {
      return res.status(400).json({ message: 'title and priority are required' });
    }

    const validPriorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
    if (!validPriorities.includes(priority.toUpperCase())) {
      return res.status(400).json({ message: 'Invalid priority' });
    }

    // Fetch SLA rule for this priority
    const slaRule = await SlaRule.findOne({ priority: priority.toUpperCase() });
    if (!slaRule) {
      return res.status(400).json({
        message: `No SLA rule defined for priority: ${priority}. Ask admin to configure SLA rules first.`,
      });
    }

    const now = new Date();
    const sla_response_deadline = new Date(now.getTime() + slaRule.response_time_minutes * 60 * 1000);
    const sla_resolution_deadline = new Date(now.getTime() + slaRule.resolution_time_minutes * 60 * 1000);

    const ticket = await Ticket.create({
      title: title.trim(),
      description: description ? description.trim() : '',
      priority: priority.toUpperCase(),
      status: 'OPEN',
      requester: req.user._id,
      sla_response_deadline,
      sla_resolution_deadline,
      activities: [
        {
          user: req.user._id,
          userName: req.user.name,
          userRole: req.user.role,
          action: 'CREATED',
          newStatus: 'OPEN',
          notes: `Ticket created with priority ${priority.toUpperCase()}`,
        },
      ],
    });

    await ticket.populate('requester', 'name email');

    res.status(201).json({ message: 'Ticket created successfully', ticket });
  } catch (err) {
    console.error('Create ticket error:', err);
    res.status(500).json({ message: 'Server error creating ticket' });
  }
};

// GET /api/tickets — list tickets (role-filtered)
const getTickets = async (req, res) => {
  try {
    const { status, priority, breached, page = 1, limit = 20 } = req.query;

    const filter = {};

    // Role-based filtering
    if (req.user.role === 'REQUESTER') {
      filter.requester = req.user._id;
    } else if (req.user.role === 'AGENT') {
      filter.$or = [{ agent: req.user._id }, { agent: null }];
    }
    // ADMIN sees all

    if (status) filter.status = status.toUpperCase();
    if (priority) filter.priority = priority.toUpperCase();
    if (breached === 'true') {
      filter.$or = [{ response_breached: true }, { resolution_breached: true }];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Ticket.countDocuments(filter);

    const tickets = await Ticket.find(filter)
      .populate('requester', 'name email')
      .populate('agent', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean({ virtuals: true });

    // Add computed SLA fields to each ticket
    const now = Date.now();
    const enriched = tickets.map((t) => ({
      ...t,
      created_at: t.createdAt,
      updated_at: t.updatedAt,
      requester_name: t.requester?.name,
      requester_email: t.requester?.email,
      agent_name: t.agent?.name,
      agent_email: t.agent?.email,
      age_minutes: (now - new Date(t.createdAt).getTime()) / 60000,
      response_minutes_remaining: (new Date(t.sla_response_deadline).getTime() - now) / 60000,
      resolution_minutes_remaining: (new Date(t.sla_resolution_deadline).getTime() - now) / 60000,
    }));

    res.json({
      tickets: enriched,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error('Get tickets error:', err);
    res.status(500).json({ message: 'Server error fetching tickets' });
  }
};

// GET /api/tickets/:id
const getTicketById = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('requester', 'name email')
      .populate('agent', 'name email')
      .populate('activities.user', 'name role')
      .lean({ virtuals: true });

    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    // REQUESTER can only see their own tickets
    if (
      req.user.role === 'REQUESTER' &&
      ticket.requester._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: 'Access denied to this ticket' });
    }

    const now = Date.now();
    const enriched = {
      ...ticket,
      created_at: ticket.createdAt,
      updated_at: ticket.updatedAt,
      requester_name: ticket.requester?.name,
      requester_email: ticket.requester?.email,
      agent_name: ticket.agent?.name,
      agent_email: ticket.agent?.email,
      age_minutes: (now - new Date(ticket.createdAt).getTime()) / 60000,
      response_minutes_remaining: (new Date(ticket.sla_response_deadline).getTime() - now) / 60000,
      resolution_minutes_remaining: (new Date(ticket.sla_resolution_deadline).getTime() - now) / 60000,
      response_time_minutes: null,
      resolution_time_minutes: null,
    };

    // Fetch SLA limits for display
    const slaRule = await SlaRule.findOne({ priority: ticket.priority });
    if (slaRule) {
      enriched.response_time_minutes = slaRule.response_time_minutes;
      enriched.resolution_time_minutes = slaRule.resolution_time_minutes;
    }

    res.json({
      ticket: enriched,
      activities: ticket.activities || [],
    });
  } catch (err) {
    console.error('Get ticket error:', err);
    res.status(500).json({ message: 'Server error fetching ticket' });
  }
};

// PATCH /api/tickets/:id — AGENT/ADMIN updates status
const updateTicket = async (req, res) => {
  try {
    const { status, notes } = req.body;

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    // AGENT can only update tickets assigned to them or unassigned
    if (
      req.user.role === 'AGENT' &&
      ticket.agent &&
      ticket.agent.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: 'This ticket is assigned to another agent' });
    }

    const validStatuses = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
    if (status && !validStatuses.includes(status.toUpperCase())) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const oldStatus = ticket.status;
    const newStatus = status ? status.toUpperCase() : ticket.status;
    const now = new Date();

    // Set first_response_at when agent first responds
    if (!ticket.first_response_at && req.user.role === 'AGENT') {
      ticket.first_response_at = now;
    }

    // Set resolved_at when resolved
    if (newStatus === 'RESOLVED' && !ticket.resolved_at) {
      ticket.resolved_at = now;
    }

    // Assign agent if AGENT is updating
    if (req.user.role === 'AGENT' && !ticket.agent) {
      ticket.agent = req.user._id;
    }

    ticket.status = newStatus;

    // Add activity
    ticket.activities.push({
      user: req.user._id,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'STATUS_UPDATED',
      oldStatus,
      newStatus,
      notes: notes || '',
    });

    await ticket.save();

    // Run breach check (breach is permanent once set)
    await computeAndUpdateBreaches(ticket._id.toString());

    const updated = await Ticket.findById(ticket._id)
      .populate('requester', 'name email')
      .populate('agent', 'name email')
      .lean({ virtuals: true });

    const nowMs = Date.now();
    res.json({
      message: 'Ticket updated successfully',
      ticket: {
        ...updated,
        requester_name: updated.requester?.name,
        agent_name: updated.agent?.name,
        response_minutes_remaining: (new Date(updated.sla_response_deadline).getTime() - nowMs) / 60000,
        resolution_minutes_remaining: (new Date(updated.sla_resolution_deadline).getTime() - nowMs) / 60000,
      },
    });
  } catch (err) {
    console.error('Update ticket error:', err);
    res.status(500).json({ message: 'Server error updating ticket' });
  }
};

// GET /api/tickets/:id/sla
const getTicketSla = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id).lean({ virtuals: true });
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    const slaRule = await SlaRule.findOne({ priority: ticket.priority });
    const now = Date.now();

    res.json({
      sla: {
        ...ticket,
        sla_response_limit: slaRule?.response_time_minutes,
        sla_resolution_limit: slaRule?.resolution_time_minutes,
        age_minutes: (now - new Date(ticket.createdAt).getTime()) / 60000,
        response_minutes_remaining: (new Date(ticket.sla_response_deadline).getTime() - now) / 60000,
        resolution_minutes_remaining: (new Date(ticket.sla_resolution_deadline).getTime() - now) / 60000,
        actual_response_minutes: ticket.first_response_at
          ? (new Date(ticket.first_response_at).getTime() - new Date(ticket.createdAt).getTime()) / 60000
          : null,
        actual_resolution_minutes: ticket.resolved_at
          ? (new Date(ticket.resolved_at).getTime() - new Date(ticket.createdAt).getTime()) / 60000
          : null,
      },
      breachLog: ticket.breach_log || [],
    });
  } catch (err) {
    console.error('Get ticket SLA error:', err);
    res.status(500).json({ message: 'Server error fetching SLA data' });
  }
};

// GET /api/tickets/agents
const getAgents = async (req, res) => {
  try {
    const agents = await User.find({ role: 'AGENT' }).select('name email').lean();
    const enriched = await Promise.all(
      agents.map(async (a) => {
        const openTickets = await Ticket.countDocuments({
          agent: a._id,
          status: { $nin: ['RESOLVED', 'CLOSED'] },
        });
        return { ...a, open_tickets: openTickets };
      })
    );
    res.json({ agents: enriched });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// PATCH /api/tickets/:id/assign — ADMIN assigns agent
const assignTicket = async (req, res) => {
  try {
    const { agent_id } = req.body;
    if (!agent_id) {
      return res.status(400).json({ message: 'agent_id is required' });
    }

    const agent = await User.findOne({ _id: agent_id, role: 'AGENT' });
    if (!agent) {
      return res.status(404).json({ message: 'Agent not found' });
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    ticket.agent = agent._id;
    ticket.activities.push({
      user: req.user._id,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'ASSIGNED',
      notes: `Assigned to agent: ${agent.name}`,
    });

    await ticket.save();
    res.json({ message: `Ticket assigned to ${agent.name}` });
  } catch (err) {
    console.error('Assign ticket error:', err);
    res.status(500).json({ message: 'Server error assigning ticket' });
  }
};

module.exports = {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  getTicketSla,
  getAgents,
  assignTicket,
};
