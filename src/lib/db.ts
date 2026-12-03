import crypto from 'node:crypto';
import { Pool, type QueryResultRow } from 'pg';
import { hashPassword } from './auth';
import { addDays, calculateStayPricing, getTodayISO } from './pricing';
import {
  HOTEL_INFO,
  type Booking,
  type BookingSource,
  type BookingStatus,
  type HolidayPeriod,
  type HotelSettings,
  type Member,
  type MemberTier,
  type NightlyRate,
  type Payment,
  type PaymentMethod,
  type PaymentOption,
  type PaymentStatus,
  type Room,
  type RoomStatus,
  type RoomType,
} from './types';

declare global {
  var __hotelPool: Pool | undefined;
  var __hotelDbInitPromise: Promise<void> | undefined;
}

export function getPool(): Pool {
  if (globalThis.__hotelPool) {
    return globalThis.__hotelPool;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not set');
  }

  const pool = new Pool({
    connectionString,
    ssl: connectionString.includes('sslmode=require')
      ? { rejectUnauthorized: false }
      : undefined,
    max: 10,
  });

  globalThis.__hotelPool = pool;
  return pool;
}

export async function ensureDbReady(): Promise<void> {
  if (!globalThis.__hotelDbInitPromise) {
    globalThis.__hotelDbInitPromise = initAndSeed().catch((err) => {
      globalThis.__hotelDbInitPromise = undefined;
      throw err;
    });
  }
  await globalThis.__hotelDbInitPromise;
}

export async function query<T extends QueryResultRow = Record<string, unknown>>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  await ensureDbReady();
  const res = await getPool().query<T>(text, params);
  return res.rows;
}

