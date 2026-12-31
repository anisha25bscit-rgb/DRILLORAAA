const mongoose = require('mongoose');

const safetyTipSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: ['flood', 'earthquake', 'cyclone', 'fire', 'landslide'],
      default: 'flood',
    },
    phase: {
      type: String,
      enum: ['before', 'during', 'after'],
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Tip title is required'],
      trim: true,
      maxlength: 120,
    },
    instruction: {
      type: String,
      required: [true, 'Safety instruction is required'],
      trim: true,
      maxlength: 400,
    },
    priority: {
      type: String,
      enum: ['essential', 'recommended'],
      default: 'essential',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SafetyTip', safetyTipSchema);
