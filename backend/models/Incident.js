const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      maxlength: 120,
    },
    type: {
      type: String,
      enum: ['earthquake', 'flood', 'fire', 'cyclone', 'landslide', 'medical', 'other'],
      required: true,
      default: 'other',
    },
    severity: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low'],
      required: true,
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['reported', 'dispatched', 'in_progress', 'resolved'],
      default: 'reported',
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: 1000,
    },
    peopleAffected: {
      type: Number,
      default: 0,
      min: 0,
    },
    assignedTeam: {
      type: String,
      trim: true,
      default: 'Pending Assignment',
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reporterName: {
      type: String,
      default: 'Citizen Report',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Incident', incidentSchema);
