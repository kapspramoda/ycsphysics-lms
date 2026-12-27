"use client";
import React, { useState, useEffect, useMemo, useCallback, useRef, Suspense } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { useSearchParams } from 'next/navigation';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import * as XLSX from 'xlsx';
import {
  UserPlus,
  Upload,
  Search,
  Download,
  Pencil,
  Trash2,
  Power,
  Eye,
  EyeOff,
  X,
  Copy,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Users,
  UserCheck,
  UserX,
  CreditCard,
  Printer,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  KeyRound,
  Info,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';
import { useAdminUI } from '@/components/admin/AdminShell';
import { siteConfig, activeTheme } from '@/config/siteConfig';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler);

const PAGE_SIZE = 20;

const TEXT = {
  si: {
    total: 'මුළු',
    active: 'සක්‍රිය',
    inactive: 'අක්‍රිය',
    refresh: 'Refresh',
    exportExcel: 'Export Excel',
    backfillBtn: 'පරණ සිසුන්ට IDs සාදන්න',
    backfilling: 'IDs සාදමින්...',
    backfillTitle: 'පරණ සිසුන්ට Student IDs සාදන්නද?',
    addSectionTitle: 'සිසුන් ඇතුළත් කිරීම',
    singleAdd: 'Single Add',
    bulkImport: 'Excel Bulk Import',
    studentName: 'සිසුවාගේ නම',
    namePlaceholder: 'උදා: කසුන් පෙරේරා',
    nicLabel: 'හැඳුනුම්පත් අංකය (NIC)',
    optional: '(Optional)',
    nicWarning: 'සාමාන්‍ය NIC ආකෘතිය ඉලක්කම් 9+V හෝ ඉලක්කම් 12කි.',
    whatsappLabel: 'WhatsApp අංකය',
    duplicatePhoneWarn: 'මෙම අංකය දැනටමත් ලියාපදිංචි වී ඇත.',
    passwordLabel: 'මුරපදය (Password)',
    autoGenerate: 'Auto Generate',
    passwordPlaceholder: 'අවම අකුරු 6',
    cohortLabel: siteConfig.labels?.cohort || 'A/L වර්ෂය',
    cohortShort: siteConfig.labels?.cohortShort || 'වර්ෂ',
    centerLabel: 'මධ්‍යස්ථානය',
    classTypeLabel: 'පන්ති වර්ගය',
    autoStudentId: 'Auto Student ID',
    wait: 'රැඳී සිටින්න...',
    registerBtn: 'සිසුවා ලියාපදිංචි කරන්න',
    idNoteTitle: 'ශිෂ්‍ය අංක කේත විස්තරය (Admin Note)',
    idNoteFirst2: 'මුල් ඉලක්කම් 2',
    idNoteGradeDesc: 'ශ්‍රේණි අංකය (06–11)',
    idNoteYearDesc: 'වර්ෂයේ අවසන් ඉලක්කම් 2 එකතුව (08=2026, 09=2027, 10=2028, 11=2029)',
    idNote3rd: '3 වන ඉලක්කම (පන්තිය):',
    idNote3rdDesc: '1=Theory, 2=Rev, 3=Paper, 4=T+P, 5=R+P, 6=T+R, 7=සියල්ල',
    idNote45: '4–5 ඉලක්කම් (මධ්‍යස්ථානය):',
    idNoteOther: '09=වෙනත්',
    idNoteCustomCenters: 'අලුත් මධ්‍යස්ථාන:',
    idNoteLast4: 'අවසන් ඉලක්කම් 4:',
    idNoteNicLast4: 'NIC අවසන් ඉලක්කම් 4',
    idNotePhoneLast4: 'WhatsApp අවසන් ඉලක්කම් 4',
    colAName: 'නම',
    template: 'Template',
    dropExcel: 'Excel (.xlsx, .xls, .csv) මෙහි දමන්න හෝ click කරන්න',
    commonPwLabel: 'පොදු මුරපදය (Common Password)',
    commonPwPlaceholder: 'සියලුම සිසුන් සඳහා පළමු මුරපදය',
    validLabel: 'වලංගු',
    duplicateLabel: 'Duplicate',
    errorLabel: 'දෝෂ',
    emptyCell: '(හිස්)',
    importing: 'ආයාත කරමින්...',
    importingProgress: 'ඇතුළත් කරමින්',
    registeredStudents: 'ලියාපදිංචි සිසුන්',
    searchPlaceholder: 'නම, ID, WhatsApp, NIC...',
    allCohorts: `සියලු ${siteConfig.labels?.cohortShort || 'වර්ෂ'}`,
    allCenters: 'සියලු මධ්‍යස්ථාන',
    allClasses: 'සියලු පන්ති',
    allStatus: 'සියලු තත්ත්ව',
    selectedCountSuffix: 'දෙනෙක් තෝරා ඇත',
    studentsPrefix: 'සිසුන්',
    clear: 'Clear',
    noSearchResults: 'සෙවුමට අදාළ සිසුන් නොමැත.',
    colStudent: 'සිසුවා',
    colClasses: 'පන්ති',
    colStatus: 'තත්ත්වය',
    pageLabel: 'පිටුව',
    totalLabel: 'මුළු',
    editModalTitle: 'සිසුවා යාවත්කාලීන කිරීම',
    newPwLabel: 'නව මුරපදය (වෙනස් නොකරන්නේ නම් හිස්ව තබන්න)',
    updatedStudentId: 'යාවත්කාලීන Student ID',
    cancel: 'අවලංගු කරන්න',
    saving: 'සුරකිමින්...',
    updateBtn: 'යාවත්කාලීන කරන්න',
    progressTitle: 'ලකුණු ප්‍රගතිය',
    noData: 'දත්ත නැත',
    marksObtained: 'ලබාගත් ලකුණු',
    noExamsTaken: 'විභාග සඳහා පෙනී සිට නොමැත.',
    chartScoreLabel: 'ලකුණු (%)',
    printIdCard: 'Print ID Card',
    close: 'වසන්න',
    errFetch: 'සිසුන්ගේ දත්ත ලබාගැනීමට නොහැකි විය.',
    errFetchGeneric: 'සිසුන්ගේ දත්ත ලබාගැනීමේදී දෝෂයක් මතු විය.',
    errInvalidRow: 'නම/අංකය වැරදියි',
    errDupDb: 'දැනටමත් DB එකේ ඇත',
    errDupFile: 'Excel එකේ දෙවරක් ඇත',
    errSelectClass: 'අවම වශයෙන් එක් පන්ති වර්ගයක් හෝ තෝරන්න.',
    errDupAccount: 'මෙම WhatsApp අංකයෙන් ගිණුමක් දැනටමත් පවතී.',
    errNicRequired: 'හැඳුනුම්පත් (NIC) අංකය අනිවාර්ය වේ.',
    errAddStudent: 'සිසුවා එක් කිරීමේදී දෝෂයක් මතු විය.',
    addedSuccess: 'සිසුවා සාර්ථකව එක් කළා!',
    errExcelEmpty: 'Excel ගොනුවේ වලංගු පේළි සොයාගත නොහැක.',
    errExcelRead: 'Excel ගොනුව කියවීමේදී දෝෂයක් මතු විය.',
    errEnterCenter: 'කරුණාකර මධ්‍යස්ථානය ඇතුළත් කරන්න.',
    errEnterCommonPw: 'කරුණාකර පොදු මුරපදයක් ඇතුළත් කරන්න.',
    errNoValidRows: 'ඇතුළත් කිරීමට වලංගු (non-duplicate) පේළි නොමැත.',
    noExportData: 'Export කිරීමට දත්ත නොමැත.',
    updatedSuccess: 'සිසුවාගේ දත්ත සාර්ථකව යාවත්කාලීන කරන ලදී!',
    errUpdate: 'යාවත්කාලීන කිරීම අසාර්ථක විය.',
    errStatus: 'තත්ත්වය වෙනස් කිරීම අසාර්ථක විය.',
    deleteTitle: 'සිසුවා ඉවත් කරන්නද?',
    deleteBtn: 'ඉවත් කරන්න',
    errDelete: 'මකා දැමීම අසාර්ථක විය.',
    deletedSuccess: 'සිසුවාගේ ගිණුම ඉවත් කරන ලදී.',
    bulkActivate: 'සක්‍රිය (Activate)',
    bulkDeactivate: 'අක්‍රිය (Deactivate)',
    bulkDelete: 'ස්ථිරවම මකා දැමීම (Delete)',
    bulkDeleteMsg: 'මෙම ගිණුම් නැවත ප්‍රතිස්ථාපනය කළ නොහැක.',
    bulkStatusMsg: 'තෝරාගත් සියලුම සිසුන්ගේ තත්ත්වය යාවත්කාලීන වේ.',
    copySuccess: 'copy කරගත්තා.',
    copyFail: 'Copy කිරීම අසාර්ථක විය.',
    popupBlocked: 'Popup block වී ඇත — browser popup permission ලබා දෙන්න.',
  },
  en: {
    total: 'Total',
    active: 'Active',
    inactive: 'Inactive',
    refresh: 'Refresh',
    exportExcel: 'Export Excel',
    backfillBtn: 'Generate Missing IDs',
    backfilling: 'Generating...',
    backfillTitle: 'Generate Missing Student IDs?',
    addSectionTitle: 'Add Students',
    singleAdd: 'Single Add',
    bulkImport: 'Excel Bulk Import',
    studentName: 'Student Name',
    namePlaceholder: 'e.g. Kasun Perera',
    nicLabel: 'NIC Number',
    optional: '(Optional)',
    nicWarning: 'Standard NIC format is 9 digits + V or 12 digits.',
    whatsappLabel: 'WhatsApp Number',
    duplicatePhoneWarn: 'This number is already registered.',
    passwordLabel: 'Password',
    autoGenerate: 'Auto Generate',
    passwordPlaceholder: 'Min 6 characters',
    cohortLabel: siteConfig.labels?.cohortEn || 'A/L Year / Batch',
    cohortShort: 'Batches',
    centerLabel: 'Center',
    classTypeLabel: 'Class Types',
    autoStudentId: 'Auto Student ID',
    wait: 'Please wait...',
    registerBtn: 'Register Student',
    idNoteTitle: 'Student ID Code Guide (Admin Note)',
    idNoteFirst2: 'First 2 digits',
    idNoteGradeDesc: 'Grade number (06–11)',
    idNoteYearDesc: 'Sum of last 2 digits of year (08=2026, 09=2027, 10=2028, 11=2029)',
    idNote3rd: '3rd digit (Class):',
    idNote3rdDesc: '1=Theory, 2=Rev, 3=Paper, 4=T+P, 5=R+P, 6=T+R, 7=All',
    idNote45: '4th–5th digits (Center):',
    idNoteOther: '09=Other',
    idNoteCustomCenters: 'Custom Centers:',
    idNoteLast4: 'Last 4 digits:',
    idNoteNicLast4: 'Last 4 digits of NIC',
    idNotePhoneLast4: 'Last 4 digits of WhatsApp',
    colAName: 'Name',
    template: 'Template',
    dropExcel: 'Drop Excel (.xlsx, .xls, .csv) here or click to browse',
    commonPwLabel: 'Common Password',
    commonPwPlaceholder: 'Initial password for all imported students',
    validLabel: 'Valid',
    duplicateLabel: 'Duplicate',
    errorLabel: 'Invalid',
    emptyCell: '(Empty)',
    importing: 'Importing...',
    importingProgress: 'Importing',
    registeredStudents: 'Registered Students',
    searchPlaceholder: 'Name, ID, WhatsApp, NIC...',
    allCohorts: 'All Batches',
    allCenters: 'All Centers',
    allClasses: 'All Classes',
    allStatus: 'All Statuses',
    selectedCountSuffix: 'selected',
    studentsPrefix: 'Students',
    clear: 'Clear',
    noSearchResults: 'No matching students found.',
    colStudent: 'Student',
    colClasses: 'Classes',
    colStatus: 'Status',
    pageLabel: 'Page',
    totalLabel: 'Total',
    editModalTitle: 'Edit Student',
    newPwLabel: 'New Password (leave blank to keep current)',
    updatedStudentId: 'Updated Student ID',
    cancel: 'Cancel',
    saving: 'Saving...',
    updateBtn: 'Update',
    progressTitle: 'Marks Progress',
    noData: 'No data',
    marksObtained: 'Marks History',
    noExamsTaken: 'No exams recorded yet.',
    chartScoreLabel: 'Score (%)',
    printIdCard: 'Print ID Card',
    close: 'Close',
    errFetch: 'Failed to load students.',
    errFetchGeneric: 'Error loading students.',
    errInvalidRow: 'Invalid name/phone',
    errDupDb: 'Already in DB',
    errDupFile: 'Duplicate in file',
    errSelectClass: 'Please select at least one class type.',
    errDupAccount: 'An account with this WhatsApp number already exists.',
    errNicRequired: 'NIC number is required.',
    errAddStudent: 'Failed to register student.',
    addedSuccess: 'Student registered successfully!',
    errExcelEmpty: 'No valid rows found in Excel file.',
    errExcelRead: 'Error reading Excel file.',
    errEnterCenter: 'Please enter a center.',
    errEnterCommonPw: 'Please enter a common password.',
    errNoValidRows: 'No valid (non-duplicate) rows to import.',
    noExportData: 'No data to export.',
    updatedSuccess: 'Student updated successfully!',
    errUpdate: 'Update failed.',
    errStatus: 'Failed to change status.',
    deleteTitle: 'Remove this student?',
    deleteBtn: 'Delete',
    errDelete: 'Delete failed.',
    deletedSuccess: 'Student account removed.',
    bulkActivate: 'Activate',
    bulkDeactivate: 'Deactivate',
    bulkDelete: 'Delete Permanently',
    bulkDeleteMsg: 'These accounts cannot be restored once deleted.',
    bulkStatusMsg: 'Status will be updated for all selected students.',
    copySuccess: 'copied.',
    copyFail: 'Failed to copy.',
    popupBlocked: 'Popup blocked — please allow popups in your browser.',
  },
};

