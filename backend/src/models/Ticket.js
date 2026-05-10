const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userName: String,
    userRole: String,
    action: { type: String, required: true },
    oldStatus: String,
    newStatus: String,
    notes: String,
  },
  { timestamps: true }
);

const breachLogSchema = new mongoose.Schema({
  breach_type: {
    type: String,
    enum: ['RESPONSE', 'RESOLUTION'],
    required: true,
  },
  deadline: { type: Date, required: true },
  detected_at: { type: Date, default: Date.now },
  ticket_status_at_breach: String,
});

const ticketSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: 500,
    },
    description: {
      type: String,
      trim: true,
    },
    priority: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      required: true,
    },
    status: {
      type: String,
      enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
      default: 'OPEN',
    },
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    agent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    // SLA deadlines — set at creation time using server clock
    sla_response_deadline: { type: Date, required: true },
    sla_resolution_deadline: { type: Date, required: true },
    // Timestamps for actual response and resolution
    first_response_at: { type: Date, default: null },
    resolved_at: { type: Date, default: null },
    // Breach flags — PERMANENT once set to true
    response_breached: { type: Boolean, default: false },
    resolution_breached: { type: Boolean, default: false },
    breach_detected_at: { type: Date, default: null },
    // Embedded breach log
    breach_log: [breachLogSchema],
    // Embedded activity log
    activities: [activitySchema],
  },
  { timestamps: true }
);

// Virtual: age in minutes
ticketSchema.virtual('age_minutes').get(function () {
  return (Date.now() - this.createdAt.getTime()) / 60000;
});

// Virtual: response minutes remaining
ticketSchema.virtual('response_minutes_remaining').get(function () {
  return (this.sla_response_deadline.getTime() - Date.now()) / 60000;
});

// Virtual: resolution minutes remaining
ticketSchema.virtual('resolution_minutes_remaining').get(function () {
  return (this.sla_resolution_deadline.getTime() - Date.now()) / 60000;
});

ticketSchema.set('toJSON', { virtuals: true });
ticketSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Ticket', ticketSchema);
