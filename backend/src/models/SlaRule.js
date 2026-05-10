const mongoose = require('mongoose');

const slaRuleSchema = new mongoose.Schema(
  {
    priority: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      required: true,
      unique: true,
    },
    // Time limits stored in minutes
    response_time_minutes: {
      type: Number,
      required: true,
      min: 1,
    },
    resolution_time_minutes: {
      type: Number,
      required: true,
      min: 1,
    },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SlaRule', slaRuleSchema);
