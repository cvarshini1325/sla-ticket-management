const express = require('express');
const router = express.Router();
const {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  getTicketSla,
  getAgents,
  assignTicket,
} = require('../controllers/ticketController');
const { authenticate, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(authenticate);

// GET /api/tickets/agents — list agents (ADMIN only)
router.get('/agents', authorize('ADMIN'), getAgents);

// GET /api/tickets — list tickets (role-filtered)
router.get('/', authorize('REQUESTER', 'AGENT', 'ADMIN'), getTickets);

// POST /api/tickets — create ticket (REQUESTER only)
router.post('/', authorize('REQUESTER'), createTicket);

// GET /api/tickets/:id — get single ticket
router.get('/:id', authorize('REQUESTER', 'AGENT', 'ADMIN'), getTicketById);

// PATCH /api/tickets/:id — update ticket status (AGENT, ADMIN)
router.patch('/:id', authorize('AGENT', 'ADMIN'), updateTicket);

// GET /api/tickets/:id/sla — get SLA details
router.get('/:id/sla', authorize('REQUESTER', 'AGENT', 'ADMIN'), getTicketSla);

// PATCH /api/tickets/:id/assign — assign ticket to agent (ADMIN only)
router.patch('/:id/assign', authorize('ADMIN'), assignTicket);

module.exports = router;
