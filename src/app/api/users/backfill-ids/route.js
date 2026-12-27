import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';
import { requireRole } from '@/lib/auth';
import { siteConfig } from '@/config/siteConfig';

export const dynamic = 'force-dynamic';

const UserSchema = new mongoose.Schema({
  name: String,
  nic: { type: String, default: '' },
  studentId: { type: String, default: '' },
  email: String,
  alYear: String,
  center: { type: String, default: 'Online' },
  classTypes: { type: [String], default: ['Theory'] },
}, { strict: false });

const CenterSchema = new mongoose.Schema({
  center: String,
  code: String,
  isActive: { type: Boolean, default: true },
}, { strict: false });

const User = mongoose.models.User || mongoose.model('User', UserSchema);
const Center = mongoose.models.Center || mongoose.model('Center', CenterSchema);

const getCohortCode = (cohort) => {
  const raw = String(cohort || '').trim();
  const mode = siteConfig.studentId?.cohortCodeMode || 'YEAR_SUM';
  if (mode === 'GRADE_NUM') {
    const digits = raw.replace(/\D/g, '');
    return digits ? digits.slice(-2).padStart(2, '0') : '00';
  }
  const yearDigits = raw.replace(/\D/g, '');
  const lastTwo = yearDigits.slice(-2).padStart(2, '0');
  const yearSum = Number(lastTwo[0] || 0) + Number(lastTwo[1] || 0);
  return String(yearSum).padStart(2, '0');
};

const getClassTypeCode = (classTypes = []) => {
  const hasTheory = classTypes.includes('Theory');
  const hasRevision = classTypes.includes('Revision');
  const hasPaper = classTypes.includes('Paper');

  if (hasTheory && hasRevision && hasPaper) return '7';
  if (hasTheory && hasRevision) return '6';
  if (hasRevision && hasPaper) return '5';
  if (hasTheory && hasPaper) return '4';
  if (hasPaper) return '3';
  if (hasRevision) return '2';
  if (hasTheory) return '1';
  return '0';
};

const getCenterCode = (center, dynamicCenters = []) => {
  const c = String(center || '').toLowerCase().trim();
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

  const matched = dynamicCenters.find(
    (item) => String(item.center || '').toLowerCase().trim() === c
  );
  if (matched?.code) return String(matched.code).padStart(2, '0');

  return '09';
};

export async function POST(req) {
  try {
    const { errorResponse } = await requireRole(req, ['Admin']);
    if (errorResponse) return errorResponse;

    await connectToDatabase();
    const dynamicCenters = await Center.find({ isActive: true }).lean();

    const missingUsers = await User.find({
      $or: [
        { studentId: { $exists: false } },
        { studentId: null },
        { studentId: '' },
      ],
    }).lean();

    if (missingUsers.length === 0) {
      return NextResponse.json(
        { message: 'All students already have Student IDs.', updatedCount: 0 },
        { status: 200 }
      );
    }

    let updatedCount = 0;
    for (const user of missingUsers) {
      const cohortCode = getCohortCode(user.alYear);
      const classCode = getClassTypeCode(Array.isArray(user.classTypes) ? user.classTypes : ['Theory']);
      const centerCode = getCenterCode(user.center, dynamicCenters);

      const nicDigits = String(user.nic || '').replace(/\D/g, '');
      const phoneDigits = String(user.email || '').replace(/\D/g, '');
      const last4 = nicDigits.length > 0
        ? nicDigits.slice(-4).padStart(4, '0')
        : phoneDigits.length > 0
        ? phoneDigits.slice(-4).padStart(4, '0')
        : '0000';

      const newId = `${cohortCode}${classCode}${centerCode}${last4}`;
      await User.updateOne({ _id: user._id }, { $set: { studentId: newId } });
      updatedCount++;
    }

    return NextResponse.json(
      { message: `Updated ${updatedCount} student(s) with Student IDs.`, updatedCount },
      { status: 200 }
    );
  } catch (error) {
    console.error('Backfill Student IDs Error:', error);
    return NextResponse.json({ message: 'Failed to generate Student IDs.' }, { status: 500 });
  }
}