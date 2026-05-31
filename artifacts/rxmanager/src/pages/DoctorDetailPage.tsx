import { useState } from "react";
import { useParams } from "wouter";
import { useGetDoctor, useCreateAppointment } from "@workspace/api-client-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Stethoscope, MapPin, Clock, Star, GraduationCap, Phone, Calendar, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function DoctorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { data: doctor, isLoading } = useGetDoctor(Number(id));
  const createAppt = useCreateAppointment();

  const [showForm, setShowForm] = useState(false);
  const [successData, setSuccessData] = useState<{ serialNo: number; appointmentDate: string } | null>(null);
  const [form, setForm] = useState({
    patientName: "", patientPhone: "", patientAge: "", patientGender: "Male", complaint: "", appointmentDate: new Date().toISOString().split("T")[0]
  });

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const result = await createAppt.mutateAsync({
        data: {
          doctorId: Number(id),
          patientName: form.patientName,
          patientPhone: form.patientPhone,
          patientAge: Number(form.patientAge),
          patientGender: form.patientGender,
          complaint: form.complaint,
          appointmentDate: form.appointmentDate,
        }
      });
      setSuccessData({ serialNo: result.serialNo!, appointmentDate: result.appointmentDate! });
      setShowForm(false);
    } catch {
      toast({ title: "Booking failed", description: "Please try again.", variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <PublicLayout>
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <Skeleton className="h-64 mb-4" /><Skeleton className="h-40" />
        </div>
      </PublicLayout>
    );
  }

  if (!doctor) return <PublicLayout><div className="container py-20 text-center text-muted-foreground">Doctor not found.</div></PublicLayout>;

  return (
    <PublicLayout>
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <Card className="mb-6">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col sm:flex-row gap-6">
              <div className="flex-shrink-0">
                <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center">
                  <Stethoscope className="h-12 w-12 text-primary" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold">{doctor.name}</h1>
                    <p className="text-muted-foreground mt-1">{doctor.degree}</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {doctor.department && <Badge>{doctor.department.name}</Badge>}
                      {doctor.specialty && <Badge variant="outline">{doctor.specialty.name}</Badge>}
                    </div>
                  </div>
                  <Button size="lg" onClick={() => setShowForm(true)} className="shrink-0">
                    <Calendar className="mr-2 h-4 w-4" />
                    Book Appointment
                  </Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-sm text-muted-foreground">
                  {doctor.chamberAddress && (
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                      <span>{doctor.chamberAddress}</span>
                    </div>
                  )}
                  {doctor.visitingTime && (
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 shrink-0 text-primary" />
                      <span>{doctor.visitingTime}</span>
                    </div>
                  )}
                  {doctor.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 shrink-0 text-primary" />
                      <span>{doctor.phone}</span>
                    </div>
                  )}
                  {doctor.experience != null && (
                    <div className="flex items-center gap-2">
                      <Star className="h-4 w-4 shrink-0 text-amber-500 fill-amber-500" />
                      <span>{doctor.experience} years experience</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main Info */}
          <div className="md:col-span-2 space-y-6">
            {doctor.about && (
              <Card>
                <CardHeader><CardTitle>About</CardTitle></CardHeader>
                <CardContent><p className="text-muted-foreground leading-relaxed">{doctor.about}</p></CardContent>
              </Card>
            )}
            {doctor.education && (
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><GraduationCap className="h-5 w-5" />Education</CardTitle></CardHeader>
                <CardContent>
                  {doctor.education.split(";").map((edu, i) => (
                    <div key={i} className="flex items-start gap-2 mb-2 last:mb-0">
                      <CheckCircle2 className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                      <span className="text-muted-foreground">{edu.trim()}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <Card>
              <CardContent className="p-5">
                <div className="text-center mb-4">
                  <div className="text-3xl font-bold text-primary">৳{doctor.consultationFee}</div>
                  <div className="text-sm text-muted-foreground mt-1">Consultation fee</div>
                </div>
                <Separator className="my-4" />
                <Button className="w-full" size="lg" onClick={() => setShowForm(true)}>
                  <Calendar className="mr-2 h-4 w-4" />
                  Book Appointment
                </Button>
                <Button variant="outline" className="w-full mt-2" asChild>
                  <a href={`/queue-display?doctorId=${doctor.id}`} target="_blank" rel="noreferrer">
                    View Live Queue (TV)
                  </a>
                </Button>
              </CardContent>
            </Card>
            {doctor.bmdcNumber && (
              <Card>
                <CardContent className="p-4 text-sm space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">BMDC No.</span>
                    <span className="font-medium">{doctor.bmdcNumber}</span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Booking Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Book Appointment with {doctor.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleBook} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label htmlFor="patientName">Full Name *</Label>
              <Input id="patientName" required value={form.patientName} onChange={e => setForm(f => ({ ...f, patientName: e.target.value }))} placeholder="Mohammad Rafiq" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="patientPhone">Phone Number *</Label>
              <Input id="patientPhone" required value={form.patientPhone} onChange={e => setForm(f => ({ ...f, patientPhone: e.target.value }))} placeholder="01711111111" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="patientAge">Age</Label>
                <Input id="patientAge" type="number" min="1" max="120" value={form.patientAge} onChange={e => setForm(f => ({ ...f, patientAge: e.target.value }))} placeholder="35" />
              </div>
              <div className="space-y-2">
                <Label>Gender</Label>
                <Select value={form.patientGender} onValueChange={v => setForm(f => ({ ...f, patientGender: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="appointmentDate">Date *</Label>
              <Input id="appointmentDate" type="date" required value={form.appointmentDate} min={new Date().toISOString().split("T")[0]} onChange={e => setForm(f => ({ ...f, appointmentDate: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="complaint">Chief Complaint</Label>
              <Textarea id="complaint" value={form.complaint} onChange={e => setForm(f => ({ ...f, complaint: e.target.value }))} placeholder="Brief description of symptoms..." rows={3} />
            </div>
            <Button type="submit" className="w-full" disabled={createAppt.isPending}>
              {createAppt.isPending ? "Booking..." : "Confirm Booking"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Success Dialog */}
      <Dialog open={!!successData} onOpenChange={() => setSuccessData(null)}>
        <DialogContent className="max-w-sm text-center">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-center gap-2 text-green-600">
              <CheckCircle2 className="h-6 w-6" />
              Booking Confirmed!
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <div className="text-6xl font-bold text-primary my-4">#{successData?.serialNo}</div>
            <p className="text-muted-foreground">Your serial number</p>
            <p className="mt-2 text-sm">Appointment Date: <strong>{successData?.appointmentDate}</strong></p>
            <p className="mt-1 text-sm text-muted-foreground">Please arrive on time and show this serial number.</p>
          </div>
          <Button onClick={() => setSuccessData(null)} className="w-full">Done</Button>
        </DialogContent>
      </Dialog>
    </PublicLayout>
  );
}
