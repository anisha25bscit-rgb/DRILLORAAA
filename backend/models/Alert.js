const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Alert title is required'],
      trim: true,
      maxlength: 140,
    },
    message: {
      type: String,
      required: [true, 'Alert message is required'],
      trim: true,
      maxlength: 600,
    },
    severity: {
      type: String,
      enum: ['critical', 'warning', 'info'],
      default: 'warning',
    },
    area: {
      type: String,
      required: [true, 'Affected area is required'],
      trim: true,
    },
    active: {
      type: Boolean,
      default: true,
    },
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    issuerName: {
      type: String,
      default: 'Drillora Command',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Alert', alertSchema);
