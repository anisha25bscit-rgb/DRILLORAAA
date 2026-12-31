const mongoose = require('mongoose');

const drillSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Drill title is required'],
      trim: true,
      maxlength: 140,
    },
    type: {
      type: String,
      enum: ['earthquake', 'flood', 'fire', 'cyclone', 'landslide', 'medical'],
      default: 'earthquake',
    },
    date: {
      type: String,
      required: [true, 'Drill date is required'],
    },
    time: {
      type: String,
      default: '10:00',
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    participants: {
      type: Number,
      default: 25,
      min: 1,
    },
    status: {
      type: String,
      enum: ['scheduled', 'in_progress', 'completed', 'cancelled'],
      default: 'scheduled',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    organizerName: {
      type: String,
      default: 'Drillora Coordinator',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Drill', drillSchema);
