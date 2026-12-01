import { NextRequest, NextResponse } from 'next/server';
import { getStaffSession } from '@/lib/auth';
import { getHotelSettings, nowTimestamp, query } from '@/lib/db';
import type { HotelSettings } from '@/lib/types';

export async function GET() {
  const staff = await getStaffSession();
  if (!staff) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const settings = await getHotelSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(req: NextRequest) {
  const staff = await getStaffSession();
  if (!staff) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<HotelSettings>;
    const existing = await getHotelSettings();

    const next: HotelSettings = {
      name: body.name?.trim() || existing.name,
      name_en: body.name_en?.trim() || existing.name_en,
      tagline: typeof body.tagline === 'string' ? body.tagline.trim() : existing.tagline,
      logo_url: typeof body.logo_url === 'string' ? body.logo_url.trim() : existing.logo_url,
      hero_image:
        typeof body.hero_image === 'string' && body.hero_image.trim()
          ? body.hero_image.trim()
          : existing.hero_image,
      address: typeof body.address === 'string' ? body.address.trim() : existing.address,
      phone: typeof body.phone === 'string' ? body.phone.trim() : existing.phone,
      email: typeof body.email === 'string' ? body.email.trim() : existing.email,
      line_id: typeof body.line_id === 'string' ? body.line_id.trim() : existing.line_id,
      check_in_time: body.check_in_time?.trim() || existing.check_in_time,
      check_out_time: body.check_out_time?.trim() || existing.check_out_time,
      auto_cancel_cutoff: body.auto_cancel_cutoff?.trim() || existing.auto_cancel_cutoff,
      promptpay_id: body.promptpay_id?.trim() || existing.promptpay_id,
      promptpay_name: body.promptpay_name?.trim() || existing.promptpay_name,
      seo_title: typeof body.seo_title === 'string' ? body.seo_title.trim() : existing.seo_title,
      seo_description:
        typeof body.seo_description === 'string'
          ? body.seo_description.trim()
          : existing.seo_description,
      seo_keywords:
        typeof body.seo_keywords === 'string' ? body.seo_keywords.trim() : existing.seo_keywords,
      seo_og_image:
        typeof body.seo_og_image === 'string' ? body.seo_og_image.trim() : existing.seo_og_image,
      seo_site_url:
        typeof body.seo_site_url === 'string'
          ? body.seo_site_url.trim().replace(/\/+$/, '')
          : existing.seo_site_url,
      seo_allow_indexing:
        typeof body.seo_allow_indexing === 'boolean'
          ? body.seo_allow_indexing
          : existing.seo_allow_indexing,
      seo_google_verification:
        typeof body.seo_google_verification === 'string'
          ? body.seo_google_verification.trim()
          : existing.seo_google_verification,
    };

    await query(
      `UPDATE hotel_settings
       SET name = $1, name_en = $2, tagline = $3, logo_url = $4, hero_image = $5,
           address = $6, phone = $7, email = $8, line_id = $9,
           check_in_time = $10, check_out_time = $11, auto_cancel_cutoff = $12,
           promptpay_id = $13, promptpay_name = $14,
           seo_title = $15, seo_description = $16, seo_keywords = $17,
           seo_og_image = $18, seo_site_url = $19, seo_allow_indexing = $20,
           seo_google_verification = $21, updated_at = $22
       WHERE id = 1`,
      [
        next.name,
        next.name_en,
        next.tagline,
        next.logo_url,
        next.hero_image,
        next.address,
        next.phone,
        next.email,
        next.line_id,
        next.check_in_time,
        next.check_out_time,
        next.auto_cancel_cutoff,
        next.promptpay_id,
        next.promptpay_name,
        next.seo_title,
        next.seo_description,
        next.seo_keywords,
        next.seo_og_image,
        next.seo_site_url,
        next.seo_allow_indexing,
        next.seo_google_verification,
        nowTimestamp(),
      ]
    );

    const updated = await getHotelSettings();
    return NextResponse.json({ settings: updated });
  } catch (err) {
    console.error('PATCH /api/staff/settings error:', err);
    return NextResponse.json({ error: 'ไม่สามารถบันทึกการตั้งค่าโรงแรมได้' }, { status: 500 });
  }
}
