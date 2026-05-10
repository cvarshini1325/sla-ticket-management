const express = require('express');
const router = express.Router();
const {
  getSlaRules,
  getSlaRuleByPriority,
  upsertSlaRule,
  getSlaReport,
} = require('../controllers/slaController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// GET /api/sla/rules — all roles can view SLA rules
router.get('/rules', authorize('REQUESTER', 'AGENT', 'ADMIN'), getSlaRules);

// GET /api/sla/rules/:priority
router.get('/rules/:priority', authorize('REQUESTER', 'AGENT', 'ADMIN'), getSlaRuleByPriority);

// POST /api/sla/rules — ADMIN creates/updates SLA rule
router.post('/rules', authorize('ADMIN'), upsertSlaRule);

// GET /api/sla/report — ADMIN compliance report
router.get('/report', authorize('ADMIN'), getSlaReport);

module.exports = router;
