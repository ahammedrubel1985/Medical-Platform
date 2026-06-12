import { useState, useRef, useEffect } from "react";
import {
  useCreatePrescription, useListMedicines, useGetDoctorProfile,
  useListAppointments, useListQueue, useCallNextPatient, useSkipPatient,
  useMarkPatientSeen, useRecallPatient, useServeQueueEntry
} from "@workspace/api-client-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus, Trash2, Search, Printer, CheckCircle2, User, Stethoscope,
  Activity, FlaskConical, ClipboardList, Calendar, FileText, ChevronDown, ChevronUp,
  Users, X, ChevronRight, SkipForward, RotateCcw, UserCheck, LayoutList, Camera, ImagePlus
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";

const MEAL_TIMINGS = [
  "Once daily", "Twice daily", "Three times daily", "Four times daily",
  "Every 8 hours", "Every 12 hours", "Before meals", "After meals",
  "With meals", "At bedtime", "On empty stomach", "As needed"
];
const MEAL_TIMINGS_BN: Record<string, string> = {
  "Once daily": "দিনে ১ বার", "Twice daily": "দিনে ২ বার",
  "Three times daily": "দিনে ৩ বার", "Four times daily": "দিনে ৪ বার",
  "Every 8 hours": "প্রতি ৮ ঘণ্টায়", "Every 12 hours": "প্রতি ১২ ঘণ্টায়",
  "Before meals": "খাওয়ার আগে", "After meals": "খাওয়ার পরে",
  "With meals": "খাওয়ার সাথে", "At bedtime": "শোওয়ার আগে",
  "On empty stomach": "খালি পেটে", "As needed": "প্রয়োজন মতো",
};
const BANGLA_EXTRA_TIMINGS = [
  "সকালে ১টি", "রাতে ১টি", "সকাল + রাতে ১টি করে",
  "সকাল + দুপুর + রাতে ১টি করে", "খালি পেটে সকালে",
];
const DURATIONS = [
  "1 day", "2 days", "3 days", "5 days", "7 days", "10 days",
  "14 days", "1 month", "2 months", "3 months", "Ongoing", "Until finished"
];
const DURATIONS_BN: Record<string, string> = {
  "1 day": "১ দিন", "2 days": "২ দিন", "3 days": "৩ দিন", "5 days": "৫ দিন",
  "7 days": "৭ দিন", "10 days": "১০ দিন", "14 days": "১৪ দিন",
  "1 month": "১ মাস", "2 months": "২ মাস", "3 months": "৩ মাস",
  "Ongoing": "চলমান", "Until finished": "শেষ না হওয়া পর্যন্ত",
};
const COMMON_INVESTIGATIONS = [
  "CBC (Complete Blood Count)", "Urine R/E", "Blood glucose (fasting)", "Blood glucose (random)",
  "HbA1c", "Lipid profile", "Liver function test (LFT)", "Kidney function test (KFT)",
  "Serum creatinine", "ECG", "Chest X-ray (PA view)", "Echocardiography",
  "Thyroid function test (TSH)", "Serum uric acid", "Stool R/E", "Blood culture",
  "Urine culture", "USG abdomen", "CT scan", "MRI", "Serum electrolytes",
];
const COMMON_ADVICE = [
  "Take plenty of fluids (8-10 glasses of water daily)",
  "Complete bed rest for 2-3 days",
  "Light diet — avoid spicy and oily foods",
  "Avoid cold water and cold drinks",
  "Regular moderate exercise (30 min walking daily)",
  "Low salt diet",
  "Low sugar diet",
  "Avoid smoking and alcohol",
  "Take medicines on time without skipping",
  "Monitor blood pressure daily",
  "Monitor blood glucose daily",
  "Follow up if symptoms worsen",
];
const COMMON_ADVICE_BN = [
  "প্রচুর পানি পান করুন (দিনে ৮-১০ গ্লাস)",
  "২-৩ দিন সম্পূর্ণ বিশ্রাম নিন",
  "হালকা খাবার খান, মশলাদার ও তেলযুক্ত খাবার এড়িয়ে চলুন",
  "ঠান্ডা পানি ও ঠান্ডা পানীয় এড়িয়ে চলুন",
  "নিয়মিত হাঁটুন (প্রতিদিন ৩০ মিনিট)",
  "লবণ কম খান",
  "চিনি কম খান",
  "ধূমপান ও মদ্যপান থেকে বিরত থাকুন",
  "ওষুধ সময়মতো খান, বাদ দেবেন না",
  "প্রতিদিন রক্তচাপ মাপুন",
  "প্রতিদিন রক্তের শর্করা মাপুন",
  "অবস্থার অবনতি হলে পুনরায় আসুন",
];

interface MedicineRow {
  id: string;
  brandName: string;
  genericName: string;
  strength: string;
  dosageForm: string;
  dose: string;
  mealTiming: string;
  duration: string;
  instruction: string;
}

interface VitalsState {
  bp: string; pulse: string; temp: string; spo2: string;
  rr: string; weight: string; height: string;
}

