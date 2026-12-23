import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { Equipment } from './models/Equipment';
import { Review } from './models/Review';
import { User } from './models/User';

dotenv.config();

const img = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=80`;

const OWNERS = [
  { ownerEmail: 'owner@rentforge.demo', ownerName: 'Rahim Uddin (Demo Owner)', ownerImage: '' },
  { ownerEmail: 'tanvir@rentforge.demo', ownerName: 'Tanvir Hasan', ownerImage: '' },
  { ownerEmail: 'sharmin@rentforge.demo', ownerName: 'Sharmin Akter', ownerImage: '' },
];

type SeedEquipment = {
  name: string;
  description: string;
  category: string;
  location: string;
  rentalPrice: number;
  rentalType: 'daily' | 'weekly' | 'monthly';
  availableQuantity: number;
  condition: string;
  brand: string;
  model: string;
  image: string;
  terms: string;
  status: 'approved' | 'pending';
  owner: number;
};

const EQUIPMENT: SeedEquipment[] = [
  {
    name: 'Hydraulic Excavator CAT 320',
    description:
      '20-ton hydraulic excavator ideal for earthworks, pond digging, foundation excavation and road construction. Comes with an experienced operator on request and is maintained after every project.',
    category: 'Construction Equipment', location: 'Dhaka', rentalPrice: 25000, rentalType: 'daily',
    availableQuantity: 2, condition: 'Excellent', brand: 'Caterpillar', model: '320 GC',
    image: img('photo-1541888946425-d81bb19240f5'),
    terms: 'Fuel and operator charges are separate. Minimum 1 day booking. Site must be accessible for the carrier truck.',
    status: 'approved', owner: 0,
  },
  {
    name: 'Concrete Mixer Machine 500L',
    description:
      'Heavy-duty 500-litre diesel concrete mixer for building construction, slab casting and road work. Delivered to your site within Dhaka and nearby districts.',
    category: 'Construction Equipment', location: 'Dhaka', rentalPrice: 4500, rentalType: 'daily',
    availableQuantity: 5, condition: 'Good', brand: 'Kirloskar', model: 'CM-500',
    image: img('photo-1504307651254-35680f356dfd'),
    terms: 'Renter provides fuel. Machine must be cleaned after use; cleaning charge applies otherwise.',
    status: 'approved', owner: 0,
  },
  {
    name: 'Steel Scaffolding Set (100 sq ft)',
    description:
      'Complete steel scaffolding set covering 100 sq ft of facade, including frames, cross braces, planks and caster wheels. Perfect for building painting, plastering and renovation work.',
    category: 'Construction Equipment', location: 'Chattogram', rentalPrice: 8000, rentalType: 'weekly',
    availableQuantity: 10, condition: 'Good', brand: 'Local Steel', model: 'Frame Type',
    image: img('photo-1503387762-592deb58ef4e'),
    terms: 'Weekly rate includes delivery within Chattogram city. Lost or damaged parts are charged at replacement cost.',
    status: 'approved', owner: 1,
  },
  {
    name: 'Industrial Welding Machine 400A',
    description:
      '400A inverter arc welding machine for steel fabrication, gate and grill work, and site repairs. Includes welding cables, holder and safety mask.',
    category: 'Construction Equipment', location: 'Khulna', rentalPrice: 1200, rentalType: 'daily',
    availableQuantity: 6, condition: 'Excellent', brand: 'Weldman', model: 'ARC-400',
    image: img('photo-1504917595217-d4dc5ebe6122'),
    terms: 'Requires a stable 220V/380V power supply at site. Electrodes are not included.',
    status: 'approved', owner: 1,
  },
  {
    name: 'Canon EOS R6 Camera Kit',
    description:
      'Canon EOS R6 mirrorless camera with 24-105mm lens, two batteries, 128GB card and camera bag. Ideal for weddings, events and professional video shoots.',
    category: 'Photography Equipment', location: 'Dhaka', rentalPrice: 3500, rentalType: 'daily',
    availableQuantity: 3, condition: 'Excellent', brand: 'Canon', model: 'EOS R6',
    image: img('photo-1516035069371-29a1b244cc32'),
    terms: 'National ID copy required at pickup. Any physical damage is charged at repair cost.',
    status: 'approved', owner: 2,
  },
  {
    name: 'DJI Mavic 3 Pro Drone',
    description:
      'DJI Mavic 3 Pro drone with Hasselblad camera for aerial photography, wedding cinematography, land surveys and construction progress videos. Three batteries included.',
    category: 'Photography Equipment', location: 'Dhaka', rentalPrice: 5000, rentalType: 'daily',
    availableQuantity: 2, condition: 'Excellent', brand: 'DJI', model: 'Mavic 3 Pro',
    image: img('photo-1473968512647-3e447244af8f'),
    terms: 'Renter must follow Bangladesh drone regulations and avoid restricted zones. Pilot available on request.',
    status: 'approved', owner: 2,
  },
  {
    name: 'Canon EF 70-200mm f/2.8 Lens',
    description:
      'Professional telephoto zoom lens with image stabilisation — a favourite for weddings, sports and stage events. Clean optics, includes hood and protective case.',
    category: 'Photography Equipment', location: 'Sylhet', rentalPrice: 1800, rentalType: 'daily',
    availableQuantity: 4, condition: 'Excellent', brand: 'Canon', model: 'EF 70-200mm f/2.8L IS III',
    image: img('photo-1617005082133-548c4dd27f35'),
    terms: 'Lens must be returned with caps and hood. Cleaning kit provided free.',
    status: 'approved', owner: 2,
  },
  {
    name: 'Toyota Hilux Pickup Truck',
    description:
      'Double-cabin Toyota Hilux pickup for goods transport, construction material delivery and field trips. Strong 4x4 performance on rural roads.',
    category: 'Vehicles & Transportation', location: 'Dhaka', rentalPrice: 6000, rentalType: 'daily',
    availableQuantity: 2, condition: 'Good', brand: 'Toyota', model: 'Hilux Double Cabin',
    image: img('photo-1519003722824-194d4455a60c'),
    terms: 'Driver included within Dhaka; fuel extra outside the city. Maximum load 1 ton.',
    status: 'approved', owner: 0,
  },
  {
    name: 'Toyota Hiace Microbus (12-Seater)',
    description:
      'Comfortable 12-seater Toyota Hiace microbus with AC for family trips, office tours and wedding guests. Experienced driver included.',
    category: 'Vehicles & Transportation', location: 'Chattogram', rentalPrice: 5500, rentalType: 'daily',
    availableQuantity: 3, condition: 'Excellent', brand: 'Toyota', model: 'Hiace GL',
    image: img('photo-1464219789935-c2d9d9aba644'),
    terms: 'Price covers 10 hours within the city. Tolls, parking and fuel for outstation trips are extra.',
    status: 'approved', owner: 1,
  },
  {
    name: 'Massey Ferguson Tractor 375',
    description:
      '75HP Massey Ferguson tractor with rotavator for land preparation, ploughing and hauling. Well maintained and ready for the season.',
    category: 'Agriculture Equipment', location: 'Rajshahi', rentalPrice: 7000, rentalType: 'daily',
    availableQuantity: 2, condition: 'Good', brand: 'Massey Ferguson', model: 'MF 375',
    image: img('photo-1625246333195-78d9c38ad449'),
    terms: 'Driver included. Diesel is charged separately based on usage.',
    status: 'approved', owner: 0,
  },
  {
    name: 'Power Tiller 16HP',
    description:
      '16HP diesel power tiller for small and medium plots — perfect for paddy land preparation in the boro and aman seasons.',
    category: 'Agriculture Equipment', location: 'Khulna', rentalPrice: 2500, rentalType: 'daily',
    availableQuantity: 5, condition: 'Good', brand: 'Sifang', model: 'GN-121',
    image: img('photo-1500382017468-9049fed747ef'),
    terms: 'Operator can be arranged on request. Renter provides diesel.',
    status: 'approved', owner: 1,
  },
  {
    name: 'Combine Harvester',
    description:
      'Modern combine harvester that cuts, threshes and cleans paddy in one pass — harvest an acre in under an hour and reduce labour cost during peak season.',
    category: 'Agriculture Equipment', location: 'Rajshahi', rentalPrice: 18000, rentalType: 'daily',
    availableQuantity: 1, condition: 'Excellent', brand: 'Kubota', model: 'DC-70',
    image: img('photo-1560493676-04071c5f467b'),
    terms: 'Operator and fuel included within 20km. Book at least 3 days ahead in harvest season.',
    status: 'approved', owner: 0,
  },
  {
    name: 'Diesel Generator 20kVA',
    description:
      '20kVA silent diesel generator for events, construction sites and backup power during load-shedding. Stable output safe for sensitive electronics.',
    category: 'Electronics', location: 'Dhaka', rentalPrice: 8000, rentalType: 'daily',
    availableQuantity: 3, condition: 'Excellent', brand: 'Cummins', model: 'C20 D5',
    image: img('photo-1473341304170-971dccb5ac1e'),
    terms: 'Includes 20 litres of diesel and a technician for setup. Extra fuel billed at market rate.',
    status: 'approved', owner: 2,
  },
  {
    name: 'Epson Full HD Projector',
    description:
      'Bright 4000-lumen Full HD projector with 100-inch screen and HDMI cable — great for presentations, training sessions and movie nights.',
    category: 'Electronics', location: 'Sylhet', rentalPrice: 1500, rentalType: 'daily',
    availableQuantity: 6, condition: 'Excellent', brand: 'Epson', model: 'EB-FH52',
    image: img('photo-1478720568477-152d9b164e26'),
    terms: 'Pickup and return from our Sylhet point. Late return is charged as an extra day.',
    status: 'approved', owner: 2,
  },
  {
    name: 'Professional Sound System Package',
    description:
      'Complete event sound package: two 15-inch speakers, subwoofer, mixer, two wireless microphones and stands. Suitable for weddings, concerts and corporate events up to 500 guests.',
    category: 'Event Equipment', location: 'Dhaka', rentalPrice: 10000, rentalType: 'daily',
    availableQuantity: 2, condition: 'Excellent', brand: 'JBL', model: 'EON715 Package',
    image: img('photo-1470225620780-dba8ba36b745'),
    terms: 'Includes delivery, setup and a sound operator for up to 6 hours.',
    status: 'approved', owner: 1,
  },
  {
    name: 'Event Chairs & Tent Package (200 Guests)',
    description:
      'Complete outdoor event package for 200 guests: decorated tent, 200 chairs with covers, round tables and basic lighting. Ideal for weddings and community programmes.',
    category: 'Event Equipment', location: 'Chattogram', rentalPrice: 12000, rentalType: 'daily',
    availableQuantity: 4, condition: 'Good', brand: 'RentForge Events', model: '200-Guest Package',
    image: img('photo-1519225421980-715cb0215aed'),
    terms: 'Setup and dismantling included. Venue must allow vehicle access for delivery.',
    status: 'approved', owner: 1,
  },
  // Pending listings (awaiting admin approval — useful for testing the admin flow)
  {
    name: 'Industrial Air Compressor 500L',
    description:
      '500-litre industrial air compressor for pneumatic tools, spray painting and workshop use. Delivers consistent high-pressure air for continuous work.',
    category: 'Construction Equipment', location: 'Dhaka', rentalPrice: 3000, rentalType: 'daily',
    availableQuantity: 3, condition: 'Good', brand: 'Atlas Copco', model: 'GA 500',
    image: img('photo-1581094794329-c8112a89af12'),
    terms: 'Three-phase power required. Delivery within Dhaka included.',
    status: 'pending', owner: 0,
  },
  {
    name: 'LED Event Lighting Package',
    description:
      'Colour-changing LED par lights, moving heads and a DMX controller for weddings, concerts and stage shows. Creates a stunning atmosphere for any event.',
    category: 'Event Equipment', location: 'Dhaka', rentalPrice: 7000, rentalType: 'daily',
    availableQuantity: 2, condition: 'Excellent', brand: 'Chauvet', model: 'LED Package',
    image: img('photo-1516450360452-9312f5e86fc7'),
    terms: 'Includes setup and a lighting operator for the event duration.',
    status: 'pending', owner: 2,
  },
];

const REVIEWS = [
  {
    customerName: 'Ariful Islam',
    customerImage: 'https://randomuser.me/api/portraits/men/32.jpg',
    rating: 5,
    comment:
      'Booked the excavator for our pond digging project in Savar. The machine arrived on time and the operator was very skilled. RentForge made the whole process hassle-free.',
  },
  {
    customerName: 'Nusrat Jahan',
    customerImage: 'https://randomuser.me/api/portraits/women/44.jpg',
    rating: 5,
    comment:
      'Rented the Canon camera kit and drone for my sister\'s wedding. Equipment was in perfect condition and the price was much lower than local shops.',
  },
  {
    customerName: 'Md. Kamrul Hasan',
    customerImage: 'https://randomuser.me/api/portraits/men/54.jpg',
    rating: 4,
    comment:
      'The combine harvester saved us during the boro season when labour was impossible to find. Booking and payment took only a few minutes.',
  },
  {
    customerName: 'Farhana Rahman',
    customerImage: 'https://randomuser.me/api/portraits/women/68.jpg',
    rating: 5,
    comment:
      'We rented the sound system and chairs package for our office annual programme. Setup was done before time and everything worked flawlessly.',
  },
  {
    customerName: 'Tanvir Ahmed',
    customerImage: 'https://randomuser.me/api/portraits/men/75.jpg',
    rating: 5,
    comment:
      'As a small contractor, RentForge is a lifesaver. I rent mixers and scaffolding whenever a project needs them instead of buying expensive machinery.',
  },
  {
    customerName: 'Sharmin Sultana',
    customerImage: 'https://randomuser.me/api/portraits/women/17.jpg',
    rating: 4,
    comment:
      'Booked the Hiace microbus for a family trip to Cox\'s Bazar. Clean vehicle, polite driver and transparent pricing. Will definitely rent again.',
  },
];

export const seedDatabase = async () => {
  console.log('Seeding RentForge data...');

  for (const item of EQUIPMENT) {
    const { owner, ...fields } = item;
    await Equipment.updateOne(
      { name: item.name },
      { $set: { ...fields, ...OWNERS[owner] } },
      { upsert: true }
    );
    console.log(`  equipment: ${item.name} (${item.status})`);
  }

  for (const review of REVIEWS) {
    await Review.updateOne(
      { customerName: review.customerName, comment: review.comment },
      { $set: review },
      { upsert: true }
    );
    console.log(`  review: ${review.customerName}`);
  }

  let adminPromoted = false;
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (adminEmail) {
    const admin: any = await User.findOneAndUpdate(
      { email: adminEmail },
      { $set: { role: 'admin' } },
      { new: true }
    ).lean();
    if (admin) {
      adminPromoted = true;
      console.log(`Promoted ${adminEmail} to admin.`);
    } else {
      console.log(
        `ADMIN_EMAIL=${adminEmail} has not registered yet — register that account first, then re-run the seed to promote it.`
      );
    }
  } else {
    console.log('ADMIN_EMAIL not set — skipping admin promotion.');
  }

  const [approved, pending, reviews] = await Promise.all([
    Equipment.countDocuments({ status: 'approved' }),
    Equipment.countDocuments({ status: 'pending' }),
    Review.countDocuments(),
  ]);
  console.log(`Seed complete: ${approved} approved equipment, ${pending} pending, ${reviews} reviews.`);
  return { approved, pending, reviews, adminPromoted };
};

const seed = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI is not set. Copy .env.example to .env and fill it in first.');
    process.exit(1);
  }
  await mongoose.connect(uri);
  console.log('Connected to MongoDB.');
  await seedDatabase();
  await mongoose.disconnect();
};

// Only run as a CLI script (npm run seed), not when imported by the API.
if (process.argv[1] && /seed\.(ts|js)$/.test(process.argv[1])) {
  seed().catch(async (error) => {
    console.error('Seed failed:', error);
    await mongoose.disconnect().catch(() => undefined);
    process.exit(1);
  });
}
