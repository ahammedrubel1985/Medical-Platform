import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type Lang = "en" | "bn";

const T = {
  en: {
    home: "Home", findDoctor: "Find a Doctor", shop: "Shop",
    trackQueue: "Track Queue", forDoctors: "For Doctors",
    login: "Login", register: "Register", logout: "Logout",
    dashboard: "Dashboard", appointments: "Appointments",
    queue: "Queue", prescriptions: "Prescriptions",
    patients: "Patients", profile: "Profile", settings: "Settings",
    bookAppointment: "Book Appointment", viewDetails: "View Details",
    online: "Online", offline: "Offline", busy: "Busy", vacation: "Vacation",
    onBreak: "On Break", returnIn: "Return in",
    switchLang: "বাংলা",
    // Prescription
    patientInfo: "Patient Information",
    loadFromQueue: "Load from Queue",
    todayAppointments: "Today's Appointments",
    searchPatient: "Search patient...",
    name: "Name", age: "Age", phone: "Phone", gender: "Gender",
    vitals: "Vitals", chiefComplaint: "Chief Complaint",
    examination: "Examination", diagnosis: "Diagnosis",
    medicines: "Medicines", investigations: "Investigations",
    advice: "Advice", followUp: "Follow-up Date",
    notes: "Private Notes", savePrescription: "Save Prescription",
    newPrescription: "New Prescription", printSavePdf: "Print / Save PDF",
    serving: "Now Serving", waiting: "Waiting", next: "Next Patient",
    skip: "Skip", markSeen: "Mark Seen", recall: "Recall",
    queuePanel: "Queue Panel",
    // Subscription
    subFree: "Free (1–5 years BMDC)", sub500: "৳500 (6–10 years)", sub1000: "৳1000 (>10 years)",
  },
  bn: {
    home: "হোম", findDoctor: "ডাক্তার খুঁজুন", shop: "শপ",
    trackQueue: "কিউ ট্র্যাক", forDoctors: "ডাক্তারদের জন্য",
    login: "লগইন", register: "নিবন্ধন", logout: "লগআউট",
    dashboard: "ড্যাশবোর্ড", appointments: "অ্যাপয়েন্টমেন্ট",
    queue: "কিউ", prescriptions: "প্রেসক্রিপশন",
    patients: "রোগী", profile: "প্রোফাইল", settings: "সেটিংস",
    bookAppointment: "অ্যাপয়েন্টমেন্ট করুন", viewDetails: "বিস্তারিত দেখুন",
    online: "অনলাইন", offline: "অফলাইন", busy: "ব্যস্ত", vacation: "ছুটিতে",
    onBreak: "বিরতিতে", returnIn: "ফিরবেন",
    switchLang: "English",
    // Prescription
    patientInfo: "রোগীর তথ্য",
    loadFromQueue: "কিউ থেকে লোড করুন",
    todayAppointments: "আজকের অ্যাপয়েন্টমেন্ট",
    searchPatient: "রোগী খুঁজুন...",
    name: "নাম", age: "বয়স", phone: "ফোন", gender: "লিঙ্গ",
    vitals: "ভাইটালস", chiefComplaint: "মূল অভিযোগ",
    examination: "পরীক্ষা", diagnosis: "রোগ নির্ণয়",
    medicines: "ওষুধ", investigations: "পরীক্ষা-নিরীক্ষা",
    advice: "পরামর্শ", followUp: "ফলো-আপ তারিখ",
    notes: "প্রাইভেট নোট", savePrescription: "প্রেসক্রিপশন সেভ করুন",
    newPrescription: "নতুন প্রেসক্রিপশন", printSavePdf: "প্রিন্ট / PDF সেভ করুন",
    serving: "এখন দেখা হচ্ছে", waiting: "অপেক্ষারত", next: "পরবর্তী রোগী",
    skip: "বাদ দিন", markSeen: "দেখা হয়েছে", recall: "ডাকুন",
    queuePanel: "কিউ প্যানেল",
    subFree: "বিনামূল্যে (১–৫ বছর)", sub500: "৳৫০০ (৬–১০ বছর)", sub1000: "৳১০০০ (>১০ বছর)",
  }
} as const;

type TKey = keyof typeof T.en;

interface LangContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TKey) => string;
  isBn: boolean;
}

const LanguageContext = createContext<LangContextValue>({
  lang: "en", setLang: () => {}, t: (k) => k, isBn: false,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem("rxm_lang");
      if (saved === "bn" || saved === "en") return saved;
    } catch {}
    return "en";
  });

  // IP-based default: Bangladesh IP → Bangla, international → English.
  // Only applies when the user has not explicitly chosen a language yet.
  useEffect(() => {
    try {
      if (localStorage.getItem("rxm_lang")) return;
    } catch {}
    let cancelled = false;
    fetch(`${import.meta.env.BASE_URL}api/locations/detect`)
      .then((r) => r.json())
      .then((d: { country?: string; detected?: boolean }) => {
        if (cancelled) return;
        try {
          if (localStorage.getItem("rxm_lang")) return;
        } catch {}
        // Only switch to Bangla on a confirmed Bangladesh IP. Any undetected
        // or failed lookup falls back to English (international default).
        setLangState(d?.detected === true && d?.country === "BD" ? "bn" : "en");
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    try { localStorage.setItem("rxm_lang", l); } catch {}
  };

  const t = (key: TKey): string => T[lang][key] ?? T.en[key] ?? key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, isBn: lang === "bn" }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
export { T };