export default function NewPrescriptionPage() {
  const { toast } = useToast();
  const createPrescription = useCreatePrescription();
  const { data: doctorProfile } = useGetDoctorProfile();

  const [patient, setPatient] = useState({
    name: "", age: "", gender: "Male", phone: "",
    chiefComplaint: "", examination: "", diagnosis: "", notes: "",
  });

  const [vitals, setVitals] = useState<VitalsState>({
    bp: "", pulse: "", temp: "", spo2: "", rr: "", weight: "", height: "",
  });

  const [medicines, setMedicines] = useState<MedicineRow[]>([{
    id: crypto.randomUUID(), brandName: "", genericName: "", strength: "", dosageForm: "",
    dose: "", mealTiming: "Twice daily", duration: "7 days", instruction: "",
  }]);

  const [selectedInvestigations, setSelectedInvestigations] = useState<string[]>([]);
  const [customInvestigation, setCustomInvestigation] = useState("");
  const [selectedAdvice, setSelectedAdvice] = useState<string[]>([]);
  const [customAdvice, setCustomAdvice] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [success, setSuccess] = useState(false);
  const [savedPrescription, setSavedPrescription] = useState<any>(null);
  const [showVitals, setShowVitals] = useState(true);
  const [showPatientSearch, setShowPatientSearch] = useState(false);
  const [showQueueFloat, setShowQueueFloat] = useState(false);
  const [patientImageUrl, setPatientImageUrl] = useState<string | null>(null);
  const [patientSearch, setPatientSearch] = useState("");
  const patientImageRef = useRef<HTMLInputElement>(null);
  const serveMut = useServeQueueEntry();
  const { isBn } = useLanguage();
  const today = new Date().toISOString().split("T")[0];
  const { data: queueData, refetch: refetchQueue } = useListQueue(
    { doctorId: doctorProfile?.id ?? 0, date: today }
  );
  const { data: apptData } = useListAppointments({ date: today, limit: 20 });
  const callNextMut = useCallNextPatient();
  const skipMut = useSkipPatient();
  const markSeenMut = useMarkPatientSeen();
  const recallMut = useRecallPatient();

  // Auto-load from URL params (?phone=01XXX&name=John)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const phone = params.get("phone");
    const name = params.get("name");
    if (phone || name) {
      setPatient(p => ({ ...p, phone: phone || p.phone, name: name || p.name }));
      setShowPatientSearch(true);
    }
  }, []);

  const queueServing = queueData?.serving?.[0] ?? null;
  const queueWaiting = queueData?.waiting ?? [];
  const queueAll = [...(queueData?.serving ?? []), ...(queueData?.waiting ?? [])];
  const todayAppts = apptData?.appointments ?? [];

  const handlePatientImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPatientImageUrl(reader.result as string);
    reader.readAsDataURL(file);
  };

  const loadFromQueueEntry = async (entry: (typeof queueAll)[0]) => {
    setPatient(p => ({ ...p, name: entry.patientName || p.name, phone: entry.patientPhone || p.phone }));
    setShowPatientSearch(false);
    setPatientSearch("");
    let servedMsg = "";
    if (entry.status === "waiting") {
      try {
        await serveMut.mutateAsync({ id: entry.id });
        refetchQueue();
        servedMsg = " — set as Now Serving";
      } catch { /* silent */ }
    }
    toast({ title: `Loaded: ${entry.patientName}${servedMsg}` });
  };

  const loadFromAppt = (appt: (typeof todayAppts)[0]) => {
    setPatient(p => ({ ...p, name: appt.patientName || p.name, phone: appt.patientPhone || p.phone }));
    setShowPatientSearch(false);
    setPatientSearch("");
    toast({ title: `Loaded: ${appt.patientName}` });
  };

  const filteredQueue = patientSearch.trim()
    ? queueAll.filter(e => {
        const q = patientSearch.toLowerCase();
        return (e.patientName ?? "").toLowerCase().includes(q) ||
               (e.patientPhone ?? "").includes(q) ||
               String(e.serialNo).includes(q);
      })
    : queueAll;

  const filteredAppts = patientSearch.trim()
    ? todayAppts.filter(a => {
        const q = patientSearch.toLowerCase();
        return (a.patientName ?? "").toLowerCase().includes(q) ||
               (a.patientPhone ?? "").includes(q) ||
               String(a.serialNo ?? "").includes(q);
      })
    : todayAppts;

  const handleQueueAction = async (action: "next" | "skip" | "seen" | "recall", entryId?: number) => {
    try {
      if (action === "next") await callNextMut.mutateAsync({ data: { doctorId: doctorProfile?.id ?? 0 } } as any);
      else if (action === "skip" && entryId) await skipMut.mutateAsync({ id: entryId } as any);
      else if (action === "seen" && entryId) await markSeenMut.mutateAsync({ id: entryId } as any);
      else if (action === "recall" && entryId) await recallMut.mutateAsync({ id: entryId } as any);
      refetchQueue();
    } catch { toast({ title: "Queue action failed", variant: "destructive" }); }
  };

  const addMedicine = () => {
    setMedicines(m => [...m, {
      id: crypto.randomUUID(), brandName: "", genericName: "", strength: "", dosageForm: "",
      dose: "", mealTiming: "Twice daily", duration: "7 days", instruction: "",
    }]);
  };

  const removeMedicine = (id: string) => {
    if (medicines.length === 1) return;
    setMedicines(m => m.filter(med => med.id !== id));
  };

  const updateMedicine = (id: string, field: keyof MedicineRow, value: string) => {
    setMedicines(m => m.map(med => med.id === id ? { ...med, [field]: value } : med));
  };

  const toggleInvestigation = (item: string) => {
    setSelectedInvestigations(s => s.includes(item) ? s.filter(x => x !== item) : [...s, item]);
  };

  const toggleAdvice = (item: string) => {
    setSelectedAdvice(s => s.includes(item) ? s.filter(x => x !== item) : [...s, item]);
  };

  const buildVitalsString = () => {
    const parts = [];
    if (vitals.bp) parts.push(`BP: ${vitals.bp} mmHg`);
    if (vitals.pulse) parts.push(`Pulse: ${vitals.pulse} bpm`);
    if (vitals.temp) parts.push(`Temp: ${vitals.temp}°F`);
    if (vitals.spo2) parts.push(`SpO₂: ${vitals.spo2}%`);
    if (vitals.rr) parts.push(`RR: ${vitals.rr}/min`);
    if (vitals.weight) parts.push(`Wt: ${vitals.weight} kg`);
    if (vitals.height) parts.push(`Ht: ${vitals.height} cm`);
    return parts.join(" | ");
  };

  const allInvestigations = [
    ...selectedInvestigations,
    ...(customInvestigation ? customInvestigation.split(",").map(s => s.trim()).filter(Boolean) : [])
  ].join(", ");

  const allAdvice = [
    ...selectedAdvice,
    ...(customAdvice ? customAdvice.split("\n").map(s => s.trim()).filter(Boolean) : [])
  ].join("\n");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient.name.trim()) {
      toast({ title: "Patient name is required", variant: "destructive" }); return;
    }
    const validMedicines = medicines.filter(m => m.brandName.trim() || m.genericName.trim());
    if (validMedicines.length === 0) {
      toast({ title: "Add at least one medicine", variant: "destructive" }); return;
    }
    try {
      const result = await createPrescription.mutateAsync({
        data: {
          doctorId: doctorProfile?.id ?? 0,
          patientName: patient.name,
          patientAge: patient.age ? Number(patient.age) : undefined,
          patientGender: patient.gender,
          patientPhone: patient.phone || undefined,
          patientWeight: vitals.weight || undefined,
          patientHeight: vitals.height || undefined,
          chiefComplaint: patient.chiefComplaint || undefined,
          vitals: buildVitalsString() || undefined,
          examination: patient.examination || undefined,
          diagnosis: patient.diagnosis || undefined,
          investigations: allInvestigations || undefined,
          advice: allAdvice || undefined,
          followUpDate: followUpDate || undefined,
          notes: patient.notes || undefined,
          items: validMedicines.map(m => ({
            medicineName: m.brandName || m.genericName,
            genericName: m.genericName || undefined,
            strength: m.strength || undefined,
            dosageForm: m.dosageForm || undefined,
            dose: m.dose || undefined,
            mealTiming: m.mealTiming || undefined,
            duration: m.duration || undefined,
            instruction: m.instruction || undefined,
          })),
        }
      });
      setSavedPrescription({ ...result, doctor: doctorProfile, medicines: validMedicines });
      setSuccess(true);
    } catch {
      toast({ title: "Failed to create prescription", variant: "destructive" });
    }
  };

  const handleNewPrescription = () => {
    setSuccess(false);
    setSavedPrescription(null);
    setPatient({ name: "", age: "", gender: "Male", phone: "", chiefComplaint: "", examination: "", diagnosis: "", notes: "" });
    setVitals({ bp: "", pulse: "", temp: "", spo2: "", rr: "", weight: "", height: "" });
    setMedicines([{ id: crypto.randomUUID(), brandName: "", genericName: "", strength: "", dosageForm: "", dose: "", mealTiming: "Twice daily", duration: "7 days", instruction: "" }]);
    setSelectedInvestigations([]);
    setCustomInvestigation("");
    setSelectedAdvice([]);
    setCustomAdvice("");
    setFollowUpDate("");
  };

  if (success && savedPrescription) {
    return (
      <DashboardLayout role="doctor" hideSidebar>
        {/* Print styles */}
        <style>{`
          @media print {
            body * { visibility: hidden; }
            #prescription-print, #prescription-print * { visibility: visible; }
            #prescription-print { position: fixed; left: 0; top: 0; width: 100%; }
            .no-print { display: none !important; }
          }
        `}</style>
        <div className="max-w-3xl mx-auto">
          {/* Actions bar - hidden on print */}
          <div className="no-print flex items-center gap-3 mb-6">
            <CheckCircle2 className="h-6 w-6 text-green-500" />
            <span className="font-semibold text-green-700 dark:text-green-400">Prescription #{savedPrescription.id} saved!</span>
            <div className="ml-auto flex gap-2">
              <Button variant="outline" onClick={() => window.print()} className="gap-2">
                <Printer className="h-4 w-4" /> Print / Save PDF
              </Button>
              <Button onClick={handleNewPrescription} className="gap-2">
                <Plus className="h-4 w-4" /> New Prescription
              </Button>
            </div>
          </div>

          {/* Prescription Print View */}
          <div id="prescription-print" className="bg-white text-gray-900 border rounded-xl overflow-hidden shadow-lg print:shadow-none print:border-none">
            {/* Header / Letterhead */}
            <div className="bg-gradient-to-r from-teal-700 to-teal-600 text-white p-6 print:p-4">
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-2xl font-bold print:text-xl">{savedPrescription.doctor?.name || savedPrescription.doctorName || "Doctor"}</h1>
                  <p className="text-teal-100 text-sm mt-0.5">{savedPrescription.doctor?.degree}</p>
                  <p className="text-teal-200 text-xs mt-1">{savedPrescription.doctor?.specialtyName} · {savedPrescription.doctor?.departmentName}</p>
                  {savedPrescription.doctor?.bmdcNumber && (
                    <p className="text-teal-200 text-xs mt-0.5">BMDC Reg. No: {savedPrescription.doctor.bmdcNumber}</p>
                  )}
                </div>
                <div className="text-right text-sm">
                  <p className="text-teal-100">{savedPrescription.doctor?.chamberName}</p>
                  <p className="text-teal-200 text-xs mt-0.5">{savedPrescription.doctor?.chamberAddress}</p>
                  <p className="text-teal-200 text-xs">{savedPrescription.doctor?.chamberHours}</p>
                  {savedPrescription.doctor?.consultationFee && (
                    <p className="text-teal-100 text-xs mt-1">Fee: ৳{savedPrescription.doctor.consultationFee}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Date + Rx No */}
            <div className="px-6 py-2 bg-teal-50 flex justify-between items-center border-b print:px-4">
              <span className="text-xs font-medium text-teal-700">Prescription No: #{savedPrescription.id}</span>
              <span className="text-xs text-gray-500">{new Date(savedPrescription.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</span>
            </div>

            <div className="p-6 print:p-4 space-y-5">
              {/* Patient info */}
              <div className="flex gap-4 p-3 bg-gray-50 rounded-lg border">
                {patientImageUrl && (
                  <img src={patientImageUrl} alt="Patient" className="h-20 w-20 rounded-lg object-cover border border-gray-200 shrink-0" />
                )}
                <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm flex-1">
                  <div><span className="font-medium text-gray-600">Name:</span> <span className="font-semibold">{savedPrescription.patientName}</span></div>
                  <div><span className="font-medium text-gray-600">Phone:</span> {savedPrescription.patientPhone || "—"}</div>
                  <div><span className="font-medium text-gray-600">Age/Sex:</span> {savedPrescription.patientAge ? `${savedPrescription.patientAge} yrs` : "—"} / {savedPrescription.patientGender || "—"}</div>
                  {savedPrescription.patientWeight && <div><span className="font-medium text-gray-600">Weight:</span> {savedPrescription.patientWeight} kg {savedPrescription.patientHeight ? `· ${savedPrescription.patientHeight} cm` : ""}</div>}
                </div>
              </div>

              {/* Vitals */}
              {savedPrescription.vitals && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Vitals</p>
                  <p className="text-sm font-mono bg-blue-50 text-blue-800 px-3 py-2 rounded border border-blue-100">{savedPrescription.vitals}</p>
                </div>
              )}

              {/* Chief Complaint */}
              {savedPrescription.chiefComplaint && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Chief Complaint</p>
                  <p className="text-sm">{savedPrescription.chiefComplaint}</p>
                </div>
              )}

              {/* Examination */}
              {savedPrescription.examination && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Examination Findings</p>
                  <p className="text-sm whitespace-pre-wrap">{savedPrescription.examination}</p>
                </div>
              )}

              {/* Diagnosis */}
              {savedPrescription.diagnosis && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Diagnosis (Dx)</p>
                  <p className="text-sm font-semibold text-gray-900">{savedPrescription.diagnosis}</p>
                </div>
              )}

              <Separator className="my-2" />

              {/* Rx Section */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-3xl font-bold text-teal-700 italic font-serif">℞</span>
                  <span className="text-sm font-semibold text-gray-600 uppercase tracking-wider">Medicines</span>
                </div>
                <div className="space-y-2">
                  {savedPrescription.items?.map((item: any, idx: number) => (
                    <div key={item.id} className="flex gap-3 items-start py-2 border-b border-dashed border-gray-200 last:border-0">
                      <span className="text-teal-700 font-bold text-sm w-5 shrink-0">{idx + 1}.</span>
                      <div className="flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          <span className="font-bold text-sm">{item.medicineName}</span>
                          {item.genericName && <span className="text-xs text-gray-500">({item.genericName})</span>}
                          {item.strength && <span className="text-xs font-medium text-gray-700">{item.strength}</span>}
                          {item.dosageForm && <span className="text-xs text-gray-500">{item.dosageForm}</span>}
                        </div>
                        <div className="text-xs text-gray-600 mt-0.5">
                          {[item.dose, item.mealTiming, item.duration].filter(Boolean).join(" · ")}
                          {item.instruction && <span className="text-gray-500 italic"> — {item.instruction}</span>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Investigations */}
              {savedPrescription.investigations && (
                <>
                  <Separator />
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Investigations (advised)</p>
                    <div className="flex flex-wrap gap-1.5">
                      {savedPrescription.investigations.split(",").map((inv: string, i: number) => (
                        <span key={i} className="text-xs bg-amber-50 text-amber-800 border border-amber-200 rounded px-2 py-0.5">{inv.trim()}</span>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Advice */}
              {savedPrescription.advice && (
                <>
                  <Separator />
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Advice</p>
                    <ul className="list-disc list-inside space-y-0.5">
                      {savedPrescription.advice.split("\n").filter(Boolean).map((a: string, i: number) => (
                        <li key={i} className="text-xs text-gray-700">{a}</li>
                      ))}
                    </ul>
                  </div>
                </>
              )}

              {/* Follow-up */}
              {savedPrescription.followUpDate && (
                <div className="bg-teal-50 border border-teal-200 rounded px-4 py-2 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-teal-600 shrink-0" />
                  <span className="text-sm font-medium text-teal-800">Follow-up on: {savedPrescription.followUpDate}</span>
                </div>
              )}

              {/* Notes */}
              {savedPrescription.notes && (
                <p className="text-xs text-gray-500 italic">{savedPrescription.notes}</p>
              )}

              {/* Signature area */}
              <div className="pt-4 flex justify-end border-t mt-4">
                <div className="text-right">
                  <div className="h-10 border-b border-gray-400 w-40 mb-1" />
                  <p className="text-xs font-semibold text-gray-700">{savedPrescription.doctor?.name}</p>
                  <p className="text-xs text-gray-500">{savedPrescription.doctor?.degree}</p>
                  <p className="text-xs text-gray-500">BMDC: {savedPrescription.doctor?.bmdcNumber || "—"}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="doctor" hideSidebar>
      <form onSubmit={handleSubmit} className="space-y-5 max-w-4xl pb-10">
        {/* Title */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <span className="text-3xl text-primary italic font-serif">℞</span> New Prescription
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              {doctorProfile ? `Dr. ${doctorProfile.name} · ${doctorProfile.specialtyName}` : "Doctor Prescription"}
            </p>
          </div>
          <Badge variant="outline" className="text-xs">
            {new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
          </Badge>
        </div>

        {/* 0. Patient Search / Load */}
        <Card className="border-primary/30">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <LayoutList className="h-4 w-4 text-primary" />
                {isBn ? "রোগী লোড করুন" : "Load Patient from Queue / Appointments"}
              </CardTitle>
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" type="button" onClick={() => setShowPatientSearch(s => !s)}>
                {showPatientSearch ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                {showPatientSearch ? (isBn ? "লুকান" : "Hide") : (isBn ? "দেখুন" : "Show")}
              </Button>
            </div>
          </CardHeader>
          {showPatientSearch && (
            <CardContent className="pt-0 space-y-2">
              {/* Search bar */}
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  type="text"
                  className="pl-8 h-8 text-xs"
                  placeholder={isBn ? "সিরিয়াল নং / নাম / ফোন দিয়ে খুঁজুন..." : "Search by serial #, name, or phone..."}
                  value={patientSearch}
                  onChange={e => setPatientSearch(e.target.value)}
                />
                {patientSearch && (
                  <button type="button" onClick={() => setPatientSearch("")}
                    className="absolute right-2 top-2 text-muted-foreground hover:text-foreground">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <Tabs defaultValue="queue">
                <TabsList className="h-8">
                  <TabsTrigger value="queue" className="text-xs h-7">
                    {isBn ? "কিউ" : "Queue"} ({filteredQueue.length})
                  </TabsTrigger>
                  <TabsTrigger value="appointments" className="text-xs h-7">
                    {isBn ? "অ্যাপয়েন্টমেন্ট" : "Appointments"} ({filteredAppts.length})
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="queue" className="mt-2">
                  {filteredQueue.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-3 text-center">
                      {patientSearch ? (isBn ? "কোনো মিল পাওয়া যায়নি" : "No matches found") : (isBn ? "কিউতে কোনো রোগী নেই" : "No patients in queue")}
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {filteredQueue.map(entry => (
                        <button key={entry.id} type="button"
                          className={`w-full text-left p-2.5 rounded-lg border hover:border-primary hover:bg-primary/5 transition-all ${entry.status === "serving" ? "border-green-300 bg-green-50 dark:bg-green-950/20" : ""}`}
                          onClick={() => loadFromQueueEntry(entry)}>
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-sm">#{entry.serialNo} {entry.patientName}</span>
                            <Badge variant="outline" className={`text-xs capitalize ${entry.status === "serving" ? "border-green-500 text-green-700" : ""}`}>
                              {entry.status === "serving" ? "▶ Serving" : entry.status}
                            </Badge>
                          </div>
                          {entry.patientPhone && <p className="text-xs text-muted-foreground mt-0.5">{entry.patientPhone}</p>}
                        </button>
                      ))}
                    </div>
                  )}
                </TabsContent>
                <TabsContent value="appointments" className="mt-2">
                  {filteredAppts.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-3 text-center">
                      {patientSearch ? (isBn ? "কোনো মিল পাওয়া যায়নি" : "No matches found") : (isBn ? "আজ কোনো অ্যাপয়েন্টমেন্ট নেই" : "No appointments today")}
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {filteredAppts.map(appt => (
                        <button key={appt.id} type="button"
                          className="w-full text-left p-2.5 rounded-lg border hover:border-primary hover:bg-primary/5 transition-all"
                          onClick={() => loadFromAppt(appt)}>
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="font-medium text-sm">{appt.patientName}</span>
                              {appt.serialNo && <span className="text-xs text-muted-foreground ml-1.5">#{appt.serialNo}</span>}
                            </div>
                            <Badge variant="outline" className="text-xs">{appt.status}</Badge>
                          </div>
                          {appt.patientPhone && <p className="text-xs text-muted-foreground mt-0.5">{appt.patientPhone}</p>}
                        </button>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          )}
        </Card>

        {/* 1. Patient Information */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <User className="h-4 w-4 text-primary" /> Patient Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Patient Name <span className="text-destructive">*</span></Label>
                <Input required value={patient.name} onChange={e => setPatient(p => ({ ...p, name: e.target.value }))} placeholder="Full name" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Phone Number</Label>
                <Input value={patient.phone} onChange={e => setPatient(p => ({ ...p, phone: e.target.value }))} placeholder="01711XXXXXX" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Age (years)</Label>
                <Input type="number" min="1" max="120" value={patient.age} onChange={e => setPatient(p => ({ ...p, age: e.target.value }))} placeholder="35" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Gender</Label>
                <Select value={patient.gender} onValueChange={v => setPatient(p => ({ ...p, gender: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Weight (kg)</Label>
                <Input value={vitals.weight} onChange={e => setVitals(v => ({ ...v, weight: e.target.value }))} placeholder="65" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Chief Complaint / Presenting Symptoms</Label>
              <Input value={patient.chiefComplaint} onChange={e => setPatient(p => ({ ...p, chiefComplaint: e.target.value }))}
                placeholder="e.g. Fever for 3 days, headache, body ache..." />
            </div>
            {/* Patient Photo Upload */}
            <div className="flex items-center gap-4 pt-1">
              <input
                ref={patientImageRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePatientImage}
              />
              {patientImageUrl ? (
                <div className="relative">
                  <img src={patientImageUrl} alt="Patient" className="h-20 w-20 rounded-lg object-cover border-2 border-primary/30" />
                  <button
                    type="button"
                    onClick={() => setPatientImageUrl(null)}
                    className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => patientImageRef.current?.click()}
                  className="h-20 w-20 rounded-lg border-2 border-dashed border-border hover:border-primary transition-colors flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-primary"
                >
                  <Camera className="h-6 w-6" />
                  <span className="text-xs">Photo</span>
                </button>
              )}
              <div className="text-xs text-muted-foreground">
                <p className="font-medium">{isBn ? "রোগীর ছবি" : "Patient Photo"}</p>
                <p>{isBn ? "ঐচ্ছিক — প্রিন্টে দেখাবে" : "Optional — shown on printout"}</p>
                {!patientImageUrl && (
                  <button
                    type="button"
                    onClick={() => patientImageRef.current?.click()}
                    className="mt-1 text-primary underline underline-offset-2 text-xs flex items-center gap-1"
                  >
                    <ImagePlus className="h-3 w-3" />
                    {isBn ? "ছবি আপলোড করুন" : "Upload image"}
                  </button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 2. Vitals */}
        <Card>
          <CardHeader className="pb-2 cursor-pointer" onClick={() => setShowVitals(v => !v)}>
            <CardTitle className="text-sm flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" /> Vitals & Measurements
              </span>
              {showVitals ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
            </CardTitle>
          </CardHeader>
          {showVitals && (
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { key: "bp", label: "Blood Pressure", placeholder: "120/80 mmHg" },
                  { key: "pulse", label: "Pulse Rate", placeholder: "72 bpm" },
                  { key: "temp", label: "Temperature", placeholder: "98.6 °F" },
                  { key: "spo2", label: "SpO₂", placeholder: "98%" },
                  { key: "rr", label: "Resp. Rate", placeholder: "18 /min" },
                  { key: "height", label: "Height (cm)", placeholder: "170" },
                ].map(f => (
                  <div key={f.key} className="space-y-1.5">
                    <Label className="text-xs">{f.label}</Label>
                    <Input className="h-8 text-sm" placeholder={f.placeholder}
                      value={vitals[f.key as keyof VitalsState]}
                      onChange={e => setVitals(v => ({ ...v, [f.key]: e.target.value }))} />
                  </div>
                ))}
              </div>
            </CardContent>
          )}
        </Card>

        {/* 3. Clinical */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-primary" /> Clinical Assessment
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Examination Findings (O/E)</Label>
              <Textarea value={patient.examination} onChange={e => setPatient(p => ({ ...p, examination: e.target.value }))}
                placeholder="General: alert, cooperative. Pulse 72 regular. BP 120/80. Chest: clear. Abdomen: soft..." rows={2} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Diagnosis (Dx) <span className="text-destructive">*</span></Label>
              <Input required value={patient.diagnosis} onChange={e => setPatient(p => ({ ...p, diagnosis: e.target.value }))}
                placeholder="e.g. Viral URTi, Hypertension, Type 2 DM..." />
            </div>
          </CardContent>
        </Card>

        {/* 4. Medicines (Rx) */}
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <span className="text-xl font-bold italic font-serif text-primary">℞</span> Medicines
            </CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addMedicine}>
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Medicine
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {medicines.map((med, idx) => (
              <div key={med.id} className="border rounded-lg p-4 bg-muted/20 space-y-3 relative">
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="text-xs font-mono">#{idx + 1}</Badge>
                  {medicines.length > 1 && (
                    <Button type="button" variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:text-destructive/80" onClick={() => removeMedicine(med.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>

                {/* Top row: brand + generic + strength + form */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <MedicineAutocomplete
                      value={med.brandName}
                      onSelect={(brandName, genericName, strength, dosageForm) => {
                        const id = med.id;
                        setMedicines(m => m.map(x => x.id === id ? { ...x, brandName, genericName, strength, dosageForm } : x));
                      }}
                      onChange={v => updateMedicine(med.id, "brandName", v)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Generic Name</Label>
                    <Input className="h-8 text-sm" value={med.genericName}
                      onChange={e => updateMedicine(med.id, "genericName", e.target.value)} placeholder="Paracetamol" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Strength</Label>
                    <Input className="h-8 text-sm" value={med.strength}
                      onChange={e => updateMedicine(med.id, "strength", e.target.value)} placeholder="500mg" />
                  </div>
                </div>

                {/* Bottom row: form + dose + timing + duration + instruction */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Form</Label>
                    <Input className="h-8 text-sm" value={med.dosageForm}
                      onChange={e => updateMedicine(med.id, "dosageForm", e.target.value)} placeholder="Tablet" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Dose</Label>
                    <Input className="h-8 text-sm" value={med.dose}
                      onChange={e => updateMedicine(med.id, "dose", e.target.value)} placeholder="1 tab" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Timing</Label>
                    <Select value={med.mealTiming} onValueChange={v => updateMedicine(med.id, "mealTiming", v)}>
                      <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {isBn && BANGLA_EXTRA_TIMINGS.map(t => (
                          <SelectItem key={t} value={t} className="text-sm">{t}</SelectItem>
                        ))}
                        {MEAL_TIMINGS.map(f => (
                          <SelectItem key={f} value={f} className="text-sm">
                            {isBn ? (MEAL_TIMINGS_BN[f] || f) : f}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Duration</Label>
                    <Select value={med.duration} onValueChange={v => updateMedicine(med.id, "duration", v)}>
                      <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {DURATIONS.map(d => (
                          <SelectItem key={d} value={d} className="text-sm">
                            {isBn ? (DURATIONS_BN[d] || d) : d}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Special Instruction</Label>
                    <Input className="h-8 text-sm" value={med.instruction}
                      onChange={e => updateMedicine(med.id, "instruction", e.target.value)} placeholder="After meals" />
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* 5. Investigations */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-primary" /> Investigations (Advised)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {COMMON_INVESTIGATIONS.map(inv => (
                <button key={inv} type="button"
                  onClick={() => toggleInvestigation(inv)}
                  className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-all
                    ${selectedInvestigations.includes(inv)
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card border-border hover:border-primary hover:text-primary"}`}>
                  {inv}
                </button>
              ))}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Other investigations (comma-separated)</Label>
              <Input placeholder="e.g. Serum ferritin, ANA, ANCA..." value={customInvestigation}
                onChange={e => setCustomInvestigation(e.target.value)} />
            </div>
            {(selectedInvestigations.length > 0 || customInvestigation) && (
              <div className="flex flex-wrap gap-1.5 p-2 bg-amber-50 dark:bg-amber-950/20 rounded border border-amber-200 dark:border-amber-800">
                {[...selectedInvestigations, ...(customInvestigation ? customInvestigation.split(",").map(s => s.trim()).filter(Boolean) : [])].map((inv, i) => (
                  <Badge key={i} variant="secondary" className="text-xs bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">{inv}</Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 6. Advice */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-primary" /> Advice to Patient
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {(isBn ? COMMON_ADVICE_BN : COMMON_ADVICE).map((adv, i) => {
                const stored = COMMON_ADVICE[i] ?? adv;
                const isSelected = selectedAdvice.includes(stored);
                return (
                  <button key={stored} type="button"
                    onClick={() => toggleAdvice(stored)}
                    className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-all text-left
                      ${isSelected
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card border-border hover:border-primary hover:text-primary"}`}>
                    {adv}
                  </button>
                );
              })}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Additional advice (one per line)</Label>
              <Textarea placeholder="Custom advice..." value={customAdvice}
                onChange={e => setCustomAdvice(e.target.value)} rows={2} />
            </div>
          </CardContent>
        </Card>

        {/* 7. Follow-up + Notes */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" /> Follow-up & Notes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Follow-up Date</Label>
                <Input type="date" value={followUpDate} onChange={e => setFollowUpDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Private Notes (not printed)</Label>
                <Input value={patient.notes} onChange={e => setPatient(p => ({ ...p, notes: e.target.value }))} placeholder="Internal notes..." />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex gap-3 items-center">
          <Button type="submit" size="lg" className="gap-2 px-8" disabled={createPrescription.isPending}>
            <FileText className="h-4 w-4" />
            {createPrescription.isPending ? "Saving..." : "Save Prescription"}
          </Button>
          <p className="text-xs text-muted-foreground">Prescription will be saved and ready to print</p>
        </div>
      </form>

      {/* Floating Queue Toggle Button */}
      <button
        type="button"
        onClick={() => setShowQueueFloat(q => !q)}
        className="fixed bottom-5 right-5 z-50 h-13 w-13 rounded-full bg-primary text-primary-foreground shadow-xl flex items-center justify-center hover:bg-primary/90 transition-all focus:outline-none"
        style={{ width: "3.25rem", height: "3.25rem", display: showQueueFloat ? "none" : "flex" }}
        title="Queue Panel"
      >
        <Users className="h-5 w-5" />
        {queueWaiting.length > 0 && (
          <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-xs flex items-center justify-center font-bold">
            {queueWaiting.length > 9 ? "9+" : queueWaiting.length}
          </span>
        )}
      </button>

      {/* Floating Queue Panel */}
      {showQueueFloat && (
        <div className="fixed bottom-5 right-5 z-50 w-72 rounded-xl overflow-hidden border shadow-2xl bg-card">
          <div className="flex items-center justify-between px-3 py-2.5 bg-primary text-primary-foreground">
            <span className="text-sm font-semibold flex items-center gap-1.5">
              <Users className="h-4 w-4" /> {isBn ? "লাইভ কিউ" : "Live Queue"}
            </span>
            <button type="button" onClick={() => setShowQueueFloat(false)} className="opacity-80 hover:opacity-100 transition-opacity">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="p-3 space-y-3">
            {/* Currently serving */}
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">{isBn ? "এখন দেখা হচ্ছে" : "Now Serving"}</p>
              {queueServing ? (
                <div className="flex items-center justify-between p-2 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800">
                  <div>
                    <p className="text-sm font-semibold">#{queueServing.serialNo} {queueServing.patientName}</p>
                    {queueServing.patientPhone && <p className="text-xs text-muted-foreground">{queueServing.patientPhone}</p>}
                  </div>
                  <Button type="button" size="sm" variant="ghost" className="h-7 text-xs text-green-700 hover:bg-green-100 gap-1"
                    onClick={() => handleQueueAction("seen", queueServing.id)}>
                    <UserCheck className="h-3.5 w-3.5" /> {isBn ? "দেখা হয়েছে" : "Done"}
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic py-1">
                  {isBn ? "কেউ এখন সেবা পাচ্ছে না" : "No patient being served"}
                </p>
              )}
            </div>
            {/* Waiting + Next Patient */}
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                {isBn ? "অপেক্ষারত:" : "Waiting:"} <strong>{queueWaiting.length}</strong>
              </span>
              <Button type="button" size="sm" className="h-7 text-xs gap-1" onClick={() => handleQueueAction("next")}>
                <ChevronRight className="h-3.5 w-3.5" /> {isBn ? "পরবর্তী রোগী" : "Call Next"}
              </Button>
            </div>
            {queueWaiting[0] && (
              <div className="p-2 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">{isBn ? "পরবর্তীতে:" : "Up next:"}</p>
                <p className="text-sm font-medium">#{queueWaiting[0].serialNo} {queueWaiting[0].patientName}</p>
                <div className="flex gap-1.5 mt-1.5">
                  <Button type="button" size="sm" variant="outline" className="h-6 text-xs px-2 gap-1"
                    onClick={() => loadFromQueueEntry(queueWaiting[0])}>
                    <User className="h-3 w-3" /> {isBn ? "লোড" : "Load"}
                  </Button>
                  <Button type="button" size="sm" variant="outline" className="h-6 text-xs px-2 gap-1 text-amber-600 border-amber-300 hover:bg-amber-50"
                    onClick={() => handleQueueAction("skip", queueWaiting[0].id)}>
                    <SkipForward className="h-3 w-3" /> {isBn ? "বাদ" : "Skip"}
                  </Button>
                  {queueData?.skipped?.[0] && (
                    <Button type="button" size="sm" variant="outline" className="h-6 text-xs px-2 gap-1"
                      onClick={() => handleQueueAction("recall", queueData.skipped![0].id)}>
                      <RotateCcw className="h-3 w-3" /> {isBn ? "ডাকুন" : "Recall"}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

function MedicineAutocomplete({ value, onChange, onSelect }: {
  value: string;
  onChange: (v: string) => void;
  onSelect: (brand: string, generic: string, strength: string, form: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { data } = useListMedicines({ q: value || undefined, limit: 8 }, {
    query: { queryKey: ["medicines", value], enabled: value.length >= 2 }
  });

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative space-y-1">
      <Label className="text-xs">Brand Name <span className="text-destructive">*</span></Label>
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input
          className="h-8 text-sm pl-8"
          placeholder="Search or type medicine..."
          value={value}
          onChange={e => { onChange(e.target.value); setOpen(true); }}
          onFocus={() => value.length >= 2 && setOpen(true)}
        />
      </div>
      {open && data && data.length > 0 && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-background border rounded-lg shadow-xl overflow-hidden">
          {data.map(med => (
            <button
              key={med.id}
              type="button"
              className="w-full text-left px-3 py-2 text-sm hover:bg-muted transition-colors flex items-center justify-between gap-2 border-b last:border-0"
              onClick={() => {
                onSelect(med.brandName || "", med.genericName || "", med.strength || "", med.dosageForm || "");
                setOpen(false);
              }}
            >
              <span className="font-medium">{med.brandName}</span>
              <span className="text-xs text-muted-foreground truncate">{[med.genericName, med.strength, med.dosageForm].filter(Boolean).join(" · ")}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
