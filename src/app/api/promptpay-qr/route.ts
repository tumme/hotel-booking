import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { getHotelSettings } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const amount = Number(searchParams.get('amount') || '0');
    const ref = searchParams.get('ref') || 'BOOKING';
    const settings = await getHotelSettings();

    const payload = `PROMPTPAY|ID:${settings.promptpay_id}|NAME:${settings.name_en}|AMT:${amount.toFixed(2)}|REF:${ref}`;
    const dataUrl = await QRCode.toDataURL(payload, {
      width: 280,
      margin: 2,
      color: { dark: '#1c1917', light: '#ffffff' },
    });

    return NextResponse.json({
      qrDataUrl: dataUrl,
      amount,
      promptPayId: settings.promptpay_id,
      accountName: settings.promptpay_name,
    });
  } catch (err) {
    console.error('GET /api/promptpay-qr error:', err);
    return NextResponse.json({ error: 'ไม่สามารถสร้าง QR Code ได้' }, { status: 500 });
  }
}
