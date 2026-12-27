"use client";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Sun,
  Moon,
  Languages,
  LogIn,
  ChevronLeft,
  ChevronRight,
  X,
  Eye,
  EyeOff,
  Phone,
  MapPin,
  Clock,
  Calendar,
  PlaySquare,
  BookOpen,
  Laptop,
  BarChart3,
  GraduationCap,
  CheckCircle2,
  MessageCircle,
  Sparkles,
  ExternalLink,
  AlertTriangle,
  KeyRound,
} from "lucide-react";
import { siteConfig, activeTheme } from "@/config/siteConfig";

const FALLBACK_COURSES = [
  {
    id: 1,
    alYear: "2027",
    title: "2027 REVISION",
    day: "සිකුරාදා",
    time: "පෙ.ව 8:00 - ප.ව 2:00",
    center: "සියෝන් වන් - මතුගම",
  },
  {
    id: 2,
    alYear: "2027",
    title: "2027 THEORY",
    day: "සෙනසුරාදා",
    time: "ප.ව 1:00 - ප.ව 5:00",
    center: "සියෝන් වන් - මතුගම",
  },
  {
    id: 3,
    alYear: "2027",
    title: "2027 PAPER CLASS",
    day: "Discussion: අඟහරුවාදා (පෙ.ව 8:00 - 12:00)",
    time: "Papers ලිවීම: අඟහ / බදාදා / බ්‍රහස් (12:00 - 5:00) | සිකුරාදා (8:00 - 5:00)",
    center: "සියෝන් වන් - මතුගම",
  },
  {
    id: 4,
    alYear: "2028",
    title: "2028 THEORY",
    day: "සෙනසුරාදා",
    time: "පෙ.ව 8:00 - පෙ.ව 11:00",
    center: "සියෝන් වන් - මතුගම",
  },
  {
    id: 5,
    alYear: "2029",
    title: "2029 THEORY",
    day: "බදාදා",
    time: "පෙ.ව 8:00 - පෙ.ව 10:30",
    center: "සියෝන් වන් - මතුගම",
    isHot: true,
  },
  {
    id: 6,
    alYear: "2029",
    title: "2029 THEORY",
    day: "සඳුදා",
    time: "පෙ.ව 8:00 - පෙ.ව 10:30",
    center: "සියොකෙම් - කළුතර",
    isHot: true,
  },
];

