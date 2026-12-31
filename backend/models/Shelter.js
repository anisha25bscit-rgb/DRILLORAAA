const mongoose = require('mongoose');

const shelterSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Shelter name is required'],
      trim: true,
    },
    type: {
      type: String,
      enum: ['emergency_shelter', 'hospital', 'supply_hub', 'command_center'],
      default: 'emergency_shelter',
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },
    capacity: {
      type: Number,
      required: true,
      min: 1,
    },
    occupancy: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ['open', 'near_full', 'full', 'closed'],
      default: 'open',
    },
    contactPhone: {
      type: String,
      trim: true,
      default: '',
    },
    amenities: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

shelterSchema.pre('save', function (next) {
  if (this.status !== 'closed') {
    const ratio = this.capacity > 0 ? this.occupancy / this.capacity : 0;
    if (ratio >= 1) this.status = 'full';
    else if (ratio >= 0.8) this.status = 'near_full';
    else this.status = 'open';
  }
  next();
});

module.exports = mongoose.model('Shelter', shelterSchema);
