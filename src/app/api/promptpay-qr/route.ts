import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { HOTEL_INFO } from '@/lib/types';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const amount = Number(searchParams.get('amount') || '0');
    const ref = searchParams.get('ref') || 'BOOKING';

    // Simulated PromptPay QR payload
    const payload = `PROMPTPAY|ID:${HOTEL_INFO.promptPayId}|NAME:${HOTEL_INFO.nameEn}|AMT:${amount.toFixed(2)}|REF:${ref}`;
    const dataUrl = await QRCode.toDataURL(payload, {
      width: 280,
      margin: 2,
      color: { dark: '#1c1917', light: '#ffffff' },
    });

    return NextResponse.json({
      qrDataUrl: dataUrl,
      amount,
      promptPayId: HOTEL_INFO.promptPayId,
      accountName: HOTEL_INFO.promptPayName,
    });
  } catch (err) {
    console.error('GET /api/promptpay-qr error:', err);
    return NextResponse.json({ error: 'ไม่สามารถสร้าง QR Code ได้' }, { status: 500 });
  }
}