export async function queryOne<T extends QueryResultRow = Record<string, unknown>>(
  text: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

async function initAndSeed(): Promise<void> {
  const pool = getPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS room_types (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      name_en TEXT NOT NULL,
      description TEXT NOT NULL,
      size_sqm INTEGER NOT NULL,
      bed_type TEXT NOT NULL,
      max_guests INTEGER NOT NULL,
      amenities TEXT NOT NULL,
      images TEXT NOT NULL,
      weekday_price INTEGER NOT NULL,
      weekend_price INTEGER NOT NULL,
      holiday_price INTEGER NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS rooms (
      id SERIAL PRIMARY KEY,
      room_number TEXT UNIQUE NOT NULL,
      floor INTEGER NOT NULL,
      room_type_id TEXT NOT NULL REFERENCES room_types(id),
      status TEXT NOT NULL DEFAULT 'clean',
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS holiday_periods (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id SERIAL PRIMARY KEY,
      booking_code TEXT UNIQUE NOT NULL,
      room_id INTEGER NOT NULL REFERENCES rooms(id),
      room_type_id TEXT NOT NULL REFERENCES room_types(id),
      guest_name TEXT NOT NULL,
      guest_phone TEXT NOT NULL,
      guest_email TEXT NOT NULL DEFAULT '',
      guests_count INTEGER NOT NULL DEFAULT 2,
      special_requests TEXT NOT NULL DEFAULT '',
      check_in TEXT NOT NULL,
      check_out TEXT NOT NULL,
      nights INTEGER NOT NULL,
      total_price INTEGER NOT NULL,
      nightly_breakdown TEXT NOT NULL DEFAULT '[]',
      payment_option TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'unpaid',
      paid_amount INTEGER NOT NULL DEFAULT 0,
      booking_status TEXT NOT NULL DEFAULT 'confirmed',
      source TEXT NOT NULL DEFAULT 'web',
      auto_cancel_time TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id SERIAL PRIMARY KEY,
      booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      amount INTEGER NOT NULL,
      method TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      paid_at TEXT NOT NULL,
      recorded_by TEXT NOT NULL DEFAULT 'system'
    );

    CREATE TABLE IF NOT EXISTS staff_users (
      id SERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'receptionist'
    );

    CREATE TABLE IF NOT EXISTS members (
      id SERIAL PRIMARY KEY,
      member_code TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT UNIQUE NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      tier TEXT NOT NULL DEFAULT 'silver',
      points INTEGER NOT NULL DEFAULT 0,
      total_stays INTEGER NOT NULL DEFAULT 0,
      total_spent INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS hotel_settings (
      id INTEGER PRIMARY KEY DEFAULT 1,
      name TEXT NOT NULL,
      name_en TEXT NOT NULL,
      tagline TEXT NOT NULL,
      logo_url TEXT NOT NULL DEFAULT '',
      hero_image TEXT NOT NULL DEFAULT '/images/hero.jpg',
      address TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      line_id TEXT NOT NULL,
      check_in_time TEXT NOT NULL DEFAULT '14:00',
      check_out_time TEXT NOT NULL DEFAULT '12:00',
      auto_cancel_cutoff TEXT NOT NULL DEFAULT '18:00',
      promptpay_id TEXT NOT NULL,
      promptpay_name TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  // Safe additive migration for SEO columns on existing databases
  await pool.query(`
    ALTER TABLE hotel_settings ADD COLUMN IF NOT EXISTS seo_title TEXT NOT NULL DEFAULT '';
    ALTER TABLE hotel_settings ADD COLUMN IF NOT EXISTS seo_description TEXT NOT NULL DEFAULT '';
    ALTER TABLE hotel_settings ADD COLUMN IF NOT EXISTS seo_keywords TEXT NOT NULL DEFAULT '';
    ALTER TABLE hotel_settings ADD COLUMN IF NOT EXISTS seo_og_image TEXT NOT NULL DEFAULT '';
    ALTER TABLE hotel_settings ADD COLUMN IF NOT EXISTS seo_site_url TEXT NOT NULL DEFAULT '';
    ALTER TABLE hotel_settings ADD COLUMN IF NOT EXISTS seo_allow_indexing BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE hotel_settings ADD COLUMN IF NOT EXISTS seo_google_verification TEXT NOT NULL DEFAULT '';
  `);

  // Safe additive migration for member columns on bookings
  await pool.query(`
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS member_id INTEGER REFERENCES members(id) ON DELETE SET NULL;
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS member_discount INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS points_earned INTEGER NOT NULL DEFAULT 0;
  `);

  // Seed 2 demo members if members table is empty
  const memCount = await pool.query<{ c: string }>('SELECT COUNT(*)::text as c FROM members');
  if (Number(memCount.rows[0]?.c || 0) === 0) {
    const ts = nowTimestamp();
    await pool.query(
      `INSERT INTO members (
        member_code, full_name, phone, email, password_hash, tier, points, total_stays, total_spent, created_at, updated_at
      ) VALUES
        ('MEM-1001', 'คุณณัฐธิดา แสงจันทร์', '0819998877', 'natthida@example.com', $1, 'gold', 180, 3, 12400, $2, $2),
        ('MEM-1002', 'คุณอภิชาติ มณีรัตน์', '0823456789', 'apichat@example.com', $1, 'silver', 65, 1, 5400, $2, $2)
      ON CONFLICT (phone) DO NOTHING`,
      [hashPassword('1234'), ts]
    );
  }

  // Ensure default hotel_settings row exists even on already-seeded DBs
  await pool.query(
    `INSERT INTO hotel_settings (
      id, name, name_en, tagline, logo_url, hero_image, address, phone, email,
      line_id, check_in_time, check_out_time, auto_cancel_cutoff,
      promptpay_id, promptpay_name,
      seo_title, seo_description, seo_keywords, seo_og_image, seo_site_url,
      seo_allow_indexing, seo_google_verification, updated_at
    ) VALUES (
      1, $1, $2, $3, '', '/images/hero.jpg', $4, $5, $6, $7, $8, $9, $10, $11, $12,
      $13, $14, $15, '', '', TRUE, '', $16
    )
    ON CONFLICT (id) DO NOTHING`,
    [
      HOTEL_INFO.name,
      HOTEL_INFO.nameEn,
      HOTEL_INFO.tagline,
      HOTEL_INFO.address,
      HOTEL_INFO.phone,
      HOTEL_INFO.email,
      HOTEL_INFO.lineId,
      HOTEL_INFO.checkInTime,
      HOTEL_INFO.checkOutTime,
      HOTEL_INFO.autoCancelCutoff,
      HOTEL_INFO.promptPayId,
      HOTEL_INFO.promptPayName,
      `${HOTEL_INFO.name} | จองห้องพักออนไลน์ราคาดีที่สุด`,
      `${HOTEL_INFO.tagline} จองห้องพักโดยตรงกับโรงแรม ไม่มีค่าธรรมเนียมแฝง เช็กห้องว่างและยืนยันทันที`,
      'จองโรงแรม, บูทีคโฮเทล, ที่พักเชียงใหม่, ที่พักนิมมาน, โรงแรมราคาดี',
      nowTimestamp(),
    ]
  );

  const countRes = await pool.query<{ c: string }>('SELECT COUNT(*)::text as c FROM room_types');
  if (Number(countRes.rows[0]?.c || 0) > 0) {
    return;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Re-check inside transaction in case another worker seeded concurrently
    const recheck = await client.query<{ c: string }>('SELECT COUNT(*)::text as c FROM room_types');
    if (Number(recheck.rows[0]?.c || 0) > 0) {
      await client.query('COMMIT');
      return;
    }

    // 1. Seed Staff Users
    await client.query(
      'INSERT INTO staff_users (username, password_hash, display_name, role) VALUES ($1, $2, $3, $4) ON CONFLICT (username) DO NOTHING',
      ['admin', hashPassword('admin1234'), 'คุณสมชาย (ผู้จัดการ)', 'admin']
    );
    await client.query(
      'INSERT INTO staff_users (username, password_hash, display_name, role) VALUES ($1, $2, $3, $4) ON CONFLICT (username) DO NOTHING',
      ['staff', hashPassword('1234'), 'คุณนภา (พนักงานต้อนรับ)', 'receptionist']
    );

    // 2. Seed Room Types
    const roomTypesSeed = [
      {
        id: 'standard',
        name: 'ห้องสแตนดาร์ด วิวสวน',
        name_en: 'Standard Garden',
        description:
          'ห้องพักสไตล์ไทยร่วมสมัยอบอุ่น ตกแต่งด้วยไม้สักธรรมชาติ พร้อมหน้าต่างบานใหญ่เปิดรับวิวสวนทรอปิคอลอันเงียบสงบ เหมาะสำหรับคู่รักหรือนักเดินทาง',
        size_sqm: 28,
        bed_type: '1 เตียงควีนไซส์ (5 ฟุต)',
        max_guests: 2,
        amenities: [
          'Wi-Fi ความเร็วสูง',
          'เครื่องปรับอากาศ',
          'สมาร์ททีวี 43 นิ้ว',
          'อาหารเช้าสำหรับ 2 ท่าน',
          'ตู้เย็นและมินิบาร์',
          'เครื่องทำน้ำอุ่น',
          'ไดร์เป่าผม',
          'กาน้ำร้อนและชุดชากาแฟ',
        ],
        images: ['/images/standard.jpg', '/images/hero.jpg'],
        weekday_price: 1200,
        weekend_price: 1500,
        holiday_price: 1900,
        sort_order: 1,
      },
      {
        id: 'deluxe',
        name: 'ห้องดีลักซ์ วิวสระว่ายน้ำ',
        name_en: 'Deluxe Pool View',
        description:
          'ห้องพักกว้างขวางพร้อมระเบียงส่วนตัวมองเห็นสระว่ายน้ำกลางสวน ตกแต่งด้วยผ้าลินินและโทนสีอบอุ่น ให้ความรู้สึกผ่อนคลายตลอดการเข้าพัก',
        size_sqm: 36,
        bed_type: '1 เตียงคิงไซส์ (6 ฟุต) หรือ 2 เตียงเดี่ยว',
        max_guests: 3,
        amenities: [
          'ระเบียงส่วนตัววิวสระ',
          'Wi-Fi ความเร็วสูง',
          'เครื่องปรับอากาศ',
          'สมาร์ททีวี 50 นิ้ว',
          'อาหารเช้าสำหรับ 2-3 ท่าน',
          'เครื่องชงกาแฟแคปซูล',
          'อ่างอาบน้ำและฝักบัวเรนชาวเวอร์',
          'เสื้อคลุมอาบน้ำและรองเท้าสลิปเปอร์',
          'ตู้นิรภัย',
        ],
        images: ['/images/deluxe.jpg', '/images/hero.jpg'],
        weekday_price: 1800,
        weekend_price: 2200,
        holiday_price: 2800,
        sort_order: 2,
      },
      {
        id: 'family',
        name: 'ห้องแฟมิลี่ สวีท',
        name_en: 'Family Suite',
        description:
          'ห้องสวีทขนาดใหญ่สำหรับครอบครัว แบ่งสัดส่วนพื้นที่นอนและมุมนั่งเล่นอย่างลงตัว พร้อมเตียงเสริมและระเบียงกว้างชมวิวสวนและสระว่ายน้ำ',
        size_sqm: 54,
        bed_type: '1 เตียงคิงไซส์ + 1 เตียงเดี่ยวเสริม & โซฟาเบด',
        max_guests: 4,
        amenities: [
          'พื้นที่นั่งเล่นแยกสัดส่วน',
          'ระเบียงกว้างวิวสระและสวน',
          'Wi-Fi ความเร็วสูง',
          'เครื่องปรับอากาศ 2 เครื่อง',
          'สมาร์ททีวี 55 นิ้ว',
          'อาหารเช้าสำหรับ 4 ท่าน',
          'อ่างอาบน้ำขนาดใหญ่',
          'ไมโครเวฟและชุดจานชาม',
          'เครื่องชงกาแฟแคปซูล',
          'ตู้นิรภัย',
        ],
        images: ['/images/family.jpg', '/images/hero.jpg'],
        weekday_price: 3200,
        weekend_price: 3800,
        holiday_price: 4800,
        sort_order: 3,
      },
    ];

    for (const rt of roomTypesSeed) {
      await client.query(
        `INSERT INTO room_types (
          id, name, name_en, description, size_sqm, bed_type, max_guests,
          amenities, images, weekday_price, weekend_price, holiday_price, sort_order
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [
          rt.id,
          rt.name,
          rt.name_en,
          rt.description,
          rt.size_sqm,
          rt.bed_type,
          rt.max_guests,
          JSON.stringify(rt.amenities),
          JSON.stringify(rt.images),
          rt.weekday_price,
          rt.weekend_price,
          rt.holiday_price,
          rt.sort_order,
        ]
      );
    }

    // 3. Seed 15 Rooms
    const roomsSeed: Array<[string, number, string, RoomStatus, string]> = [
      ['101', 1, 'standard', 'clean', 'ใกล้สวนด้านหน้า'],
      ['102', 1, 'standard', 'clean', ''],
      ['103', 1, 'standard', 'dirty', 'รอแม่บ้านทำความสะอาดหลังเช็กเอาต์'],
      ['104', 1, 'standard', 'clean', ''],
      ['105', 1, 'standard', 'clean', ''],
      ['106', 1, 'standard', 'maintenance', 'ซ่อมวาล์วน้ำเครื่องทำน้ำอุ่น'],
      ['201', 2, 'deluxe', 'clean', 'วิวสระมุมสวย'],
      ['202', 2, 'deluxe', 'clean', ''],
      ['203', 2, 'deluxe', 'clean', ''],
      ['204', 2, 'deluxe', 'dirty', 'เปลี่ยนผ้าปูที่นอน'],
      ['205', 2, 'deluxe', 'clean', ''],
      ['206', 2, 'deluxe', 'clean', ''],
      ['301', 3, 'family', 'clean', 'มุมเงียบสงบ'],
      ['302', 3, 'family', 'clean', ''],
      ['303', 3, 'family', 'clean', ''],
    ];
    for (const [num, floor, typeId, status, notes] of roomsSeed) {
      await client.query(
        'INSERT INTO rooms (room_number, floor, room_type_id, status, notes) VALUES ($1, $2, $3, $4, $5)',
        [num, floor, typeId, status, notes]
      );
    }

    // 4. Seed Holiday Periods
    const today = getTodayISO();
    await client.query(
      'INSERT INTO holiday_periods (name, start_date, end_date) VALUES ($1, $2, $3)',
      ['วันพ่อแห่งชาติและวันหยุดยาว', addDays(today, 4), addDays(today, 6)]
    );
    await client.query(
      'INSERT INTO holiday_periods (name, start_date, end_date) VALUES ($1, $2, $3)',
      ['เทศกาลคริสต์มาสและปีใหม่', '2026-12-24', '2027-01-03']
    );

    // 5. Seed Sample Bookings & Payments
    const holRes = await client.query<HolidayPeriod>('SELECT * FROM holiday_periods');
    const holidays = holRes.rows;
    const rtMap = new Map(roomTypesSeed.map((r) => [r.id, r]));
    const roomRes = await client.query<{ id: number; room_number: string; room_type_id: string }>(
      'SELECT id, room_number, room_type_id FROM rooms'
    );
    const roomByNum = new Map(roomRes.rows.map((r) => [r.room_number, r]));

    const sampleBookings: Array<{
      code: string;
      roomNum: string;
      guest: string;
      phone: string;
      email: string;
      guests: number;
      req: string;
      inOffset: number;
      outOffset: number;
      payOpt: PaymentOption;
      payStatus: PaymentStatus;
      status: BookingStatus;
      source: BookingSource;
      payments: Array<{ method: PaymentMethod; ratio: number; dayOffset: number; note: string }>;
    }> = [
      {
        code: 'BK-20261129-1001',
        roomNum: '101',
        guest: 'คุณกิตติพงษ์ วัฒนากูล',
        phone: '081-234-5678',
        email: 'kittipong@example.com',
        guests: 2,
        req: 'ขอหมอนเพิ่ม 1 ใบ',
        inOffset: -3,
        outOffset: -1,
        payOpt: 'online_promptpay',
        payStatus: 'paid',
        status: 'checked_out',
        source: 'web',
        payments: [{ method: 'promptpay', ratio: 1, dayOffset: -3, note: 'ชำระออนไลน์ PromptPay' }],
      },
      {
        code: 'BK-20261130-1002',
        roomNum: '201',
        guest: 'คุณพิมพ์ชนก ศรีสุวรรณ',
        phone: '089-876-5432',
        email: 'pimchanok@example.com',
        guests: 2,
        req: '',
        inOffset: -2,
        outOffset: 0,
        payOpt: 'pay_at_hotel_standard',
        payStatus: 'paid',
        status: 'checked_in',
        source: 'web',
        payments: [{ method: 'cash', ratio: 1, dayOffset: -2, note: 'ชำระเงินสดตอนเช็กอิน' }],
      },
      {
        code: 'BK-20261130-1003',
        roomNum: '103',
        guest: 'คุณธนากร เจริญสุข',
        phone: '086-111-2233',
        email: '',
        guests: 1,
        req: 'เช็กเอาต์เช้า 09:00',
        inOffset: -2,
        outOffset: 0,
        payOpt: 'pay_at_hotel_standard',
        payStatus: 'paid',
        status: 'checked_out',
        source: 'walk_in',
        payments: [{ method: 'cash', ratio: 1, dayOffset: -2, note: 'Walk-in จ่ายเงินสด' }],
      },
      {
        code: 'BK-20261130-1004',
        roomNum: '202',
        guest: 'คุณอภิชาติ มณีรัตน์',
        phone: '082-345-6789',
        email: 'apichat@example.com',
        guests: 2,
        req: 'ขอเตียงคิงไซส์',
        inOffset: -1,
        outOffset: 2,
        payOpt: 'online_card',
        payStatus: 'paid',
        status: 'checked_in',
        source: 'web',
        payments: [{ method: 'online', ratio: 1, dayOffset: -1, note: 'ชำระผ่านบัตรเครดิตออนไลน์' }],
      },
      {
        code: 'BK-20261130-1005',
        roomNum: '301',
        guest: 'ครอบครัวคุณสุรชัย วงศ์สุวรรณ',
        phone: '084-555-9900',
        email: 'surachai@example.com',
        guests: 4,
        req: 'มีเด็กเล็ก 1 คน ขอเตียงเสริมเตรียมไว้ให้',
        inOffset: -1,
        outOffset: 1,
        payOpt: 'online_promptpay',
        payStatus: 'paid',
        status: 'checked_in',
        source: 'phone',
        payments: [{ method: 'promptpay', ratio: 1, dayOffset: -1, note: 'โอน PromptPay ยืนยันจอง' }],
      },
      {
        code: 'BK-20261201-2001',
        roomNum: '102',
        guest: 'คุณณัฐธิดา แสงจันทร์',
        phone: '081-999-8877',
        email: 'natthida@example.com',
        guests: 2,
        req: 'เช็กอินประมาณ 15:30 น.',
        inOffset: 0,
        outOffset: 2,
        payOpt: 'pay_at_hotel_standard',
        payStatus: 'unpaid',
        status: 'confirmed',
        source: 'web',
        payments: [],
      },
      {
        code: 'BK-20261201-2002',
        roomNum: '203',
        guest: 'คุณวรพล รัตนไพศาล',
        phone: '091-222-3344',
        email: 'worapol@example.com',
        guests: 2,
        req: 'ขอห้องชั้นบนเงียบๆ',
        inOffset: 0,
        outOffset: 3,
        payOpt: 'online_promptpay',
        payStatus: 'paid',
        status: 'confirmed',
        source: 'web',
        payments: [{ method: 'promptpay', ratio: 1, dayOffset: 0, note: 'ชำระผ่าน PromptPay ออนไลน์' }],
      },
      {
        code: 'BK-20261201-2003',
        roomNum: '302',
        guest: 'คุณชลธิชา ปัญญาดี',
        phone: '085-444-7788',
        email: 'chonticha@example.com',
        guests: 3,
        req: 'ขอที่จอดรถใกล้ตึก',
        inOffset: 0,
        outOffset: 2,
        payOpt: 'pay_at_hotel_deposit',
        payStatus: 'partial',
        status: 'confirmed',
        source: 'web',
        payments: [{ method: 'promptpay', ratio: 0.5, dayOffset: 0, note: 'มัดจำ 50% ผ่าน PromptPay' }],
      },
      {
        code: 'BK-20261202-3001',
        roomNum: '104',
        guest: 'คุณปิยะพงษ์ ดวงแก้ว',
        phone: '083-777-1122',
        email: 'piyapong@example.com',
        guests: 2,
        req: '',
        inOffset: 1,
        outOffset: 4,
        payOpt: 'online_card',
        payStatus: 'paid',
        status: 'confirmed',
        source: 'web',
        payments: [{ method: 'online', ratio: 1, dayOffset: 0, note: 'ชำระบัตรเครดิตออนไลน์' }],
      },
      {
        code: 'BK-20261203-3002',
        roomNum: '205',
        guest: 'คุณสิริพร ทองคำ',
        phone: '088-666-5544',
        email: 'siriporn@example.com',
        guests: 2,
        req: 'วันเกิดแฟน ขอจัดผ้าขนหนูรูปหงส์',
        inOffset: 2,
        outOffset: 5,
        payOpt: 'online_promptpay',
        payStatus: 'paid',
        status: 'confirmed',
        source: 'web',
        payments: [{ method: 'promptpay', ratio: 1, dayOffset: 0, note: 'PromptPay ออนไลน์' }],
      },
      {
        code: 'BK-20261205-3003',
        roomNum: '303',
        guest: 'คุณประเสริฐ เลิศวิไล',
        phone: '087-123-9876',
        email: 'prasert@example.com',
        guests: 4,
        req: 'เข้าพักช่วงวันหยุดยาว',
        inOffset: 4,
        outOffset: 7,
        payOpt: 'pay_at_hotel_standard',
        payStatus: 'unpaid',
        status: 'confirmed',
        source: 'phone',
        payments: [],
      },
    ];

    for (const sb of sampleBookings) {
      const room = roomByNum.get(sb.roomNum);
      if (!room) continue;
      const rt = rtMap.get(room.room_type_id)!;
      const checkIn = addDays(today, sb.inOffset);
      const checkOut = addDays(today, sb.outOffset);
      const pricing = calculateStayPricing(checkIn, checkOut, rt, holidays);
      const paidAmount = sb.payments.reduce(
        (sum, p) => sum + Math.round(pricing.totalPrice * p.ratio),
        0
      );
      const autoCancel = sb.payOpt === 'pay_at_hotel_standard' ? '18:00' : null;
      const createdAt = `${addDays(today, Math.min(sb.inOffset, 0))} 10:00:00`;

      const res = await client.query<{ id: number }>(
        `INSERT INTO bookings (
          booking_code, room_id, room_type_id, guest_name, guest_phone, guest_email,
          guests_count, special_requests, check_in, check_out, nights, total_price,
          nightly_breakdown, payment_option, payment_status, paid_amount,
          booking_status, source, auto_cancel_time, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
        RETURNING id`,
        [
          sb.code,
          room.id,
          room.room_type_id,
          sb.guest,
          sb.phone,
          sb.email,
          sb.guests,
          sb.req,
          checkIn,
          checkOut,
          pricing.nights,
          pricing.totalPrice,
          JSON.stringify(pricing.breakdown),
          sb.payOpt,
          sb.payStatus,
          paidAmount,
          sb.status,
          sb.source,
          autoCancel,
          createdAt,
          createdAt,
        ]
      );

      const bookingId = res.rows[0].id;
      for (const p of sb.payments) {
        const amt = Math.round(pricing.totalPrice * p.ratio);
        await client.query(
          `INSERT INTO payments (booking_id, amount, method, note, paid_at, recorded_by)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            bookingId,
            amt,
            p.method,
            p.note,
            `${addDays(today, p.dayOffset)} 11:30:00`,
            sb.source === 'web' ? 'ระบบออนไลน์' : 'คุณนภา (พนักงานต้อนรับ)',
          ]
        );
      }
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function getHotelSettings(): Promise<HotelSettings> {
  const defaultSeoTitle = `${HOTEL_INFO.name} | จองห้องพักออนไลน์ราคาดีที่สุด`;
  const defaultSeoDesc = `${HOTEL_INFO.tagline} จองห้องพักโดยตรงกับโรงแรม เช็กห้องว่างและยืนยันทันที`;
  const defaultSeoKeywords = 'จองโรงแรม, บูทีคโฮเทล, ที่พักเชียงใหม่, ที่พักนิมมาน';

  const row = await queryOne('SELECT * FROM hotel_settings WHERE id = 1');
  if (!row) {
    return {
      name: HOTEL_INFO.name,
      name_en: HOTEL_INFO.nameEn,
      tagline: HOTEL_INFO.tagline,
      logo_url: '',
      hero_image: '/images/hero.jpg',
      address: HOTEL_INFO.address,
      phone: HOTEL_INFO.phone,
      email: HOTEL_INFO.email,
      line_id: HOTEL_INFO.lineId,
      check_in_time: HOTEL_INFO.checkInTime,
      check_out_time: HOTEL_INFO.checkOutTime,
      auto_cancel_cutoff: HOTEL_INFO.autoCancelCutoff,
      promptpay_id: HOTEL_INFO.promptPayId,
      promptpay_name: HOTEL_INFO.promptPayName,
      seo_title: defaultSeoTitle,
      seo_description: defaultSeoDesc,
      seo_keywords: defaultSeoKeywords,
      seo_og_image: '',
      seo_site_url: '',
      seo_allow_indexing: true,
      seo_google_verification: '',
    };
  }
  const name = String(row.name);
  return {
    name,
    name_en: String(row.name_en),
    tagline: String(row.tagline),
    logo_url: String(row.logo_url || ''),
    hero_image: String(row.hero_image || '/images/hero.jpg'),
    address: String(row.address),
    phone: String(row.phone),
    email: String(row.email),
    line_id: String(row.line_id),
    check_in_time: String(row.check_in_time),
    check_out_time: String(row.check_out_time),
    auto_cancel_cutoff: String(row.auto_cancel_cutoff),
    promptpay_id: String(row.promptpay_id),
    promptpay_name: String(row.promptpay_name),
    seo_title: String(row.seo_title || `${name} | จองห้องพักออนไลน์`),
    seo_description: String(row.seo_description || row.tagline || defaultSeoDesc),
    seo_keywords: String(row.seo_keywords || defaultSeoKeywords),
    seo_og_image: String(row.seo_og_image || ''),
    seo_site_url: String(row.seo_site_url || ''),
    seo_allow_indexing: row.seo_allow_indexing !== false,
    seo_google_verification: String(row.seo_google_verification || ''),
  };
}

export async function getRoomTypes(): Promise<RoomType[]> {
  const rows = await query('SELECT * FROM room_types ORDER BY sort_order ASC');
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    name_en: String(r.name_en),
    description: String(r.description),
    size_sqm: Number(r.size_sqm),
    bed_type: String(r.bed_type),
    max_guests: Number(r.max_guests),
    amenities: JSON.parse(String(r.amenities || '[]')),
    images: JSON.parse(String(r.images || '[]')),
    weekday_price: Number(r.weekday_price),
    weekend_price: Number(r.weekend_price),
    holiday_price: Number(r.holiday_price),
    sort_order: Number(r.sort_order),
  }));
}

export async function getRooms(): Promise<Room[]> {
  const rows = await query(
    `SELECT r.*, rt.name as room_type_name
     FROM rooms r
     JOIN room_types rt ON r.room_type_id = rt.id
     ORDER BY r.room_number ASC`
  );
  return rows.map((r) => ({
    id: Number(r.id),
    room_number: String(r.room_number),
    floor: Number(r.floor),
    room_type_id: String(r.room_type_id),
    room_type_name: String(r.room_type_name),
    status: String(r.status) as RoomStatus,
    notes: String(r.notes || ''),
  }));
}

export async function getHolidayPeriods(): Promise<HolidayPeriod[]> {
  const rows = await query('SELECT * FROM holiday_periods ORDER BY start_date ASC');
  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    start_date: String(r.start_date),
    end_date: String(r.end_date),
  }));
}

export async function getAvailableRoomsForDates(
  checkIn: string,
  checkOut: string,
  roomTypeId?: string
): Promise<Room[]> {
  let sql = `
    SELECT r.*, rt.name as room_type_name
    FROM rooms r
    JOIN room_types rt ON r.room_type_id = rt.id
    WHERE r.status != 'maintenance'
      AND r.id NOT IN (
        SELECT b.room_id FROM bookings b
        WHERE b.booking_status IN ('confirmed', 'checked_in')
          AND b.check_in < $1
          AND b.check_out > $2
      )
  `;
  const params: Array<string> = [checkOut, checkIn];
  if (roomTypeId) {
    sql += ' AND r.room_type_id = $3';
    params.push(roomTypeId);
  }
  sql += " ORDER BY CASE WHEN r.status = 'clean' THEN 0 ELSE 1 END, r.room_number ASC";

  const rows = await query(sql, params);
  return rows.map((r) => ({
    id: Number(r.id),
    room_number: String(r.room_number),
    floor: Number(r.floor),
    room_type_id: String(r.room_type_id),
    room_type_name: String(r.room_type_name),
    status: String(r.status) as RoomStatus,
    notes: String(r.notes || ''),
  }));
}

export function mapBookingRow(r: Record<string, unknown>, payments?: Payment[]): Booking {
  return {
    id: Number(r.id),
    booking_code: String(r.booking_code),
    room_id: Number(r.room_id),
    room_number: r.room_number ? String(r.room_number) : undefined,
    room_type_id: String(r.room_type_id),
    room_type_name: r.room_type_name ? String(r.room_type_name) : undefined,
    guest_name: String(r.guest_name),
    guest_phone: String(r.guest_phone),
    guest_email: String(r.guest_email || ''),
    guests_count: Number(r.guests_count),
    special_requests: String(r.special_requests || ''),
    check_in: String(r.check_in),
    check_out: String(r.check_out),
    nights: Number(r.nights),
    total_price: Number(r.total_price),
    nightly_breakdown: JSON.parse(String(r.nightly_breakdown || '[]')) as NightlyRate[],
    payment_option: String(r.payment_option) as PaymentOption,
    payment_status: String(r.payment_status) as PaymentStatus,
    paid_amount: Number(r.paid_amount),
    booking_status: String(r.booking_status) as BookingStatus,
    source: String(r.source) as BookingSource,
    auto_cancel_time: r.auto_cancel_time ? String(r.auto_cancel_time) : null,
    member_id: r.member_id ? Number(r.member_id) : null,
    member_discount: Number(r.member_discount || 0),
    points_earned: Number(r.points_earned || 0),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
    payments,
  };
}

export async function getBookingById(id: number): Promise<Booking | null> {
  const row = await queryOne(
    `SELECT b.*, r.room_number, rt.name as room_type_name
     FROM bookings b
     JOIN rooms r ON b.room_id = r.id
     JOIN room_types rt ON b.room_type_id = rt.id
     WHERE b.id = $1`,
    [id]
  );
  if (!row) return null;
  const payments = await query<Payment>(
    'SELECT * FROM payments WHERE booking_id = $1 ORDER BY paid_at DESC',
    [id]
  );
  return mapBookingRow(row, payments);
}

export async function getBookingByCode(code: string): Promise<Booking | null> {
  const row = await queryOne(
    `SELECT b.*, r.room_number, rt.name as room_type_name
     FROM bookings b
     JOIN rooms r ON b.room_id = r.id
     JOIN room_types rt ON b.room_type_id = rt.id
     WHERE UPPER(b.booking_code) = UPPER($1)`,
    [code.trim()]
  );
  if (!row) return null;
  const payments = await query<Payment>(
    'SELECT * FROM payments WHERE booking_id = $1 ORDER BY paid_at DESC',
    [Number(row.id)]
  );
  return mapBookingRow(row, payments);
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[^0-9]/g, '');
}

export function mapMemberRow(r: Record<string, unknown>): Member {
  return {
    id: Number(r.id),
    member_code: String(r.member_code),
    full_name: String(r.full_name),
    phone: String(r.phone),
    email: String(r.email || ''),
    tier: (String(r.tier || 'silver') as MemberTier),
    points: Number(r.points || 0),
    total_stays: Number(r.total_stays || 0),
    total_spent: Number(r.total_spent || 0),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  };
}

export async function getMemberById(id: number): Promise<Member | null> {
  const row = await queryOne('SELECT * FROM members WHERE id = $1', [id]);
  return row ? mapMemberRow(row) : null;
}

export async function getMembers(): Promise<Member[]> {
  const rows = await query('SELECT * FROM members ORDER BY id DESC');
  return rows.map(mapMemberRow);
}

export function generateMemberCode(): string {
  const rand = crypto.randomInt(1000, 9999);
  return `MEM-${rand}`;
}

export function generateBookingCode(): string {
  const today = getTodayISO().replace(/-/g, '');
  const rand = crypto.randomInt(1000, 9999);
  return `BK-${today}-${rand}`;
}

export function nowTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
