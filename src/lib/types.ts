export type RoomStatus = 'clean' | 'dirty' | 'maintenance';

export type BookingStatus =
  | 'confirmed'
  | 'checked_in'
  | 'checked_out'
  | 'cancelled'
  | 'no_show';

export type PaymentOption =
  | 'pay_at_hotel_standard' // Option A: จ่ายที่โรงแรม (ต้องเช็กอินก่อน 18:00)
  | 'pay_at_hotel_deposit'  // Option B: จ่ายที่โรงแรม (มัดจำ/ยืนยันสิทธิ์)
  | 'online_card'           // Option C: จ่ายออนไลน์ด้วยบัตร
  | 'online_promptpay';     // Option C: จ่ายออนไลน์ด้วย PromptPay

export type PaymentStatus = 'unpaid' | 'partial' | 'paid';

export type PaymentMethod = 'cash' | 'promptpay' | 'online';

export type BookingSource = 'web' | 'walk_in' | 'phone';

export type RateType = 'weekday' | 'weekend' | 'holiday';

export interface NightlyRate {
  date: string;
  rateType: RateType;
  label: string;
  price: number;
}

export interface RoomType {
  id: string;
  name: string;
  name_en: string;
  description: string;
  size_sqm: number;
  bed_type: string;
  max_guests: number;
  amenities: string[];
  images: string[];
  weekday_price: number;
  weekend_price: number;
  holiday_price: number;
  sort_order: number;
}

export interface Room {
  id: number;
  room_number: string;
  floor: number;
  room_type_id: string;
  room_type_name?: string;
  status: RoomStatus;
  notes: string;
}

export interface HolidayPeriod {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
}

export interface Payment {
  id: number;
  booking_id: number;
  amount: number;
  method: PaymentMethod;
  note: string;
  paid_at: string;
  recorded_by: string;
}

export interface Booking {
  id: number;
  booking_code: string;
  room_id: number;
  room_number?: string;
  room_type_id: string;
  room_type_name?: string;
  guest_name: string;
  guest_phone: string;
  guest_email: string;
  guests_count: number;
  special_requests: string;
  check_in: string;
  check_out: string;
  nights: number;
  total_price: number;
  nightly_breakdown: NightlyRate[];
  payment_option: PaymentOption;
  payment_status: PaymentStatus;
  paid_amount: number;
  booking_status: BookingStatus;
  source: BookingSource;
  auto_cancel_time: string | null;
  member_id?: number | null;
  member_discount?: number;
  points_earned?: number;
  created_at: string;
  updated_at: string;
  payments?: Payment[];
}

export interface StaffSession {
  id: number;
  username: string;
  display_name: string;
  role: 'admin' | 'receptionist';
}

export type MemberTier = 'silver' | 'gold' | 'platinum';

export interface Member {
  id: number;
  member_code: string;
  full_name: string;
  phone: string;
  email: string;
  tier: MemberTier;
  points: number;
  total_stays: number;
  total_spent: number;
  created_at: string;
  updated_at: string;
}

export interface MemberSession {
  id: number;
  member_code: string;
  full_name: string;
  phone: string;
  tier: MemberTier;
}

export const MEMBER_TIERS: Record<
  MemberTier,
  {
    label: string;
    discountPercent: number;
    pointsPer100: number;
    minSpent: number;
    perk: string;
  }
> = {
  silver: {
    label: 'Silver Member',
    discountPercent: 5,
    pointsPer100: 1,
    minSpent: 0,
    perk: 'ส่วนลดห้องพัก 5% ทุกการจองตรง · สะสม 1 แต้ม / 100 บาท',
  },
  gold: {
    label: 'Gold Member',
    discountPercent: 10,
    pointsPer100: 1.5,
    minSpent: 10000,
    perk: 'ส่วนลดห้องพัก 10% · เช็กเอาต์เลทฟรีถึง 13:00 น. · สะสม 1.5 แต้ม / 100 บาท',
  },
  platinum: {
    label: 'Platinum Member',
    discountPercent: 15,
    pointsPer100: 2,
    minSpent: 25000,
    perk: 'ส่วนลดห้องพัก 15% · เช็กเอาต์เลทฟรีถึง 14:00 น. + Welcome Drink · สะสม 2 แต้ม / 100 บาท',
  },
};

export function computeTierForSpent(totalSpent: number): MemberTier {
  if (totalSpent >= MEMBER_TIERS.platinum.minSpent) return 'platinum';
  if (totalSpent >= MEMBER_TIERS.gold.minSpent) return 'gold';
  return 'silver';
}

export interface HotelSettings {
  name: string;
  name_en: string;
  tagline: string;
  logo_url: string;
  hero_image: string;
  address: string;
  phone: string;
  email: string;
  line_id: string;
  check_in_time: string;
  check_out_time: string;
  auto_cancel_cutoff: string;
  promptpay_id: string;
  promptpay_name: string;
  seo_title: string;
  seo_description: string;
  seo_keywords: string;
  seo_og_image: string;
  seo_site_url: string;
  seo_allow_indexing: boolean;
  seo_google_verification: string;
}

export const HOTEL_INFO = {
  name: 'บ้านแสงตะวัน บูทีค โฮเทล',
  nameEn: 'Baan Saengtawan Boutique Hotel',
  tagline: 'พักผ่อนอย่างอบอุ่น ท่ามกลางสวนทรอปิคอลใจกลางเมือง',
  address: '88 ถนนนิมมานเหมินท์ ซอย 9 ต.สุเทพ อ.เมือง จ.เชียงใหม่ 50200',
  phone: '053-288-999',
  email: 'stay@baansaengtawan.com',
  lineId: '@baansaengtawan',
  checkInTime: '14:00',
  checkOutTime: '12:00',
  autoCancelCutoff: '18:00',
  totalRooms: 15,
  promptPayId: '0105568001234',
  promptPayName: 'บจก. บ้านแสงตะวัน โฮเทล',
};