const SNOWFLAKES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 5.6 + (i % 3) * 2) % 100}%`,
  size: 4 + (i % 3) * 2,
  duration: `${9 + (i % 6) * 2}s`,
  delay: `-${(i * 1.4) % 10}s`,
  opacity: 0.25 + (i % 4) * 0.12,
}));

const TEXT = {
  si: {
    loginNav: "පද්ධතියට පිවිසෙන්න",
    waTooltip: "WhatsApp ඔස්සේ අමතන්න",
    slides: [
      {
        title: "භෞතික විද්‍යාව නිවැරදිව ග්‍රහණය කරගන්න",
        subtitle: `${siteConfig.brandName} — 2027, 2028 සහ 2029 A/L සිසුන් සඳහා Theory, Revision සහ Paper Classes.`,
        btnText: "වැඩි විස්තර සඳහා",
      },
      {
        title: "දිවයිනේ ඉහළම ප්‍රතිඵල",
        subtitle: "පසුගිය වසර වලදී විශිෂ්ටතම A සාමාර්ථ ලබාගත් අපගේ දරුවන්.",
        btnText: "ලියාපදිංචියට",
      },
      {
        title: "දරුවන් වෙනුවෙන් කැපවීම",
        subtitle: "Digital Worksheets සහ Online විභාග සමගින් පහසුවෙන් ඉගෙනගන්න.",
        btnText: "ගිණුමට පිවිසෙන්න",
      },
      {
        title: "2029 A/L නව පන්ති ආරම්භය",
        subtitle: "මතුගම සහ කළුතර නව Theory පන්ති සඳහා දැන්ම එක්වන්න.",
        btnText: "කාලසටහන බලන්න",
      },
    ],
    features: [
      { title: "HD වීඩියෝ පාඩම්", desc: "පාඩම් සහ Paper Discussions ඕනෑම වෙලාවක ආරක්ෂිතව නරඹන්න.", icon: PlaySquare },
      { title: "Digital නිබන්ධන", desc: "Theory, Revision Tutes සහ Marking Schemes ක්ෂණිකව Download කරගන්න.", icon: BookOpen },
      { title: "Online MCQ විභාග", desc: "කාලයට අනුව ප්‍රශ්න පත්‍ර ලියා එසැණින් ලකුණු සහ නිවැරදි පිළිතුරු බලන්න.", icon: Laptop },
      { title: "ප්‍රගති වාර්තා සහ Ranks", desc: "පන්තියේ ස්ථානය, වැඩිම ලකුණ සහ ඔබේ දියුණුව ප්‍රස්ථාර මගින් බලන්න.", icon: BarChart3 },
    ],
    scheduleTitle: "පන්ති කාලසටහන",
    scheduleSub: "ඔබේ A/L වර්ෂයට අදාළ පන්ති කාලසටහන තෝරා බලන්න",
    allBatches: "සියල්ල",
    callBtn: "අමතන්න",
    waRegBtn: "WhatsApp",
    lecturerBadge: "දේශකයා පිළිබඳව",
    loginTitle: "පද්ධතියට පිවිසුම",
    forgotTitle: "මුරපදය අමතකද?",
    loginSub: `${siteConfig.brandName} LMS — සිසුන් / කළමනාකරණය`,
    forgotSub: "ඔබගේ ලියාපදිංචි WhatsApp අංකය ඇතුළත් කරන්න.",
    idLabelLogin: "WhatsApp අංකය / Admin Email",
    idLabelForgot: "WhatsApp අංකය",
    idPlaceholder: "උදා: 0712345678",
    pwLabelLogin: "මුරපදය (Password)",
    pwLabelForgot: "නව මුරපදය (Optional)",
    pwPlaceholder: "මුරපදය ඇතුළත් කරන්න",
    confirmPwLabel: "මුරපදය තහවුරු කරන්න",
    confirmPwPlaceholder: "මුරපදය නැවත ඇතුළත් කරන්න",
    forgotLink: "මුරපදය අමතකද?",
    waitBtn: "රැඳී සිටින්න...",
    loginBtn: "ඇතුළු වන්න",
    sendAdminBtn: "Admin වෙත යවන්න",
    newRegPrompt: "නව ලියාපදිංචිය සඳහා අමතන්න:",
    hasAccountPrompt: "දැනටමත් ගිණුමක් තිබේද?",
    backToLogin: "ලොග් වන්න",
    contactTitle: "අපව සම්බන්ධ කරගන්න",
    footerDesc: "භෞතික විද්‍යාව සරලව සහ තර්කානුකූලව ඉගෙනගන්න. A/L සිසුන් සඳහාම වෙන්වූ ශ්‍රී ලංකාවේ ප්‍රමුඛතම මාර්ගගත වේදිකාව.",
  },
  en: {
    loginNav: "Sign In",
    waTooltip: "Chat on WhatsApp",
    slides: [
      {
        title: "Master A/L Physics the Right Way",
        subtitle: `${siteConfig.brandName} — Theory, Revision & Paper Classes for 2027, 2028 & 2029 A/L students.`,
        btnText: "Learn More",
      },
      {
        title: "Island-Leading Results",
        subtitle: "Empowering students to achieve top A-grade results year after year.",
        btnText: "Register Now",
      },
      {
        title: "Dedicated to Your Success",
        subtitle: "Learn smarter with Digital Worksheets, Video Lessons & Online Exams.",
        btnText: "Student Login",
      },
      {
        title: "2029 A/L New Batch Admissions",
        subtitle: "Now enrolling for 2029 Theory Classes in Mathugama & Kalutara .",
        btnText: "View Timetable",
      },
    ],
    features: [
      { title: "HD Video Lessons", desc: "Watch recorded Theory, Revision & Paper Discussions securely anytime.", icon: PlaySquare },
      { title: "Digital Tutorials", desc: "Instant access to PDF tutorials, past papers & marking schemes.", icon: BookOpen },
      { title: "Online MCQ Exams", desc: "Timed MCQ exams with instant grading and detailed answer reviews.", icon: Laptop },
      { title: "Live Progress & Ranks", desc: "Track your class rank, highest scores & performance charts.", icon: BarChart3 },
    ],
    scheduleTitle: "Class Timetable",
    scheduleSub: "Filter classes by your A/L examination batch",
    allBatches: "All",
    callBtn: "Call",
    waRegBtn: "WhatsApp",
    lecturerBadge: "About the Lecturer",
    loginTitle: "Portal Sign In",
    forgotTitle: "Forgot Password?",
    loginSub: `${siteConfig.brandName} LMS — Students & Staff`,
    forgotSub: "Enter your registered WhatsApp number to request a reset.",
    idLabelLogin: "WhatsApp Number / Admin Email",
    idLabelForgot: "WhatsApp Number",
    idPlaceholder: "e.g. 0712345678",
    pwLabelLogin: "Password",
    pwLabelForgot: "New Password (Optional)",
    pwPlaceholder: "Enter your password",
    confirmPwLabel: "Confirm Password",
    confirmPwPlaceholder: "Re-enter your password",
    forgotLink: "Forgot password?",
    waitBtn: "Please wait...",
    loginBtn: "Sign In",
    sendAdminBtn: "Send Request to Admin",
    newRegPrompt: "For new registrations, call:",
    hasAccountPrompt: "Already have an account?",
    backToLogin: "Sign In",
    contactTitle: "Contact Us",
    footerDesc: "Learn Physics logically and effectively. A modern online learning platform built for Sri Lankan A/L students.",
  },
};

export default function HomePage() {
  const router = useRouter();
  const allowSnow = siteConfig.features?.enableSnowEffect === true;

  const [isDarkMode, setIsDarkMode] = useState(siteConfig.theme?.defaultMode === "dark");
  const [lang, setLang] = useState(siteConfig.theme?.defaultLanguage === "en" ? "en" : "si");
  const [heroView, setHeroView] = useState("carousel");

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const [courses, setCourses] = useState(FALLBACK_COURSES);
  const [selectedBatch, setSelectedBatch] = useState("All");
  const [imgError, setImgError] = useState(false);

  const L = TEXT[lang === "en" ? "en" : "si"];

  const contactPhone = siteConfig.contact?.phoneRaw || "0714620408";
  const contactDisplay = siteConfig.contact?.phoneDisplay || "071 462 0408";
  const waNumber = siteConfig.contact?.whatsappNumber || "94714620408";

  const teacher = siteConfig.teacherProfile || {};
  const teacherName = lang === "en" ? teacher.nameEn || siteConfig.teacherName : teacher.nameSi || siteConfig.teacherName;
  const teacherBio = lang === "en" ? teacher.bioEn || siteConfig.tagline : teacher.bioSi || siteConfig.tagline;
  const teacherHighlights = lang === "en" ? teacher.highlightsEn || [] : teacher.highlightsSi || [];
  const teacherImage = teacher.image || "/teacher.jpg";

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      setIsDarkMode(savedTheme === "dark");
    }

    const savedLang = localStorage.getItem("studentLang");
    if (savedLang === "si" || savedLang === "en") {
      setLang(savedLang);
    } else {
      fetch("/api/settings", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.defaultLanguage === "en" || data?.defaultLanguage === "si") {
            setLang(data.defaultLanguage);
          }
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
  }, [isDarkMode]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const toggleTheme = () => {
    const next = !isDarkMode;
    setIsDarkMode(next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };

  const toggleLang = () => {
    const next = lang === "si" ? "en" : "si";
    setLang(next);
    localStorage.setItem("studentLang", next);
  };

  // Database (/api/classes) එකෙන් Landing Page පන්ති ලබාගැනීම
  const fetchHomeClasses = useCallback(async () => {
    try {
      const res = await fetch("/api/classes", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json().catch(() => ({}));
      if (Array.isArray(data.classes) && data.classes.length > 0) {
        const visible = data.classes.filter((c) => c.showOnHome !== false);
        if (visible.length > 0) {
          setCourses(
            visible.map((c) => ({
              id: c._id,
              alYear: String(c.alYear || "").trim(),
              title: c.title || `${c.alYear} ${c.classType}`,
              day: c.day || "වේලාව පසුව දැනුම් දේ",
              time: c.time || "",
              center: c.institute ? `${c.institute} - ${c.center}` : c.center,
              note: c.note || "",
              isHot: Boolean(c.isHot),
            }))
          );
        }
      }
    } catch (err) {
      console.error("Home classes fetch warning:", err);
    }
  }, []);
// Database එකෙන් Landing Page පන්ති load කිරීම දැනට නවතා ඇත
  // useEffect(() => {
  //   fetchHomeClasses();
  // }, [fetchHomeClasses]);

  const availableBatches = useMemo(() => {
    const yrs = [...new Set(courses.map((c) => c.alYear).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
    return ["All", ...yrs];
  }, [courses]);

  const filteredCourses = useMemo(
    () => (selectedBatch === "All" ? courses : courses.filter((c) => c.alYear === selectedBatch)),
    [courses, selectedBatch]
  );

  const changeViewAndScrollTop = useCallback((view) => {
    setHeroView(view);
    setError("");
    setSuccessMsg("");
    setLoading(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const slides = useMemo(
    () => [
      {
        id: 1,
        ...L.slides[0],
        action: () => (window.location.href = `tel:${contactPhone}`),
        image: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?q=80&w=1920&auto=format&fit=crop",
      },
      {
        id: 2,
        ...L.slides[1],
        action: () => {
          document.getElementById("courses")?.scrollIntoView({ behavior: "smooth" });
        },
        image: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=1920&auto=format&fit=crop",
      },
      {
        id: 3,
        ...L.slides[2],
        action: () => changeViewAndScrollTop("login"),
        image: "https://images.unsplash.com/photo-1516321497487-e288fb19713f?q=80&w=1920&auto=format&fit=crop",
      },
      {
        id: 4,
        ...L.slides[3],
        action: () => {
          setSelectedBatch("2029");
          document.getElementById("courses")?.scrollIntoView({ behavior: "smooth" });
        },
        image: "https://images.unsplash.com/photo-1532094349884-543bc11b234d?q=80&w=1920&auto=format&fit=crop",
      },

    ],
    [L.slides, contactPhone, changeViewAndScrollTop]
  );

  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    if (heroView !== "carousel") return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
    }, 5500);
    return () => clearInterval(timer);
  }, [slides.length, heroView]);

  const nextSlide = () => setCurrentSlide((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
  const prevSlide = () => setCurrentSlide((prev) => (prev === 0 ? slides.length - 1 : prev - 1));

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccessMsg("");

    if (heroView === "login") {
      try {
        const res = await fetch("/api/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: phone.trim(), password }),
        });
        const data = await res.json().catch(() => ({}));

        if (res.ok) {
          if (data.role === "Admin" || data.role === "Editor") {
            localStorage.setItem("isAdminLoggedIn", "true");
            localStorage.setItem("adminRole", data.role);
            router.replace("/admin");
            router.refresh();
          } else {
            localStorage.setItem("user", JSON.stringify(data.user));
            router.push("/dashboard");
          }
        } else {
          setError(data.message || "ලොග් වීමේදී දෝෂයක් මතු විය.");
        }
      } catch {
        setError("තාක්ෂණික දෝෂයකි. කරුණාකර නැවත උත්සාහ කරන්න.");
      } finally {
        setLoading(false);
      }
    } else if (heroView === "forgotPassword") {
      if (password !== confirmPassword) {
        setError("මුරපදයන් එකිනෙකට නොගැලපේ.");
        setLoading(false);
        return;
      }
      try {
        const res = await fetch("/api/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: phone.trim() }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          setSuccessMsg(
            data.message ||
              "ඉල්ලීම සාර්ථකව Admin වෙත යොමු කරන ලදී. අනුමත වූ පසු ඔබට WhatsApp පණිවිඩයක් ලැබෙනු ඇත."
          );
          setPhone("");
          setPassword("");
          setConfirmPassword("");
        } else {
          setError(data.message || "ඉල්ලීම යොමු කිරීමේදී දෝෂයක් මතු විය.");
        }
      } catch {
        setError("තාක්ෂණික දෝෂයකි. නැවත උත්සාහ කරන්න.");
      } finally {
        setLoading(false);
      }
    }
  };

  const cardBase = "rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-sm";
  const inputBase = `w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/80 px-4 py-3 text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:ring-2 transition ${activeTheme.ringFocus}`;

  return (
    <div className="font-sans flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300">
      {/* Optional Snow Effect */}
      {allowSnow && (
        <>
          <style>{`
            @keyframes home-snowfall {
              0% { transform: translateY(-10vh) translateX(0px); }
              50% { transform: translateY(50vh) translateX(16px); }
              100% { transform: translateY(105vh) translateX(-10px); }
            }
            .home-snowflake {
              position: absolute;
              top: -10px;
              border-radius: 9999px;
              animation-name: home-snowfall;
              animation-timing-function: linear;
              animation-iteration-count: infinite;
              will-change: transform;
            }
          `}</style>
          <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
            {SNOWFLAKES.map((flake) => (
              <span
                key={flake.id}
                className="home-snowflake bg-indigo-400/40 dark:bg-white/60"
                style={{
                  left: flake.left,
                  width: `${flake.size}px`,
                  height: `${flake.size}px`,
                  opacity: flake.opacity,
                  animationDuration: flake.duration,
                  animationDelay: flake.delay,
                }}
              />
            ))}
          </div>
        </>
      )}

      {/* Floating WhatsApp Button */}
      <a
        href={`https://wa.me/${waNumber}`}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 bg-[#25D366] text-white p-3.5 rounded-full shadow-xl hover:scale-105 hover:shadow-green-500/40 transition flex items-center justify-center group"
        title={L.waTooltip}
      >
        <MessageCircle className="w-6 h-6 fill-white" />
        <span className="absolute right-full mr-3 bg-white dark:bg-slate-900 text-slate-800 dark:text-white border border-slate-200 dark:border-white/10 text-xs font-bold py-2 px-3.5 rounded-xl shadow-lg opacity-0 group-hover:opacity-100 pointer-events-none transition whitespace-nowrap">
          {L.waTooltip}
        </span>
      </a>

      {/* Glass Header */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => changeViewAndScrollTop("carousel")}
            className="flex items-center gap-3 text-left group"
          >
            {siteConfig.brandLogo ? (
              <img
                src={siteConfig.brandLogo}
                alt={siteConfig.brandName}
                className="w-9 h-9 rounded-xl object-contain bg-white p-0.5 border border-slate-200 dark:border-white/10 shadow-sm"
              />
            ) : (
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-black text-xs tracking-wider shadow-sm group-hover:scale-105 transition"
                style={{ backgroundColor: activeTheme.accentHex }}
              >
                {siteConfig.brandShortCode}
              </div>
            )}
            <span className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {siteConfig.brandName}
            </span>
          </button>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={toggleLang}
              title="Switch Language"
              className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-xs font-bold"
            >
              <Languages className="w-3.5 h-3.5 opacity-75" />
              <span>{lang === "si" ? "EN" : "සිං"}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/70 flex items-center justify-center text-slate-600 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              aria-label="Toggle theme"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => changeViewAndScrollTop("login")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:opacity-95 ${activeTheme.primaryBg}`}
            >
              <LogIn className="w-4 h-4" />
              <span>{L.loginNav}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-grow">
        {/* Hero Carousel */}
        {heroView === "carousel" && (
          <section className="relative h-[460px] w-full overflow-hidden md:h-[580px]">
            <div
              className="flex h-full transition-transform duration-700 ease-in-out"
              style={{ transform: `translateX(-${currentSlide * 100}%)` }}
            >
              {slides.map((slide) => (
                <div
                  key={slide.id}
                  className="relative flex h-full w-full flex-shrink-0 items-center justify-center px-6 text-center text-white"
                >
                  <img src={slide.image} alt={slide.title} className="absolute inset-0 h-full w-full object-cover z-0" />
                  <div className="absolute inset-0 z-0 bg-gradient-to-b from-slate-950/75 via-slate-950/65 to-slate-950/85" />
                  <div className="relative z-10 max-w-3xl">
                    <h1 className="mb-4 text-3xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl drop-shadow-xl">
                      {slide.title}
                    </h1>
                    <p className="mb-8 text-sm sm:text-lg text-slate-200 font-medium drop-shadow">
                      {slide.subtitle}
                    </p>
                    <button
                      type="button"
                      onClick={slide.action}
                      className={`inline-flex items-center gap-2 rounded-2xl px-8 py-3.5 text-sm sm:text-base font-bold text-white shadow-xl transition hover:-translate-y-0.5 ${activeTheme.primaryBg}`}
                    >
                      {slide.btnText}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={prevSlide}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-xl bg-black/30 p-2.5 text-white backdrop-blur-md hover:bg-black/50 border border-white/15 md:left-6 z-20 transition"
              aria-label="Previous slide"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl bg-black/30 p-2.5 text-white backdrop-blur-md hover:bg-black/50 border border-white/15 md:right-6 z-20 transition"
              aria-label="Next slide"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-2 z-20">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentSlide(idx)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    currentSlide === idx ? "w-8 bg-white" : "w-2 bg-white/45 hover:bg-white/75"
                  }`}
                  aria-label={`Slide ${idx + 1}`}
                />
              ))}
            </div>
          </section>
        )}

        {/* Unified Login / Forgot Password */}
        {(heroView === "login" || heroView === "forgotPassword") && (
          <section className="flex min-h-[540px] items-center justify-center py-12 px-4 bg-slate-100/70 dark:bg-slate-950">
            <div className={`${cardBase} w-full max-w-md p-7 sm:p-9 shadow-xl animate-fade-in`}>
              <div className="mb-6 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                    {heroView === "login" ? (
                      <LogIn className={`w-5 h-5 ${activeTheme.primaryText}`} />
                    ) : (
                      <KeyRound className="w-5 h-5 text-amber-500" />
                    )}
                    {heroView === "login" ? L.loginTitle : L.forgotTitle}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {heroView === "login" ? L.loginSub : L.forgotSub}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => changeViewAndScrollTop("carousel")}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-rose-500 transition"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {error && (
                <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-500/10 p-3.5 text-xs sm:text-sm font-semibold text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              {successMsg && (
                <div className="mb-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 p-3.5 text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {heroView === "login" ? L.idLabelLogin : L.idLabelForgot}
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={L.idPlaceholder}
                    className={inputBase}
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {heroView === "forgotPassword" ? L.pwLabelForgot : L.pwLabelLogin}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={L.pwPlaceholder}
                      className={`${inputBase} pr-11`}
                      required={heroView === "login"}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {heroView === "forgotPassword" && (
                  <div className="animate-fade-in">
                    <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                      {L.confirmPwLabel}
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder={L.confirmPwPlaceholder}
                        className={`${inputBase} pr-11`}
                        required={Boolean(password)}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {heroView === "login" && (
                  <div className="text-right">
                    <button
                      type="button"
                      onClick={() => changeViewAndScrollTop("forgotPassword")}
                      className={`text-xs font-bold hover:underline ${activeTheme.primaryText}`}
                    >
                      {L.forgotLink}
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full rounded-xl px-4 py-3 text-sm font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-60 ${activeTheme.primaryBg}`}
                >
                  {loading ? L.waitBtn : heroView === "login" ? L.loginBtn : L.sendAdminBtn}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-200/80 dark:border-white/10 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
                {heroView === "login" ? (
                  <p>
                    {L.newRegPrompt}
                    <br />
                    <a
                      href={`tel:${contactPhone}`}
                      className={`inline-block mt-1 text-sm font-bold hover:underline ${activeTheme.primaryText}`}
                    >
                      {contactDisplay}
                    </a>
                  </p>
                ) : (
                  <p>
                    {L.hasAccountPrompt}{" "}
                    <button
                      type="button"
                      onClick={() => changeViewAndScrollTop("login")}
                      className={`font-bold hover:underline ${activeTheme.primaryText}`}
                    >
                      {L.backToLogin}
                    </button>
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* 4-Card LMS Features Strip */}
        <section className="py-12 px-4 sm:px-6 border-b border-slate-200/70 dark:border-white/5">
          <div className="mx-auto max-w-7xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {L.features.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div key={idx} className={`${cardBase} p-5 hover:shadow-md transition`}>
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-3.5 ${activeTheme.primarySoftBg} ${activeTheme.primaryText}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">{feat.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Dynamic Class Schedule with Batch Filter */}
        <section id="courses" className="py-16 px-4 sm:px-6">
          <div className="mx-auto max-w-7xl">
            <div className="mb-8 text-center">
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                {L.scheduleTitle}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">{L.scheduleSub}</p>

              {availableBatches.length > 2 && (
                <div className="mt-6 inline-flex flex-wrap justify-center gap-2 p-1.5 rounded-2xl bg-slate-200/60 dark:bg-slate-900 border border-slate-200 dark:border-white/10">
                  {availableBatches.map((batch) => {
                    const active = selectedBatch === batch;
                    return (
                      <button
                        key={batch}
                        type="button"
                        onClick={() => setSelectedBatch(batch)}
                        className={`px-4 py-1.5 rounded-xl text-xs font-bold transition ${
                          active
                            ? activeTheme.activeNav
                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        {batch === "All" ? L.allBatches : batch}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {filteredCourses.map((course) => {
                const waText = encodeURIComponent(
                  lang === "en"
                    ? `Hello, I would like to register for the ${course.title} class at ${course.center}.`
                    : `ආයුබෝවන්, ${course.title} (${course.center}) පන්තියට ලියාපදිංචි වීමට විස්තර අවශ්‍යයි.`
                );
                return (
                  <div
                    key={course.id}
                    className={`${cardBase} overflow-hidden flex flex-col hover:shadow-lg hover:-translate-y-1 transition-all`}
                  >
                    <div className="relative p-5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-2">
                      <h3 className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
                        {course.title}
                      </h3>
                      {course.isHot && (
                        <span className="rounded-full bg-rose-500 px-2.5 py-0.5 text-[10px] font-bold text-white shrink-0">
                          NEW
                        </span>
                      )}
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                      <div className="space-y-2.5 text-sm">
                        <p className={`font-bold flex items-center gap-2 ${activeTheme.primaryText}`}>
                          <Calendar className="w-4 h-4 shrink-0" />
                          <span>{course.day}</span>
                        </p>
                        {course.time && (
                          <p className="text-slate-600 dark:text-slate-300 font-medium flex items-center gap-2">
                            <Clock className="w-4 h-4 shrink-0 text-slate-400" />
                            <span>{course.time}</span>
                          </p>
                        )}
                        <p className="text-slate-800 dark:text-slate-100 font-semibold flex items-center gap-2">
                          <MapPin className="w-4 h-4 shrink-0 text-rose-500" />
                          <span>{course.center}</span>
                        </p>
                        {course.note && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">{course.note}</p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 pt-4 border-t border-slate-200/70 dark:border-white/10">
                        <a
                          href={`tel:${contactPhone}`}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold text-white shadow-sm transition ${activeTheme.primaryBg}`}
                        >
                          <Phone className="w-3.5 h-3.5" /> {L.callBtn}
                        </a>
                        <a
                          href={`https://wa.me/${waNumber}?text=${waText}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> {L.waRegBtn}
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Lecturer Profile Highlight */}
        <section className="py-14 px-4 sm:px-6 bg-slate-100/70 dark:bg-slate-900/40 border-t border-slate-200/70 dark:border-white/5">
          <div className="mx-auto max-w-5xl">
            <div className={`${cardBase} p-6 sm:p-10 flex flex-col md:flex-row items-center gap-8`}>
              <div className="shrink-0">
                <div className="w-44 h-44 sm:w-52 sm:h-52 rounded-3xl overflow-hidden border-4 border-white dark:border-slate-800 shadow-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center">
                  {!imgError ? (
                    <img
                      src={teacherImage}
                      alt={teacherName}
                      onError={() => setImgError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-4xl font-black text-slate-400">
                      {(teacherName || "T").charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex-1 text-center md:text-left space-y-3">
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`}>
                  <Sparkles className="w-3.5 h-3.5" />
                  {L.lecturerBadge}
                </span>

                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                  {teacherName}
                </h2>

                {teacher.qualification && (
                  <p className={`text-sm font-bold flex items-center justify-center md:justify-start gap-1.5 ${activeTheme.primaryText}`}>
                    <GraduationCap className="w-4 h-4 shrink-0" />
                    <span>{teacher.qualification}</span>
                  </p>
                )}

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {teacherBio}
                </p>

                {teacherHighlights.length > 0 && (
                  <div className="flex flex-wrap justify-center md:justify-start gap-2 pt-2">
                    {teacherHighlights.map((item, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-white/10"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        {item}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 px-4 py-12 sm:px-6">
        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-2 md:gap-16">
          <div>
            <div className="flex items-center gap-3 mb-4">
              {siteConfig.brandLogo ? (
                <img
                  src={siteConfig.brandLogo}
                  alt={siteConfig.brandName}
                  className="w-9 h-9 rounded-xl object-contain bg-white p-0.5"
                />
              ) : (
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-black text-xs"
                  style={{ backgroundColor: activeTheme.accentHex }}
                >
                  {siteConfig.brandShortCode}
                </div>
              )}
              <h3 className="text-xl font-extrabold text-white tracking-tight">
                {siteConfig.brandName}
              </h3>
            </div>
            <p className="text-sm font-bold text-white">{teacherName}</p>
            {teacher.qualification && (
              <p className="text-xs text-slate-400 mt-0.5">{teacher.qualification}</p>
            )}
            <p className="text-xs text-slate-400 mt-3 max-w-md leading-relaxed">
              {L.footerDesc}
            </p>
          </div>

          <div>
            <h4 className="mb-4 text-base font-bold text-white">{L.contactTitle}</h4>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <a href={`tel:${contactPhone}`} className="hover:text-white transition font-medium">
                  {contactDisplay} (Call / WhatsApp)
                </a>
              </li>
              <li className="flex flex-wrap items-center gap-2.5 pt-2">
                {siteConfig.contact?.facebookUrl && (
                  <a href={siteConfig.contact.facebookUrl} target="_blank" rel="noopener noreferrer" className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-blue-600/20 text-xs font-semibold text-slate-300 hover:text-blue-400 border border-slate-800 transition">
                    Facebook
                  </a>
                )}
                {siteConfig.contact?.youtubeUrl && (
                  <a href={siteConfig.contact.youtubeUrl} target="_blank" rel="noopener noreferrer" className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-red-600/20 text-xs font-semibold text-slate-300 hover:text-red-400 border border-slate-800 transition">
                    YouTube
                  </a>
                )}
                {siteConfig.contact?.tiktokUrl && (
                  <a href={siteConfig.contact.tiktokUrl} target="_blank" rel="noopener noreferrer" className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-pink-600/20 text-xs font-semibold text-slate-300 hover:text-pink-400 border border-slate-800 transition">
                    TikTok
                  </a>
                )}
              </li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-7xl border-t border-slate-800 pt-6 text-center text-xs text-slate-500">
          &copy; {new Date().getFullYear()} {siteConfig.brandName}. All rights reserved.
          <span className="mx-2">·</span>
          <span className="font-medium text-slate-400">
            {siteConfig.developer?.label || "Designed and developed by"}{" "}
            <a
              href={siteConfig.developer?.url || "https://esip.lk"}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-slate-200 hover:text-white inline-flex items-center gap-1 transition"
            >
              {siteConfig.developer?.name || "esip.lk"}
              <ExternalLink className="w-3 h-3" />
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}