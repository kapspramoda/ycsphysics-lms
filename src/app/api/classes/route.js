import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';

export const dynamic = 'force-dynamic';

const ClassSchema = new mongoose.Schema({
  alYear: { type: String, required: true },      // උදා: '2029'
  classType: { type: String, required: true },   // 'Theory', 'Revision', 'Paper'
  title: { type: String, required: true },       // උදා: '2029 THEORY'
  center: { type: String, required: true },      // උදා: 'මතුගම'
  institute: { type: String, default: '' },      // උදා: 'පැනෝලා' (වෙනම තියෙනවා නම්)
  day: { type: String, required: true },         // උදා: 'සිකුරාදා (Group 01)'
  time: { type: String, required: true },        // උදා: 'පෙ.ව 11.30 - 1.30'
  note: { type: String, default: '' },
  isHot: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

const ClassModel = mongoose.models.ClassModel || mongoose.model('ClassModel', ClassSchema);

// සියලුම පන්ති ලබා ගැනීම (GET)
export async function GET() {
  try {
    await connectToDatabase();
    const classes = await ClassModel.find({ isActive: true }).sort({ alYear: -1, createdAt: -1 }).lean();
    return NextResponse.json({ classes }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

// අලුත් පන්තියක් එක් කිරීම (POST)
export async function POST(req) {
  try {
    const body = await req.json();
    await connectToDatabase();
    const newClass = new ClassModel({
      alYear: String(body.alYear || '').trim(),
      classType: String(body.classType || 'Theory').trim(),
      title: String(body.title || '').trim(),
      center: String(body.center || '').trim(),
      institute: String(body.institute || '').trim(),
      day: String(body.day || '').trim(),
      time: String(body.time || '').trim(),
      note: String(body.note || '').trim(),
      isHot: Boolean(body.isHot),
      isActive: true
    });
    await newClass.save();
    return NextResponse.json({ message: 'පන්තිය සාර්ථකව එක් කරන ලදී!', classData: newClass }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

// පන්තියක් යාවත්කාලීන කිරීම (PUT)
export async function PUT(req) {
  try {
    const body = await req.json();
    const { id } = body;
    if (!id) {
      return NextResponse.json({ message: 'ID එක ලබා දී නොමැත.' }, { status: 400 });
    }
    await connectToDatabase();
    const updated = await ClassModel.findByIdAndUpdate(
      id,
      {
        $set: {
          alYear: String(body.alYear || '').trim(),
          classType: String(body.classType || 'Theory').trim(),
          title: String(body.title || '').trim(),
          center: String(body.center || '').trim(),
          institute: String(body.institute || '').trim(),
          day: String(body.day || '').trim(),
          time: String(body.time || '').trim(),
          note: String(body.note || '').trim(),
          isHot: Boolean(body.isHot)
        }
      },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ message: 'පන්තිය සොයාගැනීමට නොහැක.' }, { status: 404 });
    }
    return NextResponse.json({ message: 'පන්තිය යාවත්කාලීන විය!' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}

// පන්තියක් ඉවත් කිරීම (DELETE)
export async function DELETE(req) {
  try {
    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ message: 'ID එක ලබා දී නොමැත.' }, { status: 400 });
    }
    await connectToDatabase();
    await ClassModel.findByIdAndDelete(id);
    return NextResponse.json({ message: 'පන්තිය ඉවත් කරන ලදී!' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ message: 'දෝෂයක් මතු විය.' }, { status: 500 });
  }
}