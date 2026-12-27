import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';
import { requireRole } from '@/lib/auth';
import { siteConfig } from '@/config/siteConfig';

export const dynamic = 'force-dynamic';

const SettingSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: { type: mongoose.Schema.Types.Mixed, default: null },
}, { timestamps: true });

const Setting = mongoose.models.Setting || mongoose.model('Setting', SettingSchema);

const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store' };

export async function GET() {
  try {
    await connectToDatabase();
    const doc = await Setting.findOne({ key: 'defaultLanguage' }).lean();
    const fallbackLang = siteConfig.theme?.defaultLanguage === 'en' ? 'en' : 'si';
    const defaultLanguage = doc?.value === 'en' || doc?.value === 'si' ? doc.value : fallbackLang;

    return NextResponse.json({ defaultLanguage }, { status: 200, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Settings GET Error:', error);
    const fallbackLang = siteConfig.theme?.defaultLanguage === 'en' ? 'en' : 'si';
    return NextResponse.json({ defaultLanguage: fallbackLang }, { status: 200, headers: NO_STORE_HEADERS });
  }
}

export async function PATCH(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    const nextLang = body?.defaultLanguage === 'en' ? 'en' : body?.defaultLanguage === 'si' ? 'si' : null;
    if (!nextLang) {
      return NextResponse.json({ message: 'Invalid language value.' }, { status: 400 });
    }

    await connectToDatabase();
    await Setting.findOneAndUpdate(
      { key: 'defaultLanguage' },
      { $set: { value: nextLang } },
      { upsert: true, new: true }
    );

    return NextResponse.json(
      { message: 'Default language updated.', defaultLanguage: nextLang },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Settings PATCH Error:', error);
    return NextResponse.json({ message: 'Failed to update settings.' }, { status: 500 });
  }
}