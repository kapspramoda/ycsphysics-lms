import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';

export const dynamic = 'force-dynamic';

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getDefaultCodeForCenter = (centerName) => {
  const c = (centerName || '').toLowerCase().trim();
  if (c.includes('මතුගම') || c.includes('matugama') || c.includes('mathugama')) return '01';
  if (c.includes('කළුතර') || c.includes('kalutara')) return '02';
  if (c.includes('ඕමත්ත') || c.includes('omaththa') || c.includes('omatta')) return '03';
  if (c.includes('online') || c.includes('ඔන්ලයින්')) return '04';
  return null;
};

const CenterSchema = new mongoose.Schema({
  center: { type: String, required: true, trim: true },      // උදා: 'මතුගම' හෝ 'හෝමාගම'
  institute: { type: String, default: '', trim: true },      // උදා: 'පැනෝලා' (වෙනම තියෙනවා නම්)
  code: { type: String, required: true },                    // Student ID සඳහා කේතය (01..99)
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

const CenterModel = mongoose.models.CenterModel || mongoose.model('CenterModel', CenterSchema);

// සියලුම මධ්‍යස්ථාන සහ ආයතන ලබා ගැනීම (GET)
export async function GET() {
  try {
    await connectToDatabase();
    const centers = await CenterModel.find({ isActive: true }).sort({ createdAt: -1 }).lean();
    return NextResponse.json({ centers }, { status: 200 });
  } catch (error) {
    console.error("Centers GET Error:", error);
    return NextResponse.json({ message: 'මධ්‍යස්ථාන ලබාගැනීමේදී දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

// අලුත් මධ්‍යස්ථානයක් සහ Institute නමක් එක් කිරීම (POST)
export async function POST(req) {
  try {
    const body = await req.json();
    const cleanCenter = String(body.center || '').trim();
    const cleanInstitute = String(body.institute || '').trim();

    if (!cleanCenter) {
      return NextResponse.json({ message: 'කරුණාකර මධ්‍යස්ථානයේ නම ඇතුළත් කරන්න.' }, { status: 400 });
    }

    await connectToDatabase();

    // එකම මධ්‍යස්ථානය සහ Institute නම දෙවරක් සේව් වීම වැළැක්වීම
    const existing = await CenterModel.findOne({
      center: { $regex: new RegExp(`^${escapeRegex(cleanCenter)}$`, 'i') },
      institute: cleanInstitute
        ? { $regex: new RegExp(`^${escapeRegex(cleanInstitute)}$`, 'i') }
        : { $in: ['', null] }
    }).lean();

    if (existing) {
      return NextResponse.json({ message: 'මෙම මධ්‍යස්ථානය (සහ Institute නම) දැනටමත් පවතී!' }, { status: 400 });
    }

    // Student ID සඳහා කේතය (Default නම් 01-04, අලුත් මධ්‍යස්ථානයක් නම් 05, 06...)
    let autoCode = getDefaultCodeForCenter(cleanCenter);

    if (!autoCode) {
      const sameCenter = await CenterModel.findOne({
        center: { $regex: new RegExp(`^${escapeRegex(cleanCenter)}$`, 'i') }
      }).lean();

      if (sameCenter && sameCenter.code) {
        autoCode = sameCenter.code;
      } else {
        const reserved = new Set(['01', '02', '03', '04', '09']);
        const allCenters = await CenterModel.find({}, { code: 1 }).lean();
        const used = new Set([...reserved, ...allCenters.map(c => c.code).filter(Boolean)]);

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
      isActive: true
    });

    await newCenter.save();
    return NextResponse.json({ message: 'මධ්‍යස්ථානය සාර්ථකව එක් කරන ලදී!', centerData: newCenter }, { status: 200 });
  } catch (error) {
    console.error("Centers POST Error:", error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

// මධ්‍යස්ථානයක් ඉවත් කිරීම (DELETE)
export async function DELETE(req) {
  try {
    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ message: 'ID එක ලබා දී නොමැත.' }, { status: 400 });
    }
    await connectToDatabase();
    const deleted = await CenterModel.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ message: 'මධ්‍යස්ථානය සොයාගැනීමට නොහැක.' }, { status: 404 });
    }
    return NextResponse.json({ message: 'මධ්‍යස්ථානය ඉවත් කරන ලදී!' }, { status: 200 });
  } catch (error) {
    console.error("Centers DELETE Error:", error);
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}