const normalizePhone = (raw) => {
  const str = String(raw ?? '').trim().replace(/[\s-]/g, '');
  if (/^7\d{8}$/.test(str)) return `0${str}`;
  return str;
};

const formatWhatsAppPhone = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `94${digits.slice(1)}`;
  return digits;
};

const generateQuickPassword = (length = 8) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const arr = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr, (n) => chars[n % chars.length]).join('');
};

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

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
  if (matched?.code) {
    return String(matched.code).padStart(2, '0');
  }

  return '09';
};

const generateStudentNumericId = ({
  alYear,
  center,
  classTypes,
  nic,
  phone,
  dynamicCenters = [],
}) => {
  if (siteConfig.studentId?.enabled === false) return '';

  const cohortCode = getCohortCode(alYear);
  const classCode = getClassTypeCode(classTypes);
  const centerCode = getCenterCode(center, dynamicCenters);

  const nicDigits = String(nic || '').replace(/\D/g, '');
  let last4 = '0000';
  if (nicDigits.length > 0) {
    last4 = nicDigits.slice(-4).padStart(4, '0');
  } else if (siteConfig.studentId?.fallbackSource === 'PHONE_LAST4') {
    const phoneDigits = String(phone || '').replace(/\D/g, '');
    if (phoneDigits.length > 0) {
      last4 = phoneDigits.slice(-4).padStart(4, '0');
    }
  }

  return `${cohortCode}${classCode}${centerCode}${last4}`;
};

const getClassLabel = (value) => {
  const found = (siteConfig.defaultClassTypes || []).find((c) => c.value === value);
  return found ? found.label : value;
};

const isValidNicFormat = (nic) => {
  const clean = String(nic || '').trim();
  if (!clean) return true;
  return /^(?:\d{9}[vVxX]|\d{12})$/.test(clean);
};

