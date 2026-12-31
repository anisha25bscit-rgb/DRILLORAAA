require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Incident = require('./models/Incident');
const Shelter = require('./models/Shelter');
const Alert = require('./models/Alert');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/drillora';

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    let demoUser = await User.findOne({ email: 'demo@drillora.org' });
    if (!demoUser) {
      demoUser = await User.create({
        name: 'Aarav Mehta',
        email: 'demo@drillora.org',
        password: 'password123',
        role: 'coordinator',
        phone: '+91 98765 43210',
        location: 'Chennai, TN',
      });
      console.log('Created demo user: demo@drillora.org / password123');
    }

    const incidentCount = await Incident.countDocuments();
    if (incidentCount === 0) {
      await Incident.insertMany([
        {
          title: 'Flash Flooding near Adyar Riverbank',
          type: 'flood',
          severity: 'critical',
          status: 'in_progress',
          location: 'Adyar South, Sector 4',
          description: 'Rising water levels reported along low-lying residential streets. Boat rescue teams actively evacuating stranded families.',
          peopleAffected: 145,
          assignedTeam: 'NDRF Water Rescue Unit 2',
          reportedBy: demoUser._id,
          reporterName: demoUser.name,
        },
        {
          title: 'Structural Fire at Industrial Warehouse',
          type: 'fire',
          severity: 'high',
          status: 'dispatched',
          location: 'Guindy Industrial Estate, Block B',
          description: 'Heavy smoke seen from storage wing. Fire engines dispatched and perimeter traffic diverted.',
          peopleAffected: 32,
          assignedTeam: 'Fire & Rescue Squad 7',
          reportedBy: demoUser._id,
          reporterName: 'Priya Nair',
        },
        {
          title: 'Coastal Cyclone Wind Damage',
          type: 'cyclone',
          severity: 'high',
          status: 'reported',
          location: 'Marina Coastal Road',
          description: 'Downed power lines and fallen trees blocking emergency access lane. Utility crew requested.',
          peopleAffected: 60,
          assignedTeam: 'Pending Assignment',
          reportedBy: demoUser._id,
          reporterName: 'Karthik Raj',
        },
        {
          title: 'Minor Landslide on Hill Bypass',
          type: 'landslide',
          severity: 'medium',
          status: 'resolved',
          location: 'Highway 48, KM 14',
          description: 'Debris cleared from both lanes and retaining wall inspected by civil engineers.',
          peopleAffected: 12,
          assignedTeam: 'Road Clearance Team A',
          reportedBy: demoUser._id,
          reporterName: 'Meera Iyer',
        },
        {
          title: 'Emergency Medical Triage Setup',
          type: 'medical',
          severity: 'medium',
          status: 'in_progress',
          location: 'Central Sports Arena',
          description: 'Mobile clinic operating for displaced residents requiring first aid, insulin, and trauma checkups.',
          peopleAffected: 88,
          assignedTeam: 'Red Cross Mobile Med 3',
          reportedBy: demoUser._id,
          reporterName: demoUser.name,
        },
      ]);
      console.log('Seeded 5 incidents.');
    }

    const shelterCount = await Shelter.countDocuments();
    if (shelterCount === 0) {
      await Shelter.insertMany([
        {
          name: 'Central High School Shelter',
          type: 'emergency_shelter',
          address: '14 Anna Salai, Central District',
          capacity: 400,
          occupancy: 265,
          contactPhone: '+91 44 2851 1100',
          amenities: ['Food', 'Clean Water', 'Medical Aid', 'Charging Stations'],
        },
        {
          name: 'City General Trauma Center',
          type: 'hospital',
          address: '88 Park Avenue, East Zone',
          capacity: 180,
          occupancy: 152,
          contactPhone: '+91 44 2530 5000',
          amenities: ['ICU', 'Ambulance Bay', 'Blood Bank', 'Pharmacy'],
        },
        {
          name: 'Harbor Relief Supply Hub',
          type: 'supply_hub',
          address: 'Dockyard Road, Gate 5',
          capacity: 600,
          occupancy: 190,
          contactPhone: '+91 44 2536 9020',
          amenities: ['Dry Rations', 'Blankets', 'Purifiers', 'Tarpaulins'],
        },
        {
          name: 'Metro Emergency Command Post',
          type: 'command_center',
          address: 'Civic Plaza, Floor 2',
          capacity: 80,
          occupancy: 34,
          contactPhone: '+91 112 (Emergency)',
          amenities: ['Radio Comms', 'Satellite Link', 'Generator Backup'],
        },
      ]);
      console.log('Seeded 4 shelters.');
    }

    const alertCount = await Alert.countDocuments();
    if (alertCount === 0) {
      await Alert.insertMany([
        {
          title: 'Red Alert: Heavy Rainfall & Flash Flood Warning',
          message: 'Avoid low-lying roads and river crossings for the next 12 hours. Move vehicles to elevated ground and keep emergency kits ready.',
          severity: 'critical',
          area: 'Adyar, Velachery, Tambaram',
          active: true,
          issuedBy: demoUser._id,
          issuerName: demoUser.name,
        },
        {
          title: 'Power Outage Advisory – Coastal Belt',
          message: 'Precautionary power shutdown in progress along feeder lines near downed poles. Hospitals remain on backup generators.',
          severity: 'warning',
          area: 'Marina, Mylapore, Besant Nagar',
          active: true,
          issuedBy: demoUser._id,
          issuerName: 'Drillora Command',
        },
        {
          title: 'Emergency Shelter Capacity Update',
          message: 'Central High School Shelter has 135 open beds with hot meals and drinking water available.',
          severity: 'info',
          area: 'Citywide',
          active: true,
          issuedBy: demoUser._id,
          issuerName: demoUser.name,
        },
      ]);
      console.log('Seeded 3 alerts.');
    }

    console.log('Seeding complete.');
    await mongoose.disconnect();
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exit(1);
  }
}

seed();
