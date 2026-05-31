import { useState, useRef, useEffect } from "react";
import { useCreatePrescription, useListMedicines } from "@workspace/api-client-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Plus, Trash2, Search, Printer, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface MedicineRow {
  id: string;
  brandName: string;
  genericName: string;
  strength: string;
  dosageForm: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

const FREQUENCIES = ["Once daily", "Twice daily", "Three times daily", "Four times daily", "Every 8 hours", "Every 12 hours", "As needed", "Before meals", "After meals", "At bedtime"];
const DURATIONS = ["3 days", "5 days", "7 days", "10 days", "14 days", "1 month", "2 months", "3 months", "Ongoing", "Until finished"];

export default function NewPrescriptionPage() {
  const { toast } = useToast();
  const createPrescription = useCreatePrescription();

  const [patient, setPatient] = useState({
    name: "", age: "", gender: "Male", phone: "", diagnosis: "", notes: "", followUpDate: "",
  });

  const [medicines, setMedicines] = useState<MedicineRow[]>([{
    id: crypto.randomUUID(), brandName: "", genericName: "", strength: "", dosageForm: "",
    dosage: "", frequency: "Twice daily", duration: "7 days", instructions: "",
  }]);

  const [success, setSuccess] = useState(false);
  const [prescriptionId, setPrescriptionId] = useState<number | null>(null);

  const addMedicine = () => {
    setMedicines(m => [...m, {
      id: crypto.randomUUID(), brandName: "", genericName: "", strength: "", dosageForm: "",
      dosage: "", frequency: "Twice daily", duration: "7 days", instructions: "",
    }]);
  };

  const removeMedicine = (id: string) => {
    setMedicines(m => m.filter(med => med.id !== id));
  };

  const updateMedicine = (id: string, field: keyof MedicineRow, value: string) => {
    setMedicines(m => m.map(med => med.id === id ? { ...med, [field]: value } : med));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const result = await createPrescription.mutateAsync({
        data: {
          patientName: patient.name,
          patientAge: patient.age ? Number(patient.age) : undefined,
          patientGender: patient.gender,
          patientPhone: patient.phone,
          diagnosis: patient.diagnosis,
          notes: patient.notes,
          followUpDate: patient.followUpDate || undefined,
          medicines: medicines.filter(m => m.brandName || m.genericName).map(m => ({
            brandName: m.brandName,
            genericName: m.genericName,
            strength: m.strength,
            dosageForm: m.dosageForm,
            dosage: m.dosage,
            frequency: m.frequency,
            duration: m.duration,
            instructions: m.instructions,
          })),
        }
      });
      setPrescriptionId(result.id);
      setSuccess(true);
    } catch {
      toast({ title: "Failed to create prescription", variant: "destructive" });
    }
  };

  if (success) {
    return (
      <DashboardLayout role="doctor">
        <div className="max-w-lg mx-auto text-center py-16">
          <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto mb-6" />
          <h2 className="text-2xl font-bold mb-2">Prescription Created!</h2>
          <p className="text-muted-foreground mb-6">Prescription #{prescriptionId} has been saved successfully.</p>
          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="mr-2 h-4 w-4" />Print
            </Button>
            <Button onClick={() => { setSuccess(false); setPatient({ name: "", age: "", gender: "Male", phone: "", diagnosis: "", notes: "", followUpDate: "" }); setMedicines([{ id: crypto.randomUUID(), brandName: "", genericName: "", strength: "", dosageForm: "", dosage: "", frequency: "Twice daily", duration: "7 days", instructions: "" }]); }}>
              <Plus className="mr-2 h-4 w-4" />New Prescription
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="doctor">
      <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-2xl font-bold">New Prescription</h1>
          <p className="text-muted-foreground mt-1">Write a prescription for your patient</p>
        </div>

        {/* Patient Info */}
        <Card>
          <CardHeader><CardTitle className="text-base">Patient Information</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Patient Name *</Label>
                <Input required value={patient.name} onChange={e => setPatient(p => ({ ...p, name: e.target.value }))} placeholder="Mohammad Rafiq" />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input value={patient.phone} onChange={e => setPatient(p => ({ ...p, phone: e.target.value }))} placeholder="01711XXXXXX" />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Age</Label>
                <Input type="number" min="1" max="120" value={patient.age} onChange={e => setPatient(p => ({ ...p, age: e.target.value }))} placeholder="35" />
              </div>
              <div className="space-y-2">
                <Label>Gender</Label>
                <Select value={patient.gender} onValueChange={v => setPatient(p => ({ ...p, gender: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Follow-up Date</Label>
                <Input type="date" value={patient.followUpDate} onChange={e => setPatient(p => ({ ...p, followUpDate: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Diagnosis *</Label>
              <Input required value={patient.diagnosis} onChange={e => setPatient(p => ({ ...p, diagnosis: e.target.value }))} placeholder="e.g. Hypertension, Viral fever..." />
            </div>
            <div className="space-y-2">
              <Label>Clinical Notes</Label>
              <Textarea value={patient.notes} onChange={e => setPatient(p => ({ ...p, notes: e.target.value }))} placeholder="Examination findings, advice..." rows={2} />
            </div>
          </CardContent>
        </Card>

        {/* Medicines */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Medicines (Rx)</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addMedicine}>
              <Plus className="mr-1 h-4 w-4" />Add Medicine
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {medicines.map((med, idx) => (
              <div key={med.id} className="p-4 border rounded-lg space-y-3 relative">
                <div className="flex items-center justify-between mb-1">
                  <Badge variant="secondary" className="text-xs">#{idx + 1}</Badge>
                  {medicines.length > 1 && (
                    <Button type="button" variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:text-destructive/80" onClick={() => removeMedicine(med.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
                <MedicineAutocomplete
                  value={med.brandName}
                  onSelect={(brandName, genericName, strength, dosageForm) => {
                    updateMedicine(med.id, "brandName", brandName);
                    updateMedicine(med.id, "genericName", genericName);
                    updateMedicine(med.id, "strength", strength);
                    updateMedicine(med.id, "dosageForm", dosageForm);
                  }}
                  onChange={v => updateMedicine(med.id, "brandName", v)}
                />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Generic Name</Label>
                    <Input className="h-8 text-sm" value={med.genericName} onChange={e => updateMedicine(med.id, "genericName", e.target.value)} placeholder="Paracetamol" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Strength</Label>
                    <Input className="h-8 text-sm" value={med.strength} onChange={e => updateMedicine(med.id, "strength", e.target.value)} placeholder="500mg" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Form</Label>
                    <Input className="h-8 text-sm" value={med.dosageForm} onChange={e => updateMedicine(med.id, "dosageForm", e.target.value)} placeholder="Tablet" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Dosage</Label>
                    <Input className="h-8 text-sm" value={med.dosage} onChange={e => updateMedicine(med.id, "dosage", e.target.value)} placeholder="1 tablet" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Frequency</Label>
                    <Select value={med.frequency} onValueChange={v => updateMedicine(med.id, "frequency", v)}>
                      <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {FREQUENCIES.map(f => <SelectItem key={f} value={f} className="text-sm">{f}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Duration</Label>
                    <Select value={med.duration} onValueChange={v => updateMedicine(med.id, "duration", v)}>
                      <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {DURATIONS.map(d => <SelectItem key={d} value={d} className="text-sm">{d}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Instructions</Label>
                    <Input className="h-8 text-sm" value={med.instructions} onChange={e => updateMedicine(med.id, "instructions", e.target.value)} placeholder="After meals" />
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="submit" size="lg" disabled={createPrescription.isPending}>
            {createPrescription.isPending ? "Saving..." : "Save Prescription"}
          </Button>
          <Button type="button" variant="outline" size="lg">
            <Printer className="mr-2 h-4 w-4" />Preview & Print
          </Button>
        </div>
      </form>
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
  const { data } = useListMedicines({ search: value || undefined, limit: 8 }, {
    query: { enabled: value.length >= 2 }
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
      <Label className="text-xs">Brand Name</Label>
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input
          className="h-8 text-sm pl-8"
          placeholder="Search medicine..."
          value={value}
          onChange={e => { onChange(e.target.value); setOpen(true); }}
          onFocus={() => value.length >= 2 && setOpen(true)}
        />
      </div>
      {open && data && data.medicines.length > 0 && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-background border rounded-lg shadow-lg overflow-hidden">
          {data.medicines.map(med => (
            <button
              key={med.id}
              type="button"
              className="w-full text-left px-3 py-2 text-sm hover:bg-muted flex items-center justify-between gap-2"
              onClick={() => {
                onSelect(med.brandName || "", med.genericName || "", med.strength || "", med.dosageForm || "");
                setOpen(false);
              }}
            >
              <span className="font-medium">{med.brandName}</span>
              <span className="text-xs text-muted-foreground truncate">{med.genericName} · {med.strength} · {med.dosageForm}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