function StudentsPageContent() {
  const searchParams = useSearchParams();
  const { isDarkMode, toast, confirmAction, lang } = useAdminUI();
  const idCardQrRef = useRef(null);
  const L = TEXT[lang === 'en' ? 'en' : 'si'];

  const defaultCohort = siteConfig.defaultCohorts?.[0] || '2027';
  const showNic = siteConfig.studentId?.showNicField !== false;
  const requireNic = showNic && siteConfig.studentId?.requireNic !== false;

  const [addMode, setAddMode] = useState('single');
  const [showIdNote, setShowIdNote] = useState(false);
  const [showSinglePw, setShowSinglePw] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    nic: '',
    email: '',
    password: '',
    alYear: defaultCohort,
    center: '',
    classTypes: ['Theory'],
  });

  // Bulk Excel States
  const [bulkDragOver, setBulkDragOver] = useState(false);
  const [bulkFileName, setBulkFileName] = useState('');
  const [bulkRawRows, setBulkRawRows] = useState([]);
  const [bulkSettings, setBulkSettings] = useState({
    password: '',
    alYear: defaultCohort,
    center: '',
    classTypes: ['Theory'],
  });
  const [bulkProgress, setBulkProgress] = useState(null);

  const [loading, setLoading] = useState(false);
  const [backfillLoading, setBackfillLoading] = useState(false);
  const [students, setStudents] = useState([]);
  const [isFetchingStudents, setIsFetchingStudents] = useState(true);

  const [availableYears, setAvailableYears] = useState(
    siteConfig.defaultCohorts || ['2026', '2027', '2028', '2029']
  );
  const [classCenters, setClassCenters] = useState([]);
  const [availableClassTypes, setAvailableClassTypes] = useState(
    (siteConfig.defaultClassTypes || []).map((c) => c.value)
  );
  const [savedCenters, setSavedCenters] = useState([]);

  // Filters, View & Pagination
  const [viewMode, setViewMode] = useState('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterYear, setFilterYear] = useState('All');
  const [filterCenter, setFilterCenter] = useState('All');
  const [filterClass, setFilterClass] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [page, setPage] = useState(1);

  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkActionLoading, setBulkActionLoading] = useState(false);

  // Modals
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentMarks, setStudentMarks] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editStudentData, setEditStudentData] = useState(null);
  const [idCardStudent, setIdCardStudent] = useState(null);

  useEffect(() => {
    const q = searchParams?.get('search');
    if (q) {
      setSearchTerm(q);
      setPage(1);
    }
  }, [searchParams]);

  const fetchClasses = useCallback(async () => {
    try {
      const res = await fetch('/api/classes', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json().catch(() => ({}));
      if (Array.isArray(data.classes) && data.classes.length > 0) {
        const years = data.classes.map((c) => String(c.alYear || '').trim()).filter(Boolean);
        const centers = data.classes.map((c) => String(c.center || '').trim()).filter(Boolean);
        const types = data.classes.map((c) => String(c.classType || '').trim()).filter(Boolean);
        if (years.length > 0) {
          setAvailableYears((prev) =>
            [...new Set([...prev, ...years])].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
          );
        }
        setClassCenters([...new Set(centers)]);
        if (types.length > 0) {
          setAvailableClassTypes((prev) => [...new Set([...prev, ...types])]);
        }
      }
    } catch (error) {
      console.error('Error fetching classes:', error);
    }
  }, []);

  const fetchCenters = useCallback(async () => {
    try {
      const res = await fetch('/api/centers', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json().catch(() => ({}));
      setSavedCenters(Array.isArray(data.centers) ? data.centers : []);
    } catch (error) {
      console.error('Error fetching centers:', error);
    }
  }, []);

  const fetchStudents = useCallback(async () => {
    setIsFetchingStudents(true);
    try {
      const res = await fetch('/api/users?year=All', { cache: 'no-store' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || L.errFetch);
      }
      const data = await res.json().catch(() => ({}));
      setStudents(Array.isArray(data.users) ? data.users : []);
      setSelectedIds([]);
    } catch (error) {
      toast(error.message || L.errFetchGeneric, 'error');
      setStudents([]);
    } finally {
      setIsFetchingStudents(false);
    }
  }, [toast, L.errFetch, L.errFetchGeneric]);

  useEffect(() => {
    fetchStudents();
    fetchClasses();
    fetchCenters();
    const onClassesUpdated = () => fetchClasses();
    window.addEventListener('classesUpdated', onClassesUpdated);
    return () => window.removeEventListener('classesUpdated', onClassesUpdated);
  }, [fetchStudents, fetchClasses, fetchCenters]);

  const existingPhonesSet = useMemo(
    () => new Set(students.map((s) => normalizePhone(s.email)).filter(Boolean)),
    [students]
  );

  const missingIdsCount = useMemo(
    () => students.filter((s) => !s.studentId || String(s.studentId).trim() === '').length,
    [students]
  );

  const handleBackfillIds = async () => {
    const ok = await confirmAction({
      title: L.backfillTitle,
      message:
        lang === 'en'
          ? `${missingIdsCount} student(s) currently have no Student ID. Generate IDs automatically for them?`
          : `Student ID නොමැති පරණ සිසුන් ${missingIdsCount} දෙනෙකුට ස්වයංක්‍රීයව IDs සකස් කරන්නද?`,
      confirmText: L.backfillBtn,
    });
    if (!ok) return;

    setBackfillLoading(true);
    try {
      const res = await fetch('/api/users/backfill-ids', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed.');
      toast(data.message || 'Student IDs generated!', 'success');
      fetchStudents();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setBackfillLoading(false);
    }
  };

  const uniqueCenters = useMemo(() => {
    const defaultNames = (siteConfig.defaultCenters || []).map((c) => c.name);
    return [
      ...new Set([
        ...defaultNames,
        ...savedCenters.map((c) => String(c.center || '').trim()).filter(Boolean),
        ...classCenters,
        ...students.map((s) => String(s.center || '').trim()).filter(Boolean),
      ]),
    ];
  }, [savedCenters, classCenters, students]);

  const uniqueYears = useMemo(
    () =>
      [
        ...new Set([
          ...availableYears,
          ...students.map((s) => String(s.alYear || '').trim()).filter(Boolean),
        ]),
      ].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    [availableYears, students]
  );

  const centerOptions = useMemo(() => {
    const map = {};
    savedCenters.forEach((item) => {
      const name = String(item.center || '').trim();
      if (!name) return;
      if (!map[name]) map[name] = [];
      if (item.institute && !map[name].includes(item.institute)) {
        map[name].push(item.institute);
      }
    });
    return uniqueCenters.map((c) => ({
      center: c,
      institutes: (map[c] || []).join(', '),
    }));
  }, [savedCenters, uniqueCenters]);

  const customCenterCodes = useMemo(() => {
    const defaultCodes = new Set([
      ...(siteConfig.defaultCenters || []).map((d) => String(d.code).padStart(2, '0')),
      '09',
    ]);
    return Object.values(
      savedCenters.reduce((acc, item) => {
        const code = String(item.code || '').padStart(2, '0');
        if (!item.code || defaultCodes.has(code)) return acc;
        if (!acc[code]) acc[code] = { code, center: item.center, institutes: [] };
        if (item.institute && !acc[code].institutes.includes(item.institute)) {
          acc[code].institutes.push(item.institute);
        }
        return acc;
      }, {})
    );
  }, [savedCenters]);

  const generatedStudentId = useMemo(
    () =>
      generateStudentNumericId({
        alYear: formData.alYear,
        center: formData.center,
        classTypes: formData.classTypes,
        nic: formData.nic,
        phone: formData.email,
        dynamicCenters: savedCenters,
      }),
    [formData.alYear, formData.center, formData.classTypes, formData.nic, formData.email, savedCenters]
  );

  const normalizedSinglePhone = normalizePhone(formData.email);
  const isSinglePhoneDuplicate = normalizedSinglePhone.length >= 7 && existingPhonesSet.has(normalizedSinglePhone);
  const isSingleNicWarning = showNic && formData.nic.trim() !== '' && !isValidNicFormat(formData.nic);

  // Excel Preview rows validation
  const bulkPreviewRows = useMemo(() => {
    const seenInFile = new Set();
    return bulkRawRows.map((row, idx) => {
      const name = String(row.name || '').trim();
      const phone = normalizePhone(row.phone);
      const nic = showNic ? String(row.nic || '').trim() : '';

      let status = 'valid';
      let reason = '';
      if (!name || !phone || !/^[0-9+]{7,15}$/.test(phone)) {
        status = 'invalid';
        reason = L.errInvalidRow;
      } else if (existingPhonesSet.has(phone)) {
        status = 'duplicate_db';
        reason = L.errDupDb;
      } else if (seenInFile.has(phone)) {
        status = 'duplicate_file';
        reason = L.errDupFile;
      } else {
        seenInFile.add(phone);
      }

      const studentId =
        status === 'valid'
          ? generateStudentNumericId({
              alYear: bulkSettings.alYear,
              center: bulkSettings.center,
              classTypes: bulkSettings.classTypes,
              nic,
              phone,
              dynamicCenters: savedCenters,
            })
          : '';

      return { idx: idx + 1, name, phone, nic, studentId, status, reason };
    });
  }, [bulkRawRows, bulkSettings, existingPhonesSet, savedCenters, showNic, L.errInvalidRow, L.errDupDb, L.errDupFile]);

  const bulkStats = useMemo(() => {
    let valid = 0;
    let duplicate = 0;
    let invalid = 0;
    bulkPreviewRows.forEach((r) => {
      if (r.status === 'valid') valid++;
      else if (r.status === 'duplicate_db' || r.status === 'duplicate_file') duplicate++;
      else invalid++;
    });
    return { total: bulkPreviewRows.length, valid, duplicate, invalid };
  }, [bulkPreviewRows]);

  // Filtering & Pagination
  const filteredStudents = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return students.filter((s) => {
      if (term) {
        const hit =
          String(s.name || '').toLowerCase().includes(term) ||
          String(s.studentId || '').toLowerCase().includes(term) ||
          String(s.email || '').toLowerCase().includes(term) ||
          String(s.nic || '').toLowerCase().includes(term);
        if (!hit) return false;
      }
      if (filterYear !== 'All' && s.alYear !== filterYear) return false;
      if (filterCenter !== 'All' && s.center !== filterCenter) return false;
      if (filterClass !== 'All' && !(Array.isArray(s.classTypes) && s.classTypes.includes(filterClass))) {
        return false;
      }
      if (filterStatus !== 'All' && (s.status || 'Active') !== filterStatus) return false;
      return true;
    });
  }, [students, searchTerm, filterYear, filterCenter, filterClass, filterStatus]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedStudents = useMemo(
    () => filteredStudents.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredStudents, safePage]
  );

  useEffect(() => {
    setPage(1);
  }, [searchTerm, filterYear, filterCenter, filterClass, filterStatus]);

  const summaryCounts = useMemo(() => {
    const active = students.filter((s) => s.status !== 'Inactive').length;
    return { total: students.length, active, inactive: students.length - active };
  }, [students]);

  const toggleClassValue = (target, cls) => {
    const updater = (prev) => {
      const current = Array.isArray(prev.classTypes) ? prev.classTypes : [];
      return {
        ...prev,
        classTypes: current.includes(cls) ? current.filter((c) => c !== cls) : [...current, cls],
      };
    };
    if (target === 'single') setFormData(updater);
    else if (target === 'bulk') setBulkSettings(updater);
    else setEditStudentData((prev) => (prev ? updater(prev) : prev));
  };

  // Single Student Submit
  const handleSingleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.classTypes.length) {
      toast(L.errSelectClass, 'error');
      return;
    }
    if (isSinglePhoneDuplicate) {
      toast(L.errDupAccount, 'error');
      return;
    }
    if (requireNic && !formData.nic.trim()) {
      toast(L.errNicRequired, 'error');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: formData.name.trim(),
        nic: showNic ? formData.nic.trim() : '',
        studentId: generatedStudentId,
        email: normalizedSinglePhone,
        password: formData.password,
        alYear: formData.alYear,
        center: formData.center.trim(),
        classTypes: formData.classTypes,
      };

      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || L.errAddStudent);

      toast(
        generatedStudentId
          ? `${L.addedSuccess} (ID: #${generatedStudentId})`
          : L.addedSuccess,
        'success'
      );
      setFormData((prev) => ({
        ...prev,
        name: '',
        nic: '',
        email: '',
        password: '',
      }));
      fetchStudents();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Excel Parsing for Live Preview
  const parseExcelFile = (file) => {
    if (!file) return;
    setBulkFileName(file.name);
    setBulkProgress(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

        const parsed = [];
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          if (!row || row.every((cell) => String(cell ?? '').trim() === '')) continue;

          const nameCell = String(row[0] ?? '').trim();
          const phoneCell = String(row[1] ?? '').trim();
          const nicCell = row[2] !== undefined ? String(row[2] ?? '').trim() : '';

          const isHeader =
            nameCell.toLowerCase() === 'name' ||
            nameCell === 'නම' ||
            phoneCell.toLowerCase().includes('phone') ||
            phoneCell.toLowerCase().includes('whatsapp') ||
            phoneCell.toLowerCase().includes('number');
          if (i === 0 && isHeader) continue;

          parsed.push({ name: nameCell, phone: phoneCell, nic: nicCell });
        }

        setBulkRawRows(parsed);
        if (parsed.length === 0) {
          toast(L.errExcelEmpty, 'error');
        } else {
          toast(
            lang === 'en'
              ? `Detected ${parsed.length} row(s) — check preview below.`
              : `පේළි ${parsed.length}ක් හඳුනාගත්තා — Preview එක පරීක්ෂා කරන්න.`,
            'info'
          );
        }
      } catch (err) {
        console.error(err);
        toast(L.errExcelRead, 'error');
        setBulkRawRows([]);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const downloadSampleExcel = () => {
    const sample = [
      showNic
        ? { Name: 'Kamal Perera', WhatsApp: '0712345678', NIC: '200712345678' }
        : { Name: 'Kamal Perera', WhatsApp: '0712345678' },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, `${siteConfig.exportFilePrefix || 'LMS'}_Student_Template.xlsx`);
  };

  const handleBulkImport = async (e) => {
    e.preventDefault();
    if (!bulkSettings.center.trim()) {
      toast(L.errEnterCenter, 'error');
      return;
    }
    if (!bulkSettings.password) {
      toast(L.errEnterCommonPw, 'error');
      return;
    }
    if (!bulkSettings.classTypes.length) {
      toast(L.errSelectClass, 'error');
      return;
    }

    const validRows = bulkPreviewRows.filter((r) => r.status === 'valid');
    if (validRows.length === 0) {
      toast(L.errNoValidRows, 'error');
      return;
    }

    setLoading(true);
    let success = 0;
    let failed = 0;
    setBulkProgress({ done: 0, total: validRows.length, success: 0, failed: 0 });

    for (let i = 0; i < validRows.length; i++) {
      const row = validRows[i];
      try {
        const res = await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: row.name,
            nic: row.nic,
            studentId: row.studentId,
            email: row.phone,
            password: bulkSettings.password,
            alYear: bulkSettings.alYear,
            center: bulkSettings.center.trim(),
            classTypes: bulkSettings.classTypes,
          }),
        });
        if (res.ok) success++;
        else failed++;
      } catch {
        failed++;
      }
      setBulkProgress({ done: i + 1, total: validRows.length, success, failed });
    }

    toast(
      lang === 'en'
        ? `Import complete: Success ${success} · Failed ${failed}`
        : `ආයාත කිරීම අවසන්: සාර්ථකයි ${success} · අසාර්ථකයි ${failed}`,
      success > 0 ? 'success' : 'error'
    );
    setBulkRawRows([]);
    setBulkFileName('');
    setBulkSettings((prev) => ({ ...prev, password: '' }));
    setLoading(false);
    fetchStudents();
  };

  // Export to Excel
  const exportToExcel = () => {
    if (filteredStudents.length === 0) {
      toast(L.noExportData, 'info');
      return;
    }
    const cohortHeader = L.cohortLabel;
    const dataToExport = filteredStudents.map((s) => ({
      'Student ID': s.studentId || '',
      ...(showNic ? { NIC: s.nic || '' } : {}),
      Name: s.name,
      WhatsApp: s.email,
      [cohortHeader]: s.alYear,
      Center: s.center,
      'Class Types': Array.isArray(s.classTypes) ? s.classTypes.join(', ') : '',
      Status: s.status === 'Inactive' ? 'Inactive' : 'Active',
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Students');
    XLSX.writeFile(wb, `${siteConfig.exportFilePrefix || 'LMS'}_Students.xlsx`);
    toast(
      lang === 'en'
        ? `Exported ${filteredStudents.length} student(s) to Excel.`
        : `සිසුන් ${filteredStudents.length} දෙනෙක් Excel වෙත Export කරන ලදී.`,
      'success'
    );
  };

  // Edit Student
  const openEditModal = (student) => {
    setEditStudentData({
      id: student._id,
      name: student.name || '',
      nic: student.nic || '',
      existingStudentId: student.studentId || '',
      email: student.email || '',
      password: '',
      alYear: student.alYear || defaultCohort,
      center: student.center || '',
      classTypes: Array.isArray(student.classTypes) ? [...student.classTypes] : ['Theory'],
    });
    setIsEditModalOpen(true);
  };

  const editPreviewId = useMemo(() => {
    if (!editStudentData) return '';
    const nicDigits = String(editStudentData.nic || '').replace(/\D/g, '');
    if (
      showNic &&
      nicDigits.length === 0 &&
      siteConfig.studentId?.fallbackSource === 'ZERO' &&
      editStudentData.existingStudentId
    ) {
      return editStudentData.existingStudentId;
    }
    return generateStudentNumericId({
      alYear: editStudentData.alYear,
      center: editStudentData.center,
      classTypes: editStudentData.classTypes,
      nic: editStudentData.nic,
      phone: editStudentData.email,
      dynamicCenters: savedCenters,
    });
  }, [editStudentData, savedCenters, showNic]);

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editStudentData) return;
    if (!editStudentData.classTypes.length) {
      toast(L.errSelectClass, 'error');
      return;
    }

    const cleanPhone = normalizePhone(editStudentData.email);
    setLoading(true);
    try {
      const payload = {
        id: editStudentData.id,
        name: editStudentData.name.trim(),
        nic: showNic ? editStudentData.nic.trim() : editStudentData.nic,
        studentId: editPreviewId,
        email: cleanPhone,
        alYear: editStudentData.alYear,
        center: editStudentData.center.trim(),
        classTypes: editStudentData.classTypes,
      };
      if (editStudentData.password) {
        payload.password = editStudentData.password;
      }

      const res = await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || L.errUpdate);

      toast(L.updatedSuccess, 'success');
      setIsEditModalOpen(false);
      setEditStudentData(null);
      fetchStudents();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Single Status Toggle & Delete
  const toggleStudentStatus = async (student) => {
    const newStatus = student.status === 'Inactive' ? 'Active' : 'Inactive';
    try {
      const res = await fetch('/api/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: student._id, status: newStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || L.errStatus);

      setStudents((prev) => prev.map((s) => (s._id === student._id ? { ...s, status: newStatus } : s)));
      toast(`${student.name} — ${newStatus}`, 'success');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  const deleteStudent = async (student) => {
    const ok = await confirmAction({
      title: L.deleteTitle,
      message:
        lang === 'en'
          ? `${student.name} (${student.email}) will be permanently removed.`
          : `${student.name} (${student.email}) ගේ ගිණුම පද්ධතියෙන් ස්ථිරවම ඉවත් වේ.`,
      confirmText: L.deleteBtn,
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await fetch('/api/users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: student._id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || L.errDelete);

      setStudents((prev) => prev.filter((s) => s._id !== student._id));
      setSelectedIds((prev) => prev.filter((id) => id !== student._id));
      toast(L.deletedSuccess, 'success');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  // Bulk Select & Bulk Actions
  const pageIds = paginatedStudents.map((s) => s._id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  const toggleSelectAllOnPage = () => {
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...pageIds])]);
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const runBulkAction = async (type) => {
    if (!selectedIds.length) return;

    const labels = {
      Active: L.bulkActivate,
      Inactive: L.bulkDeactivate,
      Delete: L.bulkDelete,
    };
    const ok = await confirmAction({
      title:
        lang === 'en'
          ? `${labels[type]} for ${selectedIds.length} selected student(s)?`
          : `තෝරාගත් සිසුන් ${selectedIds.length} දෙනාට ${labels[type]}?`,
      message: type === 'Delete' ? L.bulkDeleteMsg : L.bulkStatusMsg,
      confirmText: labels[type],
      danger: type === 'Delete' || type === 'Inactive',
    });
    if (!ok) return;

    setBulkActionLoading(true);
    let done = 0;
    for (const id of selectedIds) {
      try {
        const res = await fetch('/api/users', {
          method: type === 'Delete' ? 'DELETE' : 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(type === 'Delete' ? { id } : { id, status: type }),
        });
        if (res.ok) done++;
      } catch {
        // continue remaining rows
      }
    }
    setBulkActionLoading(false);
    toast(
      lang === 'en'
        ? `Updated ${done}/${selectedIds.length} student(s).`
        : `සිසුන් ${done}/${selectedIds.length} යාවත්කාලීන කරන ලදී.`,
      'success'
    );
    fetchStudents();
  };

  // Profile Modal & Marks
  const openStudentProfile = async (student) => {
    setSelectedStudent(student);
    setModalLoading(true);
    setStudentMarks([]);
    try {
      const res = await fetch(`/api/marks?email=${encodeURIComponent(student.email)}`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (Array.isArray(data.marks)) setStudentMarks(data.marks);
    } catch (error) {
      console.error('Error fetching marks:', error);
    } finally {
      setModalLoading(false);
    }
  };

  const handleCopyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(String(text));
      toast(`${label} ${L.copySuccess}`, 'success');
    } catch {
      toast(L.copyFail, 'error');
    }
  };

  const downloadStudentQr = (student) => {
    const canvas = idCardQrRef.current?.querySelector('canvas');
    if (!canvas) return;
    const qrVal = String(student.studentId || student.email || 'student').trim();
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `${siteConfig.brandShortCode || 'LMS'}-QR-${qrVal}.png`;
    link.click();
    toast('QR කේතය Download කරගත්තා.', 'success');
  };

  const printStudentIdCard = (student) => {
    const canvas = idCardQrRef.current?.querySelector('canvas');
    const qrDataUrl = canvas ? canvas.toDataURL('image/png') : '';

    const win = window.open('', '_blank', 'width=440,height=660');
    if (!win) {
      toast(L.popupBlocked, 'error');
      return;
    }
    const classesText = Array.isArray(student.classTypes) ? student.classTypes.join(' · ') : '';
    const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<title>Student ID - ${escapeHtml(student.name)}</title>
<style>
  body { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; background: #f1f5f9; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 16px; }
  .card { width: 340px; background: #0f172a; color: #f8fafc; border-radius: 20px; overflow: hidden; box-shadow: 0 20px 45px rgba(15,23,42,0.25); }
  .top { background: ${escapeHtml(activeTheme.accentHex)}; padding: 18px; text-align: center; }
  .brand { font-size: 18px; font-weight: 800; letter-spacing: 0.4px; margin: 0; }
  .sub { font-size: 11px; opacity: 0.9; margin: 4px 0 0; }
  .body { padding: 20px; text-align: center; }
  .name { font-size: 19px; font-weight: 800; margin: 0 0 6px; }
  .idbox { display: inline-block; margin: 6px 0 12px; padding: 6px 16px; border-radius: 10px; background: #1e293b; border: 1px solid #334155; font-family: ui-monospace, monospace; font-size: 20px; font-weight: 800; letter-spacing: 2px; color: #fbbf24; }
  .qrbox { display: inline-block; background: #ffffff; padding: 10px; border-radius: 14px; margin: 8px 0 12px; }
  .qrbox img { display: block; width: 140px; height: 140px; }
  .meta { font-size: 13px; color: #cbd5e1; margin: 4px 0; }
  .badges { font-size: 12px; font-weight: 700; color: #a5b4fc; margin-top: 8px; }
  .foot { border-top: 1px solid #1e293b; padding: 10px; text-align: center; font-size: 10px; color: #94a3b8; }
  @media print { body { background: #fff; } .card { box-shadow: none; border: 1px solid #cbd5e1; } }
</style>
</head>
<body>
  <div class="card">
    <div class="top">
      <p class="brand">${escapeHtml(siteConfig.brandName)}</p>
      <p class="sub">OFFICIAL STUDENT ID CARD</p>
    </div>
    <div class="body">
      <h2 class="name">${escapeHtml(student.name)}</h2>
      <div class="idbox">#${escapeHtml(student.studentId || 'PENDING')}</div>
      ${qrDataUrl ? `<div class="qrbox"><img src="${qrDataUrl}" alt="QR Code" /></div>` : ''}
      <p class="meta">${escapeHtml(L.cohortLabel)}: <strong>${escapeHtml(student.alYear)}</strong> · <strong>${escapeHtml(student.center)}</strong></p>
      <p class="meta">WhatsApp: <strong>${escapeHtml(student.email)}</strong></p>
      ${classesText ? `<p class="badges">${escapeHtml(classesText)}</p>` : ''}
    </div>
    <div class="foot">${escapeHtml(siteConfig.developer?.label || 'Designed and developed by')} ${escapeHtml(siteConfig.developer?.name || 'esip.lk')}</div>
  </div>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`;
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  const chartData = useMemo(() => {
    const ordered = [...studentMarks].reverse();
    return {
      labels: ordered.length > 0 ? ordered.map((m) => m.paperName) : [L.noData],
      datasets: [
        {
          label: L.chartScoreLabel,
          data: ordered.length > 0 ? ordered.map((m) => m.score) : [0],
          borderColor: activeTheme.accentHex,
          backgroundColor: isDarkMode ? 'rgba(99, 102, 241, 0.18)' : 'rgba(99, 102, 241, 0.1)',
          borderWidth: 2,
          pointBackgroundColor: '#f59e0b',
          fill: true,
          tension: 0.35,
        },
      ],
    };
  }, [studentMarks, isDarkMode, L.noData, L.chartScoreLabel]);

  const cardBase = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-sm';
  const inputBase = `w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:ring-2 transition ${activeTheme.ringFocus}`;
  const labelBase = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5';

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Shared Datalist */}
      <datalist id="student-center-options">
        {centerOptions.map((item, idx) => (
          <option key={idx} value={item.center}>
            {item.institutes ? `${item.center} (${item.institutes})` : item.center}
          </option>
        ))}
      </datalist>

      {/* Top Mini Stats + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="grid grid-cols-3 gap-3 w-full sm:w-auto">
          <div className={`${cardBase} px-4 py-2.5 flex items-center gap-2.5`}>
            <Users className={`w-4 h-4 shrink-0 ${activeTheme.primaryText}`} />
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-none">{L.total}</p>
              <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5 leading-none">{summaryCounts.total}</p>
            </div>
          </div>
          <div className={`${cardBase} px-4 py-2.5 flex items-center gap-2.5`}>
            <UserCheck className="w-4 h-4 shrink-0 text-emerald-500" />
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-none">{L.active}</p>
              <p className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 leading-none">{summaryCounts.active}</p>
            </div>
          </div>
          <div className={`${cardBase} px-4 py-2.5 flex items-center gap-2.5`}>
            <UserX className="w-4 h-4 shrink-0 text-slate-400" />
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-none">{L.inactive}</p>
              <p className="text-base font-bold text-slate-600 dark:text-slate-300 mt-0.5 leading-none">{summaryCounts.inactive}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {missingIdsCount > 0 && (
            <button
              type="button"
              disabled={backfillLoading}
              onClick={handleBackfillIds}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-300/60 dark:border-amber-500/30 text-xs font-bold hover:bg-amber-500/25 transition disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {backfillLoading ? L.backfilling : `${L.backfillBtn} (${missingIdsCount})`}
            </button>
          )}
          <button
            type="button"
            onClick={() => fetchStudents()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetchingStudents ? 'animate-spin' : ''}`} />
            {L.refresh}
          </button>
          <button
            type="button"
            onClick={exportToExcel}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition"
          >
            <Download className="w-3.5 h-3.5" />
            {L.exportExcel}
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Add / Bulk Import Panel */}
        <section className={`${cardBase} xl:col-span-4 flex flex-col xl:max-h-[calc(100dvh-11.5rem)] xl:overflow-hidden`}>
          <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-white/10 shrink-0 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <UserPlus className={`w-4 h-4 ${activeTheme.primaryText}`} />
              {L.addSectionTitle}
            </h2>

            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setAddMode('single')}
                className={`py-2 rounded-lg text-xs font-semibold transition ${
                  addMode === 'single'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                {L.singleAdd}
              </button>
              <button
                type="button"
                onClick={() => setAddMode('bulk')}
                className={`py-2 rounded-lg text-xs font-semibold transition ${
                  addMode === 'bulk'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                {L.bulkImport}
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5 overflow-y-auto custom-scrollbar flex-1">
            {addMode === 'single' ? (
              <form onSubmit={handleSingleSubmit} className="space-y-3.5">
                <div>
                  <label className={labelBase}>{L.studentName}</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className={inputBase}
                    placeholder={L.namePlaceholder}
                  />
                </div>

                {showNic && (
                  <div>
                    <label className={labelBase}>
                      {L.nicLabel} {requireNic ? '' : <span className="text-slate-400 font-normal">{L.optional}</span>}
                    </label>
                    <input
                      type="text"
                      required={requireNic}
                      value={formData.nic}
                      onChange={(e) => setFormData({ ...formData, nic: e.target.value })}
                      className={inputBase}
                      placeholder="200712345678"
                    />
                    {isSingleNicWarning && (
                      <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        {L.nicWarning}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label className={labelBase}>{L.whatsappLabel}</label>
                  <input
                    type="text"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className={`${inputBase} ${isSinglePhoneDuplicate ? 'border-rose-400 dark:border-rose-500' : ''}`}
                    placeholder="0712345678"
                  />
                  {isSinglePhoneDuplicate && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      {L.duplicatePhoneWarn}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">{L.passwordLabel}</label>
                    <button
                      type="button"
                      onClick={() => {
                        setFormData((prev) => ({ ...prev, password: generateQuickPassword(8) }));
                        setShowSinglePw(true);
                      }}
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold hover:underline ${activeTheme.primaryText}`}
                    >
                      <KeyRound className="w-3 h-3" />
                      {L.autoGenerate}
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showSinglePw ? 'text' : 'password'}
                      required
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className={`${inputBase} pr-10`}
                      placeholder={L.passwordPlaceholder}
                    />
                    <button
                      type="button"
                      onClick={() => setShowSinglePw((p) => !p)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                      aria-label="Toggle password"
                    >
                      {showSinglePw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelBase}>{L.cohortLabel}</label>
                    <select
                      value={formData.alYear}
                      onChange={(e) => setFormData({ ...formData, alYear: e.target.value })}
                      className={inputBase}
                    >
                      {uniqueYears.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelBase}>{L.centerLabel}</label>
                    <input
                      list="student-center-options"
                      type="text"
                      required
                      value={formData.center}
                      onChange={(e) => setFormData({ ...formData, center: e.target.value })}
                      className={inputBase}
                      placeholder={uniqueCenters.slice(0, 2).join(' / ') || 'Online'}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelBase}>{L.classTypeLabel}</label>
                  <div className="flex flex-wrap gap-2">
                    {availableClassTypes.map((cls) => {
                      const active = formData.classTypes.includes(cls);
                      return (
                        <button
                          key={cls}
                          type="button"
                          onClick={() => toggleClassValue('single', cls)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                            active
                              ? `${activeTheme.activeNav} border-transparent`
                              : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {getClassLabel(cls)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {siteConfig.studentId?.enabled !== false && (
                  <div className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${activeTheme.primarySoftBg} ${activeTheme.primaryBorder}`}>
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {L.autoStudentId}
                    </span>
                    <span className={`font-mono text-base font-bold tracking-widest ${activeTheme.primaryText}`}>
                      {generatedStudentId}
                    </span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || isSinglePhoneDuplicate}
                  className={`w-full py-3 rounded-xl text-white text-sm font-bold shadow-sm transition disabled:opacity-60 ${activeTheme.primaryBg}`}
                >
                  {loading ? L.wait : L.registerBtn}
                </button>

                {siteConfig.studentId?.enabled !== false && (
                  <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-800/40 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setShowIdNote((p) => !p)}
                      className="w-full px-3 py-2 flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Info className="w-3.5 h-3.5" />
                        {L.idNoteTitle}
                      </span>
                      {showIdNote ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    {showIdNote && (
                      <div className="px-3 pb-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 space-y-1 border-t border-slate-200/60 dark:border-white/5 pt-2">
                        <p>• <strong>{L.idNoteFirst2} ({L.cohortShort}):</strong> {siteConfig.studentId?.cohortCodeMode === 'GRADE_NUM' ? L.idNoteGradeDesc : L.idNoteYearDesc}</p>
                        <p>• <strong>{L.idNote3rd}</strong> {L.idNote3rdDesc}</p>
                        <p>• <strong>{L.idNote45}</strong> {(siteConfig.defaultCenters || []).map((c) => `${c.code}=${c.name}`).join(', ')}, {L.idNoteOther}</p>
                        {customCenterCodes.length > 0 && (
                          <p>• <strong>{L.idNoteCustomCenters}</strong> {customCenterCodes.map((c) => `${c.code}=${c.center}${c.institutes.length ? ` (${c.institutes.join(', ')})` : ''}`).join(', ')}</p>
                        )}
                        <p>• <strong>{L.idNoteLast4}</strong> {showNic ? L.idNoteNicLast4 : L.idNotePhoneLast4}</p>
                      </div>
                    )}
                  </div>
                )}
              </form>
            ) : (
              <form onSubmit={handleBulkImport} className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Col A: <strong>{L.colAName}</strong> · Col B: <strong>WhatsApp</strong>{showNic ? ' · Col C: NIC (Opt.)' : ''}
                  </p>
                  <button
                    type="button"
                    onClick={downloadSampleExcel}
                    className={`shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold hover:underline ${activeTheme.primaryText}`}
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    {L.template}
                  </button>
                </div>

                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setBulkDragOver(true);
                  }}
                  onDragLeave={() => setBulkDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setBulkDragOver(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) parseExcelFile(file);
                  }}
                  className={`flex flex-col items-center justify-center p-5 rounded-xl border-2 border-dashed cursor-pointer transition text-center ${
                    bulkDragOver
                      ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-500/10'
                      : 'border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-slate-800/40 hover:border-slate-400'
                  }`}
                >
                  <Upload className="w-6 h-6 text-slate-400 mb-2" />
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {bulkFileName || L.dropExcel}
                  </p>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={(e) => parseExcelFile(e.target.files?.[0])}
                  />
                </label>

                <div>
                  <label className={labelBase}>{L.commonPwLabel}</label>
                  <input
                    type="text"
                    required
                    value={bulkSettings.password}
                    onChange={(e) => setBulkSettings({ ...bulkSettings, password: e.target.value })}
                    className={inputBase}
                    placeholder={L.commonPwPlaceholder}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelBase}>{L.cohortLabel}</label>
                    <select
                      value={bulkSettings.alYear}
                      onChange={(e) => setBulkSettings({ ...bulkSettings, alYear: e.target.value })}
                      className={inputBase}
                    >
                      {uniqueYears.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelBase}>{L.centerLabel}</label>
                    <input
                      list="student-center-options"
                      type="text"
                      required
                      value={bulkSettings.center}
                      onChange={(e) => setBulkSettings({ ...bulkSettings, center: e.target.value })}
                      className={inputBase}
                      placeholder={uniqueCenters[0] || 'Online'}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelBase}>{L.classTypeLabel}</label>
                  <div className="flex flex-wrap gap-2">
                    {availableClassTypes.map((cls) => {
                      const active = bulkSettings.classTypes.includes(cls);
                      return (
                        <button
                          key={cls}
                          type="button"
                          onClick={() => toggleClassValue('bulk', cls)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                            active
                              ? `${activeTheme.activeNav} border-transparent`
                              : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {getClassLabel(cls)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {bulkPreviewRows.length > 0 && (
                  <div className="rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden">
                    <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
                      <span className="text-emerald-600 dark:text-emerald-400">{L.validLabel}: {bulkStats.valid}</span>
                      <span className="text-amber-600 dark:text-amber-400">{L.duplicateLabel}: {bulkStats.duplicate}</span>
                      <span className="text-rose-600 dark:text-rose-400">{L.errorLabel}: {bulkStats.invalid}</span>
                    </div>
                    <div className="max-h-44 overflow-y-auto custom-scrollbar divide-y divide-slate-100 dark:divide-white/5 text-[11px]">
                      {bulkPreviewRows.slice(0, 50).map((row) => (
                        <div key={row.idx} className="px-3 py-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                              {row.idx}. {row.name || L.emptyCell}
                            </p>
                            <p className="text-slate-400 font-mono truncate">{row.phone || '—'}</p>
                          </div>
                          {row.status === 'valid' ? (
                            <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold">
                              <CheckCircle2 className="w-3 h-3" /> OK
                            </span>
                          ) : (
                            <span className={`shrink-0 px-1.5 py-0.5 rounded font-semibold ${row.status === 'invalid' ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300' : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'}`}>
                              {row.reason}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {bulkProgress && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <span>{L.importingProgress} ({bulkProgress.done}/{bulkProgress.total})</span>
                      <span>✅ {bulkProgress.success} · ❌ {bulkProgress.failed}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-200"
                        style={{
                          width: `${Math.round((bulkProgress.done / Math.max(1, bulkProgress.total)) * 100)}%`,
                          backgroundColor: activeTheme.accentHex,
                        }}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || bulkStats.valid === 0}
                  className={`w-full py-3 rounded-xl text-white text-sm font-bold shadow-sm transition disabled:opacity-60 ${activeTheme.primaryBg}`}
                >
                  {loading
                    ? L.importing
                    : lang === 'en'
                    ? `Import ${bulkStats.valid} Valid Student(s)`
                    : `වලංගු සිසුන් ${bulkStats.valid} දෙනා ඇතුළත් කරන්න`}
                </button>
              </form>
            )}
          </div>
        </section>

        {/* Right: Student Directory */}
        <section className={`${cardBase} xl:col-span-8 flex flex-col xl:max-h-[calc(100dvh-11.5rem)] xl:overflow-hidden`}>
          {/* Toolbar */}
          <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-white/10 space-y-3 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {L.registeredStudents}
                </h2>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`}>
                  {filteredStudents.length}
                </span>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    viewMode === 'table'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <List className="w-3.5 h-3.5" /> Table
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('card')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    viewMode === 'card'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Cards
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
              <div className="sm:col-span-2 lg:col-span-4 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={L.searchPlaceholder}
                  className={`${inputBase} pl-9`}
                />
              </div>
              <select
                value={filterYear}
                onChange={(e) => setFilterYear(e.target.value)}
                className={`${inputBase} lg:col-span-2`}
              >
                <option value="All">{L.allCohorts}</option>
                {uniqueYears.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              <select
                value={filterCenter}
                onChange={(e) => setFilterCenter(e.target.value)}
                className={`${inputBase} lg:col-span-2`}
              >
                <option value="All">{L.allCenters}</option>
                {uniqueCenters.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={filterClass}
                onChange={(e) => setFilterClass(e.target.value)}
                className={`${inputBase} lg:col-span-2`}
              >
                <option value="All">{L.allClasses}</option>
                {availableClassTypes.map((c) => (
                  <option key={c} value={c}>{getClassLabel(c)}</option>
                ))}
              </select>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className={`${inputBase} lg:col-span-2`}
              >
                <option value="All">{L.allStatus}</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            {selectedIds.length > 0 && (
              <div className={`flex flex-wrap items-center justify-between gap-2 p-2.5 px-3.5 rounded-xl border ${activeTheme.primarySoftBg} ${activeTheme.primaryBorder}`}>
                <span className={`text-xs font-bold ${activeTheme.primaryText}`}>
                  {lang === 'en'
                    ? `${selectedIds.length} ${L.selectedCountSuffix}`
                    : `${L.studentsPrefix} ${selectedIds.length} ${L.selectedCountSuffix}`}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={bulkActionLoading}
                    onClick={() => runBulkAction('Active')}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition"
                  >
                    Activate
                  </button>
                  <button
                    type="button"
                    disabled={bulkActionLoading}
                    onClick={() => runBulkAction('Inactive')}
                    className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-semibold transition"
                  >
                    Deactivate
                  </button>
                  <button
                    type="button"
                    disabled={bulkActionLoading}
                    onClick={() => runBulkAction('Delete')}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold transition"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="px-2 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:underline"
                  >
                    {L.clear}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* List Body */}
          <div className="flex-1 overflow-auto custom-scrollbar">
            {isFetchingStudents ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
                ))}
              </div>
            ) : paginatedStudents.length === 0 ? (
              <div className="p-16 text-center text-slate-400">
                <Users className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p className="text-sm font-semibold">{L.noSearchResults}</p>
              </div>
            ) : viewMode === 'table' ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse min-w-[720px]">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 sticky top-0 z-10">
                    <tr>
                      <th className="py-3 pl-4 pr-2 w-10">
                        <input
                          type="checkbox"
                          checked={allPageSelected}
                          onChange={toggleSelectAllOnPage}
                          className="w-4 h-4 rounded accent-indigo-600 cursor-pointer"
                        />
                      </th>
                      <th className="py-3 px-3">{L.colStudent}</th>
                      <th className="py-3 px-3">ID</th>
                      <th className="py-3 px-3">{L.cohortShort} / {L.centerLabel}</th>
                      <th className="py-3 px-3">{L.colClasses}</th>
                      <th className="py-3 px-3">{L.colStatus}</th>
                      <th className="py-3 pl-3 pr-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {paginatedStudents.map((s) => {
                      const isInactive = s.status === 'Inactive';
                      return (
                        <tr
                          key={s._id}
                          className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition ${isInactive ? 'opacity-65' : ''}`}
                        >
                          <td className="py-3 pl-4 pr-2">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(s._id)}
                              onChange={() => toggleSelectOne(s._id)}
                              className="w-4 h-4 rounded accent-indigo-600 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-3">
                            <button
                              type="button"
                              onClick={() => openStudentProfile(s)}
                              className="text-left group"
                            >
                              <p className={`font-semibold group-hover:underline ${isInactive ? 'line-through text-slate-500' : 'text-slate-900 dark:text-white'}`}>
                                {s.name}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                {s.email}
                              </p>
                            </button>
                          </td>
                          <td className="py-3 px-3">
                            {s.studentId ? (
                              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-500/25">
                                #{s.studentId}
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">
                            <span className="font-semibold">{s.alYear}</span>
                            <span className="mx-1.5 text-slate-400">·</span>
                            <span>{s.center}</span>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex flex-wrap gap-1">
                              {(s.classTypes || []).map((cls, i) => (
                                <span
                                  key={i}
                                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`}
                                >
                                  {cls}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                                isInactive
                                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                                  : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              {isInactive ? 'Inactive' : 'Active'}
                            </span>
                          </td>
                          <td className="py-3 pl-3 pr-4">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => setIdCardStudent(s)}
                                title="ID Card & QR"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition"
                              >
                                <CreditCard className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(s)}
                                title="Edit"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleStudentStatus(s)}
                                title={isInactive ? 'Activate' : 'Deactivate'}
                                className={`p-1.5 rounded-lg transition ${
                                  isInactive
                                    ? 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10'
                                    : 'text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10'
                                }`}
                              >
                                <Power className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteStudent(s)}
                                title="Delete"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {paginatedStudents.map((s) => {
                  const isInactive = s.status === 'Inactive';
                  return (
                    <div
                      key={s._id}
                      className={`p-4 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col gap-3 ${isInactive ? 'opacity-65' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(s._id)}
                            onChange={() => toggleSelectOne(s._id)}
                            className="w-4 h-4 mt-1 rounded accent-indigo-600 cursor-pointer shrink-0"
                          />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => openStudentProfile(s)}
                              className={`text-sm font-bold text-left hover:underline truncate block ${isInactive ? 'line-through text-slate-500' : 'text-slate-900 dark:text-white'}`}
                            >
                              {s.name}
                            </button>
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                              {s.email}
                            </p>
                          </div>
                        </div>
                        {s.studentId && (
                          <span className="shrink-0 font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-500/25">
                            #{s.studentId}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700/70 font-semibold text-slate-700 dark:text-slate-200">
                          {s.alYear}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700/70 text-slate-700 dark:text-slate-200">
                          {s.center}
                        </span>
                        {(s.classTypes || []).map((cls, i) => (
                          <span
                            key={i}
                            className={`px-2 py-0.5 rounded font-semibold border ${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`}
                          >
                            {cls}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-200/60 dark:border-white/5">
                        <button type="button" onClick={() => setIdCardStudent(s)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition inline-flex items-center gap-1">
                          <CreditCard className="w-3.5 h-3.5" /> ID / QR
                        </button>
                        <button type="button" onClick={() => openEditModal(s)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition inline-flex items-center gap-1">
                          <Pencil className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button type="button" onClick={() => toggleStudentStatus(s)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition inline-flex items-center gap-1">
                          <Power className="w-3.5 h-3.5" /> {isInactive ? 'On' : 'Off'}
                        </button>
                        <button type="button" onClick={() => deleteStudent(s)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition inline-flex items-center gap-1">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pagination Footer */}
          {filteredStudents.length > PAGE_SIZE && (
            <div className="px-4 py-3 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-3 text-xs shrink-0">
              <span className="text-slate-500 dark:text-slate-400">
                {L.pageLabel} <strong>{safePage}</strong> / {totalPages} ({L.totalLabel} {filteredStudents.length})
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Edit Student Modal */}
      {isEditModalOpen && editStudentData && (
        <div
          className="fixed inset-0 z-[105] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsEditModalOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[90dvh] overflow-y-auto custom-scrollbar rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-2xl p-6 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Pencil className={`w-4 h-4 ${activeTheme.primaryText}`} />
                {L.editModalTitle}
              </h2>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className={labelBase}>{L.studentName}</label>
                <input
                  type="text"
                  required
                  value={editStudentData.name}
                  onChange={(e) => setEditStudentData({ ...editStudentData, name: e.target.value })}
                  className={inputBase}
                />
              </div>

              {showNic && (
                <div>
                  <label className={labelBase}>{L.nicLabel}</label>
                  <input
                    type="text"
                    value={editStudentData.nic}
                    onChange={(e) => setEditStudentData({ ...editStudentData, nic: e.target.value })}
                    className={inputBase}
                    placeholder="200712345678"
                  />
                </div>
              )}

              <div>
                <label className={labelBase}>{L.whatsappLabel}</label>
                <input
                  type="text"
                  required
                  value={editStudentData.email}
                  onChange={(e) => setEditStudentData({ ...editStudentData, email: e.target.value })}
                  className={inputBase}
                />
              </div>

              <div>
                <label className={labelBase}>{L.newPwLabel}</label>
                <input
                  type="text"
                  value={editStudentData.password}
                  onChange={(e) => setEditStudentData({ ...editStudentData, password: e.target.value })}
                  className={inputBase}
                  placeholder="••••••••"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelBase}>{L.cohortLabel}</label>
                  <select
                    value={editStudentData.alYear}
                    onChange={(e) => setEditStudentData({ ...editStudentData, alYear: e.target.value })}
                    className={inputBase}
                  >
                    {uniqueYears.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelBase}>{L.centerLabel}</label>
                  <input
                    list="student-center-options"
                    type="text"
                    required
                    value={editStudentData.center}
                    onChange={(e) => setEditStudentData({ ...editStudentData, center: e.target.value })}
                    className={inputBase}
                  />
                </div>
              </div>

              <div>
                <label className={labelBase}>{L.classTypeLabel}</label>
                <div className="flex flex-wrap gap-2">
                  {availableClassTypes.map((cls) => {
                    const active = editStudentData.classTypes.includes(cls);
                    return (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => toggleClassValue('edit', cls)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                          active
                            ? `${activeTheme.activeNav} border-transparent`
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {getClassLabel(cls)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {siteConfig.studentId?.enabled !== false && (
                <div className={`p-3 rounded-xl border flex items-center justify-between ${activeTheme.primarySoftBg} ${activeTheme.primaryBorder}`}>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{L.updatedStudentId}</span>
                  <span className={`font-mono text-base font-bold tracking-widest ${activeTheme.primaryText}`}>
                    {editPreviewId || '—'}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  {L.cancel}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className={`px-5 py-2.5 rounded-xl text-white text-sm font-bold transition disabled:opacity-60 ${activeTheme.primaryBg}`}
                >
                  {loading ? L.saving : L.updateBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Profile & Progress Modal */}
      {selectedStudent && !isEditModalOpen && (
        <div
          className="fixed inset-0 z-[105] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedStudent(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[90dvh] overflow-y-auto custom-scrollbar rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-2xl p-6 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-white/10 mb-5">
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold text-lg shrink-0"
                  style={{ backgroundColor: activeTheme.accentHex }}
                >
                  {(selectedStudent.name || 'S').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white truncate">
                    {selectedStudent.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                    {selectedStudent.studentId && (
                      <button
                        type="button"
                        onClick={() => handleCopyText(selectedStudent.studentId, 'Student ID')}
                        className="font-mono font-bold text-amber-600 dark:text-amber-400 inline-flex items-center gap-1 hover:underline"
                      >
                        #{selectedStudent.studentId} <Copy className="w-3 h-3" />
                      </button>
                    )}
                    <span>{selectedStudent.alYear}</span>
                    <span>· {selectedStudent.center}</span>
                    <span className="font-mono">· {selectedStudent.email}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2 mb-5">
              <a
                href={`https://wa.me/${formatWhatsAppPhone(selectedStudent.email)}?text=${encodeURIComponent(
                  lang === 'en'
                    ? `Hello ${selectedStudent.name}, this is a message from ${siteConfig.brandName} LMS.`
                    : `ආයුබෝවන් ${selectedStudent.name}, ${siteConfig.brandName} LMS පිළිබඳ දැනුම්දීමකි.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
              >
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
              </a>
              <button
                type="button"
                onClick={() => setIdCardStudent(selectedStudent)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
              >
                <Printer className="w-3.5 h-3.5" /> {L.printIdCard}
              </button>
              <button
                type="button"
                onClick={() => openEditModal(selectedStudent)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
              >
                <Pencil className="w-3.5 h-3.5" /> Edit
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-white/10">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">{L.progressTitle}</h3>
                {modalLoading ? (
                  <div className="h-52 flex items-center justify-center text-xs text-slate-400">Loading...</div>
                ) : studentMarks.length === 0 ? (
                  <div className="h-52 flex items-center justify-center text-xs text-slate-400">{L.noData}</div>
                ) : (
                  <div className="h-52">
                    <Line
                      data={chartData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false } },
                        scales: {
                          x: { ticks: { color: isDarkMode ? '#94a3b8' : '#64748b' }, grid: { display: false } },
                          y: {
                            min: 0,
                            max: 100,
                            ticks: { color: isDarkMode ? '#94a3b8' : '#64748b' },
                            grid: { color: isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)' },
                          },
                        },
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-white/10 flex flex-col max-h-[280px]">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                  {L.marksObtained} ({studentMarks.length})
                </h3>
                <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 pr-1">
                  {studentMarks.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-8">{L.noExamsTaken}</p>
                  ) : (
                    studentMarks.map((m) => (
                      <div
                        key={m._id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-white/5"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                            {m.paperName}
                          </p>
                          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                            {m.examType || 'Physical'}
                          </span>
                        </div>
                        <span className={`text-sm font-bold shrink-0 ${activeTheme.primaryText}`}>
                          {m.score}%
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable Student ID Card Preview Modal */}
      {idCardStudent && (
        <div
          className="fixed inset-0 z-[110] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIdCardStudent(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-2xl p-5 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rounded-2xl bg-slate-950 text-white overflow-hidden border border-white/10">
              <div className="p-4 text-center" style={{ backgroundColor: activeTheme.accentHex }}>
                <p className="font-bold text-base">{siteConfig.brandName}</p>
                <p className="text-[10px] uppercase tracking-widest opacity-90">Student ID Card</p>
              </div>
              <div className="p-5 text-center space-y-2">
                <p className="font-bold text-lg leading-tight">{idCardStudent.name}</p>
                <div className="inline-block px-4 py-1 rounded-lg bg-slate-900 border border-slate-700 font-mono text-base font-bold tracking-widest text-amber-400">
                  #{idCardStudent.studentId || 'PENDING'}
                </div>

                {/* Auto-Generated QR Code */}
                <div className="pt-1 flex justify-center">
                  <div ref={idCardQrRef} className="p-2.5 bg-white rounded-xl shadow-inner inline-block">
                    <QRCodeCanvas
                      value={String(idCardStudent.studentId || idCardStudent.email || '').trim()}
                      size={136}
                      level="H"
                      includeMargin={true}
                      bgColor="#ffffff"
                      fgColor="#0f172a"
                    />
                  </div>
                </div>

                <p className="text-xs text-slate-300 pt-1">
                  {idCardStudent.alYear} · {idCardStudent.center}
                </p>
                <p className="text-xs text-slate-400 font-mono">{idCardStudent.email}</p>
                <div className="flex flex-wrap justify-center gap-1 pt-1">
                  {(idCardStudent.classTypes || []).map((cls, i) => (
                    <span key={i} className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white/10 text-slate-200">
                      {cls}
                    </span>
                  ))}
                </div>
              </div>
              <div className="py-2 text-center text-[10px] text-slate-400 border-t border-white/10">
                {siteConfig.developer?.label} {siteConfig.developer?.name}
              </div>
            </div>

            <div className="flex items-center gap-2 mt-4">
              <button
                type="button"
                onClick={() => printStudentIdCard(idCardStudent)}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-white text-xs font-bold transition ${activeTheme.primaryBg}`}
              >
                <Printer className="w-4 h-4" /> Print ID
              </button>
              <button
                type="button"
                onClick={() => downloadStudentQr(idCardStudent)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
              >
                <Download className="w-4 h-4" /> Save QR
              </button>
              <button
                type="button"
                onClick={() => setIdCardStudent(null)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                {L.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminStudentsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 space-y-4">
          <div className="h-12 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="h-96 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        </div>
      }
    >
      <StudentsPageContent />
    </Suspense>
  );
}