import type { HolidayPeriod, NightlyRate, RateType, RoomType } from './types';

export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISO(): string {
  return formatDateISO(new Date());
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return formatDateISO(dt);
}

export function getDatesBetween(checkIn: string, checkOut: string): string[] {
  const dates: string[] = [];
  let cur = checkIn;
  let guard = 0;
  while (cur < checkOut && guard < 60) {
    dates.push(cur);
    cur = addDays(cur, 1);
    guard++;
  }
  return dates;
}

export function getDayOfWeek(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).getDay(); // 0 = Sun, 5 = Fri, 6 = Sat
}

export function getRateForDate(
  dateStr: string,
  roomType: Pick<RoomType, 'weekday_price' | 'weekend_price' | 'holiday_price'>,
  holidays: HolidayPeriod[]
): NightlyRate {
  const holiday = holidays.find(
    (h) => dateStr >= h.start_date && dateStr <= h.end_date
  );
  if (holiday) {
    return {
      date: dateStr,
      rateType: 'holiday' as RateType,
      label: `เทศกาล (${holiday.name})`,
      price: roomType.holiday_price,
    };
  }
  const dow = getDayOfWeek(dateStr);
  // Friday (5), Saturday (6), Sunday (0) = Weekend rate
  if (dow === 5 || dow === 6 || dow === 0) {
    return {
      date: dateStr,
      rateType: 'weekend' as RateType,
      label: 'วันหยุด (ศ.-อา.)',
      price: roomType.weekend_price,
    };
  }
  return {
    date: dateStr,
    rateType: 'weekday' as RateType,
    label: 'วันธรรมดา (จ.-พฤ.)',
    price: roomType.weekday_price,
  };
}

export function calculateStayPricing(
  checkIn: string,
  checkOut: string,
  roomType: Pick<RoomType, 'weekday_price' | 'weekend_price' | 'holiday_price'>,
  holidays: HolidayPeriod[]
): {
  nights: number;
  totalPrice: number;
  averageNightlyPrice: number;
  breakdown: NightlyRate[];
} {
  const dates = getDatesBetween(checkIn, checkOut);
  const breakdown = dates.map((d) => getRateForDate(d, roomType, holidays));
  const totalPrice = breakdown.reduce((sum, r) => sum + r.price, 0);
  const nights = breakdown.length;
  return {
    nights,
    totalPrice,
    averageNightlyPrice: nights > 0 ? Math.round(totalPrice / nights) : roomType.weekday_price,
    breakdown,
  };
}

export function formatThaiDate(dateStr: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const months = [
    'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
    'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
  ];
  return `${d} ${months[m - 1]} ${y + 543}`;
}

export function formatThaiShortDate(dateStr: string): string {
  if (!dateStr) return '';
  const [, m, d] = dateStr.split('-').map(Number);
  const months = [
    'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
    'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
  ];
  return `${d} ${months[m - 1]}`;
}

export function formatBaht(amount: number): string {
  return `฿${amount.toLocaleString('th-TH')}`;
}
