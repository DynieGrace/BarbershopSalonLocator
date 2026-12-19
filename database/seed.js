import bcrypt from "bcrypt";
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

const connection = await mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "mati_groom_glow",
  multipleStatements: true
});

await connection.execute(
  "INSERT IGNORE INTO categories (name, description) VALUES (?, ?), (?, ?)",
  ["Barbershop", "Traditional and modern men's grooming services", "Salon", "Hair, beauty, and grooming services"]
);

const passwordHash = await bcrypt.hash("Test1234!", 10);
const accounts = [
  ["Juanita Dela Cruz", "test.customer@example.com", "09000000001", "customer"],
  ["Carlos Reyes", "test.owner@example.com", "09000000002", "owner"],
  ["System Administrator", "test.admin@example.com", "09000000003", "admin"],
  ["Ana Santos", "ana.santos@example.com", "09000000011", "customer"],
  ["Mark Villanueva", "mark.villanueva@example.com", "09000000012", "customer"],
  ["Liza Cruz", "liza.cruz@example.com", "09000000013", "customer"],
  ["Paolo Mendoza", "paolo.mendoza@example.com", "09000000014", "customer"]
];

for (const [name, email, phone, role] of accounts) {
  await connection.execute(
    `INSERT INTO users (name,email,phone,password_hash,role,account_status) VALUES (?,?,?,?,?,'approved')
     ON DUPLICATE KEY UPDATE name=VALUES(name), phone=VALUES(phone), role=VALUES(role), account_status='approved', password_hash=VALUES(password_hash)`,
    [name, email, phone, passwordHash, role]
  );
}

const [userRows] = await connection.execute("SELECT id, email FROM users");
const userIds = new Map(userRows.map((row) => [row.email, row.id]));
const ownerId = userIds.get("test.owner@example.com");
const customerId = userIds.get("test.customer@example.com");

const [categoryRows] = await connection.execute("SELECT id, name FROM categories");
const categoryIds = new Map(categoryRows.map((row) => [row.name, row.id]));

