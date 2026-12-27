import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';
import { requireRole } from '@/lib/auth';
import { siteConfig } from '@/config/siteConfig';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store' };

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getDefaultCodeForCenter = (centerName) => {
  const c = String(centerName || '').toLowerCase().trim();
  const defaults = Array.isArray(siteConfig.defaultCenters) ? siteConfig.defaultCenters : [];
  for (const item of defaults) {
    const name = String(item.name || '').toLowerCase().trim();
    const aliases = Array.isArray(item.aliases)
      ? item.aliases.map((a) => String(a).toLowerCase().trim())
      : [];
    if ((name && c.includes(name)) || aliases.some((alias) => alias && c.includes(alias))) {
      return String(item.code).padStart(2, '0');
    }
  }
  return null;
};

const CenterSchema = new mongoose.Schema({
  center: { type: String, required: true, trim: true },
  institute: { type: String, default: '', trim: true },
  code: { type: String, required: true },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

const CenterModel = mongoose.models.CenterModel || mongoose.model('CenterModel', CenterSchema);

export async function GET(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin', 'Editor']);
    if (errorResponse) return errorResponse;

    await connectToDatabase();
    const centers = await CenterModel.find({ isActive: true }, { __v: 0 })
      .sort({ createdAt: -1 })
      .lean();
    return NextResponse.json({ centers }, { status: 200, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Centers GET Error:', error);
    return NextResponse.json({ message: 'මධ්‍යස්ථාන ලබාගැනීමේදී දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    const cleanCenter = String(body?.center || '').trim();
    const cleanInstitute = String(body?.institute || '').trim();

    if (!cleanCenter) {
      return NextResponse.json({ message: 'කරුණාකර මධ්‍යස්ථානයේ නම ඇතුළත් කරන්න.' }, { status: 400 });
    }

    await connectToDatabase();

    const existing = await CenterModel.findOne({
      center: { $regex: new RegExp(`^${escapeRegex(cleanCenter)}$`, 'i') },
      institute: cleanInstitute
        ? { $regex: new RegExp(`^${escapeRegex(cleanInstitute)}$`, 'i') }
        : { $in: ['', null] },
    });

    if (existing) {
      if (existing.isActive) {
        return NextResponse.json({ message: 'මෙම මධ්‍යස්ථානය (සහ Institute නම) දැනටමත් පවතී!' }, { status: 400 });
      }
      existing.isActive = true;
      await existing.save();
      return NextResponse.json(
        { message: 'මධ්‍යස්ථානය නැවත සක්‍රිය කරන ලදී!', centerData: existing },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    let autoCode = getDefaultCodeForCenter(cleanCenter);

    if (!autoCode) {
      const sameCenter = await CenterModel.findOne({
        center: { $regex: new RegExp(`^${escapeRegex(cleanCenter)}$`, 'i') },
      }).lean();

      if (sameCenter && sameCenter.code) {
        autoCode = sameCenter.code;
      } else {
        const defaultCodes = (siteConfig.defaultCenters || []).map((d) => String(d.code).padStart(2, '0'));
        const reserved = new Set([...defaultCodes, '09']);
        const allCenters = await CenterModel.find({}, { code: 1 }).lean();
        const used = new Set([...reserved, ...allCenters.map((c) => c.code).filter(Boolean)]);

        let nextNum = 5;
        while (used.has(String(nextNum).padStart(2, '0')) && nextNum < 99) {
          nextNum++;
        }
        autoCode = nextNum < 99 ? String(nextNum).padStart(2, '0') : '09';
      }
    }

    const newCenter = new CenterModel({
      center: cleanCenter,
      institute: cleanInstitute,
      code: autoCode,
      isActive: true,
    });

    await newCenter.save();
    return NextResponse.json(
      { message: 'මධ්‍යස්ථානය සාර්ථකව එක් කරන ලදී!', centerData: newCenter },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Centers POST Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    const id = String(body?.id || '').trim();
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'වැරදි Center ID එකකි.' }, { status: 400 });
    }

    await connectToDatabase();
    const updated = await CenterModel.findByIdAndUpdate(
      id,
      { $set: { isActive: false } },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ message: 'මධ්‍යස්ථානය සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'මධ්‍යස්ථානය ඉවත් කරන ලදී!' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Centers DELETE Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    const body = await req.json().catch(() => null);
    const id = String(body?.id || '').trim();
    const cleanCenter = String(body?.center || '').trim();
    const cleanInstitute = String(body?.institute || '').trim();

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'වැරදි Center ID එකකි.' }, { status: 400 });
    }
    if (!cleanCenter) {
      return NextResponse.json({ message: 'කරුණාකර මධ්‍යස්ථානයේ නම ඇතුළත් කරන්න.' }, { status: 400 });
    }

    await connectToDatabase();

    const duplicate = await CenterModel.findOne({
      _id: { $ne: id },
      isActive: true,
      center: { $regex: new RegExp(`^${escapeRegex(cleanCenter)}$`, 'i') },
      institute: cleanInstitute
        ? { $regex: new RegExp(`^${escapeRegex(cleanInstitute)}$`, 'i') }
        : { $in: ['', null] },
    }).lean();

    if (duplicate) {
      return NextResponse.json(
        { message: 'මෙම මධ්‍යස්ථානය (සහ Institute නම) දැනටමත් පවතී!' },
        { status: 400 }
      );
    }

    // පරණ Student IDs නොබිඳී තියෙන්න code එක එලෙසම තබා නම් පමණක් යාවත්කාලීන කරයි
    const updated = await CenterModel.findByIdAndUpdate(
      id,
      { $set: { center: cleanCenter, institute: cleanInstitute } },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ message: 'මධ්‍යස්ථානය සොයාගැනීමට නොහැක.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: 'මධ්‍යස්ථානය යාවත්කාලීන කරන ලදී!', centerData: updated },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Centers PUT Error:', error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}