const shopCatalog = [
  {
    name: "Gentlemen's Cut Barbershop",
    category: "Barbershop",
    description: "A classic neighborhood barbershop in the heart of Mati offering clean fades, traditional haircuts, beard grooming, and relaxing hot towel shaves. Our barbers take the time to get every line right.",
    address: "Rizal Street, Brgy. Central, Mati City",
    barangay: "Central",
    phone: "09081234501",
    opening_hours: "09:00-19:00",
    latitude: 6.9538000,
    longitude: 126.2165000,
    total_chairs: 5,
    available_chairs: 2,
    status: "approved",
    rejection_reason: null,
    home_service_available: 1,
    home_service_area: "Central, Poblacion, Sainz",
    home_service_fee: 50,
    services: [
      ["Classic Haircut", "Consultation, wash, and a clean scissor or clipper cut.", 80, 30],
      ["Skin Fade", "Sharp tapered fade with detailed line-up.", 100, 40],
      ["Beard Trim & Shave", "Beard shaping with warm lather and aftercare oil.", 70, 25],
      ["Hot Towel Shave", "Traditional straight-razor shave with hot towels.", 90, 30]
    ]
  },
  {
    name: "Glow Beauty Salon",
    category: "Salon",
    description: "Your one-stop beauty destination in Mati City for hair color, treatments, facials, and nail care. Our licensed stylists use quality products and personalized consultations for every client.",
    address: "Quezon Street, Brgy. Central, Mati City",
    barangay: "Central",
    phone: "09081234502",
    opening_hours: "08:00-19:00",
    latitude: 6.9552000,
    longitude: 126.2198000,
    total_chairs: 8,
    available_chairs: 5,
    status: "approved",
    rejection_reason: null,
    home_service_available: 1,
    home_service_area: "Central, Poblacion, Sainz",
    home_service_fee: 100,
    services: [
      ["Haircut & Blow Dry", "Style consultation, haircut, and professional blow dry.", 150, 45],
      ["Hair Color", "Full-color service with ammonia-friendly dye options.", 450, 90],
      ["Hair Treatment", "Deep conditioning repair for dry or damaged hair.", 300, 60],
      ["Facial", "Cleansing, exfoliation, and relaxing facial massage.", 250, 45],
      ["Manicure & Pedicure", "Complete nail grooming with polish of your choice.", 180, 50]
    ]
  },
  {
    name: "Mati Fade Studio",
    category: "Barbershop",
    description: "Modern barbering near Dahican Beach specializing in precision fades, beard sculpting, and fresh styles for students and professionals. Walk-ins are welcome and appointments are respected on time.",
    address: "Dahican Boulevard, Brgy. Dahican, Mati City",
    barangay: "Dahican",
    phone: "09081234503",
    opening_hours: "10:00-20:00",
    latitude: 6.9382000,
    longitude: 126.2412000,
    total_chairs: 4,
    available_chairs: 3,
    status: "approved",
    rejection_reason: null,
    home_service_available: 0,
    home_service_area: "",
    home_service_fee: 0,
    services: [
      ["Fade Cut", "Low, mid, or high fade with a crisp finish.", 120, 40],
      ["Buzz Cut", "Even all-over cut with optional line-up.", 70, 20],
      ["Line Up", "Clean edges for the hairline and beard.", 60, 15],
      ["Hair Dye", "Wash, color, and style for a fresh new look.", 180, 50]
    ]
  },
  {
    name: "Pretty You Salon",
    category: "Salon",
    description: "A cozy salon in Sainz focused on hair transformations, keratin treatments, and special-occasion styling. We also offer home visits for bridal parties and group bookings around Mati.",
    address: "Sainz Road, Brgy. Sainz, Mati City",
    barangay: "Sainz",
    phone: "09081234504",
    opening_hours: "09:00-18:00",
    latitude: 6.9601000,
    longitude: 126.2091000,
    total_chairs: 6,
    available_chairs: 2,
    status: "approved",
    rejection_reason: null,
    home_service_available: 1,
    home_service_area: "Sainz, Central, Don Martin Marundan",
    home_service_fee: 80,
    services: [
      ["Rebond", "Smoothing and straightening treatment with aftercare advice.", 800, 150],
      ["Keratin Treatment", "Frizz-control treatment for glossy, manageable hair.", 650, 120],
      ["Hair Spa", "Scalp massage and deep nourishing mask.", 350, 60],
      ["Makeup & Blowout", "Event-ready makeup with a lasting blowout style.", 400, 75]
    ]
  },
  {
    name: "Coastal Cuts Barber Shop",
    category: "Barbershop",
    description: "A friendly roadside barbershop serving Mayo and nearby coastal barangays. Quick haircuts, kids' cuts, and classic shaves at student-friendly prices.",
    address: "Mayo Beach Road, Brgy. Mayo, Mati City",
    barangay: "Mayo",
    phone: "09081234505",
    opening_hours: "08:00-18:00",
    latitude: 6.9305000,
    longitude: 126.2288000,
    total_chairs: 3,
    available_chairs: 1,
    status: "approved",
    rejection_reason: null,
    home_service_available: 0,
    home_service_area: "",
    home_service_fee: 0,
    services: [
      ["Haircut", "Clean everyday haircut for adults.", 80, 25],
      ["Kids Haircut", "Patient, tidy cuts for children ages 10 and below.", 60, 20],
      ["Shave", "Classic shave with warm foam and soothing balm.", 50, 20]
    ]
  },
  {
    name: "Serenity Nail & Hair Lounge",
    category: "Salon",
    description: "A calm beauty lounge in Don Martin Marundan offering nail care, hair styling, and foot spa treatments. Come for the relaxing space and leave feeling refreshed.",
    address: "Don Martin Road, Brgy. Don Martin Marundan, Mati City",
    barangay: "Don Martin Marundan",
    phone: "09081234506",
    opening_hours: "09:00-18:00",
    latitude: 6.9710000,
    longitude: 126.2035000,
    total_chairs: 5,
    available_chairs: 4,
    status: "approved",
    rejection_reason: null,
    home_service_available: 0,
    home_service_area: "",
    home_service_fee: 0,
    services: [
      ["Gel Manicure", "Long-lasting gel polish with cuticle care.", 250, 45],
      ["Foot Spa", "Soak, scrub, massage, and polish.", 200, 40],
      ["Haircut", "Wash, cut, and simple styling.", 120, 30],
      ["Hair Color", "Root touch-up or full color service.", 400, 80]
    ]
  },
  {
    name: "Poblacion Barber Hub",
    category: "Barbershop",
    description: "Located beside the Poblacion market, this busy barber hub is known for consistent cuts and friendly service from morning until evening. Home-service grooming is available within nearby barangays.",
    address: "Poblacion Market Road, Brgy. Poblacion, Mati City",
    barangay: "Poblacion",
    phone: "09081234507",
    opening_hours: "08:00-20:00",
    latitude: 6.9512000,
    longitude: 126.2135000,
    total_chairs: 6,
    available_chairs: 4,
    status: "approved",
    rejection_reason: null,
    home_service_available: 1,
    home_service_area: "Poblacion, Central",
    home_service_fee: 40,
    services: [
      ["Standard Haircut", "Reliable clipper or scissor cut.", 70, 20],
      ["Premium Cut", "Detailed cut with wash and styling.", 120, 35],
      ["Beard Grooming", "Trim, shape, and condition the beard.", 80, 20],
      ["Hair Treatment", "Scalp care and light conditioning.", 150, 30]
    ]
  },
  {
    name: "Badas Glow Salon",
    category: "Salon",
    description: "A welcoming salon along the Badas highway for hair masks, facials, and brow grooming. We also bring select beauty services to your home within nearby barangays.",
    address: "Badas Highway, Brgy. Badas, Mati City",
    barangay: "Badas",
    phone: "09081234508",
    opening_hours: "09:00-18:00",
    latitude: 6.9648000,
    longitude: 126.2292000,
    total_chairs: 4,
    available_chairs: 2,
    status: "approved",
    rejection_reason: null,
    home_service_available: 1,
    home_service_area: "Badas, Central, Dahican",
    home_service_fee: 60,
    services: [
      ["Haircut & Style", "Fresh cut with curls or blowout styling.", 130, 35],
      ["Hair Mask", "Moisturizing mask for soft, healthy hair.", 280, 45],
      ["Eyebrow Threading", "Clean shaping with soothing aloe finish.", 100, 15],
      ["Basic Facial", "Gentle cleanse, exfoliation, and face mask.", 220, 40]
    ]
  },
  {
    name: "Davao Coast Grooming Co.",
    category: "Barbershop",
    description: "A new grooming studio preparing to open along the highway with modern cuts, beard care, and a relaxing lounge. Awaiting administrator approval before appearing in the public directory.",
    address: "National Highway, Brgy. Central, Mati City",
    barangay: "Central",
    phone: "09081234509",
    opening_hours: "09:00-19:00",
    latitude: 6.9570000,
    longitude: 126.2180000,
    total_chairs: 4,
    available_chairs: 4,
    status: "pending",
    rejection_reason: null,
    home_service_available: 0,
    home_service_area: "",
    home_service_fee: 0,
    services: [
      ["Opening Promo Cut", "Introductory haircut package for early customers.", 90, 30]
    ]
  },
  {
    name: "Harbor Glow Salon",
    category: "Salon",
    description: "A proposed salon near the harbor offering hair and nail services. Listing was returned for more complete location details before it can be reviewed again.",
    address: "Harbor Road, Mati City",
    barangay: "",
    phone: "09081234510",
    opening_hours: "09:00-18:00",
    latitude: null,
    longitude: null,
    total_chairs: 3,
    available_chairs: 3,
    status: "rejected",
    rejection_reason: "Please add the complete barangay and a map pin for your shop location before resubmitting.",
    home_service_available: 0,
    home_service_area: "",
    home_service_fee: 0,
    services: [
      ["Haircut", "Wash and cut service.", 120, 30]
    ]
  }
];

const shopIds = new Map();
for (const shop of shopCatalog) {
  const [[existing]] = await connection.execute("SELECT id FROM shops WHERE name = ?", [shop.name]);
  const values = [
    ownerId, categoryIds.get(shop.category), shop.description, shop.address, shop.barangay, shop.phone,
    shop.opening_hours, shop.latitude, shop.longitude, shop.total_chairs, shop.available_chairs,
    shop.home_service_available, shop.home_service_area, shop.home_service_fee, shop.status, shop.rejection_reason
  ];
  let shopId;
  if (existing) {
    shopId = existing.id;
    await connection.execute(
      `UPDATE shops SET owner_id=?,category_id=?,description=?,address=?,barangay=?,phone=?,opening_hours=?,
       latitude=?,longitude=?,total_chairs=?,available_chairs=?,home_service_available=?,home_service_area=?,
       home_service_fee=?,status=?,rejection_reason=? WHERE id=?`,
      [...values, shopId]
    );
  } else {
    const [result] = await connection.execute(
      `INSERT INTO shops (owner_id,category_id,description,address,barangay,phone,opening_hours,latitude,longitude,
       total_chairs,available_chairs,home_service_available,home_service_area,home_service_fee,status,rejection_reason,name)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [...values, shop.name]
    );
    shopId = result.insertId;
  }
  shopIds.set(shop.name, shopId);

  // Shop photos are managed by owners from their dashboard; seeding never creates demo images.
  for (const [name, description, price, duration] of shop.services) {
    const [[service]] = await connection.execute(
      "SELECT id FROM services WHERE shop_id = ? AND name = ? LIMIT 1", [shopId, name]
    );
    if (service) {
      await connection.execute(
        "UPDATE services SET description=?, price=?, duration_minutes=? WHERE id=?",
        [description, price, duration, service.id]
      );
    } else {
      await connection.execute(
        "INSERT INTO services (shop_id,name,description,price,duration_minutes) VALUES (?,?,?,?,?)",
        [shopId, name, description, price, duration]
      );
    }
  }
}

const reviewCatalog = [
  ["Gentlemen's Cut Barbershop", "ana.santos@example.com", 5, "Clean fade and very accommodating barbers. Worth the wait!", 1500],
  ["Gentlemen's Cut Barbershop", "mark.villanueva@example.com", 5, "My go-to barbershop in Mati. The hot towel shave feels premium.", 2900],
  ["Gentlemen's Cut Barbershop", "liza.cruz@example.com", 4, "Great cut and a cozy place. Come early on weekends.", 4300],
  ["Glow Beauty Salon", "test.customer@example.com", 5, "Loved my hair treatment and the staff were so friendly!", 1900],
  ["Glow Beauty Salon", "ana.santos@example.com", 5, "The hair color turned out exactly how I wanted. Highly recommended.", 3300],
  ["Glow Beauty Salon", "paolo.mendoza@example.com", 4, "Relaxing facial session; I already booked another one.", 5200],
  ["Mati Fade Studio", "mark.villanueva@example.com", 5, "Best skin fade near Dahican. Super clean work.", 700],
  ["Mati Fade Studio", "paolo.mendoza@example.com", 4, "Good vibe and music, fair prices.", 6100],
  ["Pretty You Salon", "liza.cruz@example.com", 5, "My rebond lasted beautifully. The team really knows their craft.", 2400],
  ["Pretty You Salon", "test.customer@example.com", 4, "Nice salon and friendly stylists; the hair spa was relaxing.", 7200],
  ["Coastal Cuts Barber Shop", "ana.santos@example.com", 4, "Simple, quick, and affordable haircut near the beach.", 3800],
  ["Coastal Cuts Barber Shop", "mark.villanueva@example.com", 5, "Friendly barber and a crisp cut every time.", 8300],
  ["Serenity Nail & Hair Lounge", "test.customer@example.com", 5, "The gel manicure looks elegant and lasted for weeks!", 450],
  ["Serenity Nail & Hair Lounge", "liza.cruz@example.com", 5, "Peaceful lounge, great foot spa and very neat work.", 5600],
  ["Serenity Nail & Hair Lounge", "paolo.mendoza@example.com", 4, "Good service and a cozy interior.", 9100],
  ["Poblacion Barber Hub", "paolo.mendoza@example.com", 5, "Consistent quality cuts, and they open late too.", 1200],
  ["Poblacion Barber Hub", "mark.villanueva@example.com", 4, "Solid standard haircut at a great price.", 9900],
  ["Poblacion Barber Hub", "ana.santos@example.com", 4, "Quick service and friendly staff.", 11000],
  ["Badas Glow Salon", "liza.cruz@example.com", 5, "The hair mask made my hair so soft. I will come back!", 2600],
  ["Badas Glow Salon", "ana.santos@example.com", 4, "Nice neighborhood salon with attentive stylists.", 10200]
];

for (const [shopName, email, rating, comment, minutesAgo] of reviewCatalog) {
  const shopId = shopIds.get(shopName);
  const customerUserId = userIds.get(email);
  if (!shopId || !customerUserId) continue;
  const createdAt = new Date(Date.now() - minutesAgo * 60 * 1000);
  await connection.execute(
    `INSERT INTO reviews (shop_id,user_id,rating,comment,created_at) VALUES (?,?,?,?,?)
     ON DUPLICATE KEY UPDATE rating=VALUES(rating), comment=VALUES(comment), created_at=VALUES(created_at)`,
    [shopId, customerUserId, rating, comment, createdAt]
  );
}

const bookmarkShops = ["Gentlemen's Cut Barbershop", "Glow Beauty Salon", "Pretty You Salon"];
for (const shopName of bookmarkShops) {
  const shopId = shopIds.get(shopName);
  if (shopId) {
    await connection.execute("INSERT IGNORE INTO bookmarks (user_id, shop_id) VALUES (?, ?)", [customerId, shopId]);
  }
}

const [[requestCount]] = await connection.execute(
  "SELECT COUNT(*) AS total FROM home_service_requests WHERE customer_id = ?", [customerId]
);
if (!Number(requestCount.total)) {
  const formatDate = (daysFromNow) => {
    const date = new Date();
    date.setDate(date.getDate() + daysFromNow);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  };
  const requestSeeds = [
    {
      shopName: "Gentlemen's Cut Barbershop",
      serviceName: "Classic Haircut",
      date: formatDate(2),
      time: "14:00:00",
      address: "123 Rizal Street, Brgy. Central, Mati City",
      barangay: "Central",
      status: "accepted",
      note: "Please ring the doorbell when you arrive.",
      responseNote: "Confirmed for 2:00 PM. See you then!",
      minutesAgo: 260
    },
    {
      shopName: "Badas Glow Salon",
      serviceName: "Hair Mask",
      date: formatDate(4),
      time: "10:00:00",
      address: "45 Quezon Street, Brgy. Central, Mati City",
      barangay: "Central",
      status: "requested",
      note: "Second floor, blue gate beside the sari-sari store.",
      responseNote: null,
      minutesAgo: 42
    }
  ];
  for (const request of requestSeeds) {
    const shopId = shopIds.get(request.shopName);
    const [[service]] = await connection.execute(
      "SELECT id, price FROM services WHERE shop_id = ? AND name = ? LIMIT 1", [shopId, request.serviceName]
    );
    const [[shop]] = await connection.execute("SELECT home_service_fee FROM shops WHERE id = ?", [shopId]);
    if (!service) continue;
    await connection.execute(
      `INSERT INTO home_service_requests
       (shop_id,service_id,customer_id,service_name,service_price,travel_fee,requested_date,requested_time,
        home_address,barangay,customer_phone,customer_note,status,response_note,created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        shopId, service.id, customerId, request.serviceName, service.price, shop.home_service_fee,
        request.date, request.time, request.address, request.barangay, "09000000001", request.note,
        request.status, request.responseNote, new Date(Date.now() - request.minutesAgo * 60 * 1000)
      ]
    );
  }
}

await connection.end();
console.log("Seed completed. Test accounts use the password Test1234! (test.customer@example.com, test.owner@example.com, test.admin@example.com).");
