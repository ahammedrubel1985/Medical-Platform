import { useGetDoctorProfile, useUpdateDoctor, useListDepartments, useListSpecialties, useListLocations } from "@workspace/api-client-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Edit2, Save } from "lucide-react";

export default function DoctorProfilePage() {
  const { toast } = useToast();
  const { data, refetch } = useGetDoctorProfile();
  const updateDoctor = useUpdateDoctor();
  const { data: departments } = useListDepartments();
  const { data: specialties } = useListSpecialties({ departmentId: undefined });
  const { data: locations } = useListLocations();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});

  const doctor = data?.doctor;

  useEffect(() => {
    if (doctor) {
      setForm({
        name: doctor.name || "",
        phone: doctor.phone || "",
        degree: doctor.degree || "",
        departmentId: doctor.departmentId ? String(doctor.departmentId) : "",
        specialtyId: doctor.specialtyId ? String(doctor.specialtyId) : "",
        locationId: doctor.locationId ? String(doctor.locationId) : "",
        chamberAddress: doctor.chamberAddress || "",
        visitingTime: doctor.visitingTime || "",
        consultationFee: doctor.consultationFee ? String(doctor.consultationFee) : "",
        about: doctor.about || "",
        education: doctor.education || "",
      });
    }
  }, [doctor]);

  const handleSave = async () => {
    try {
      await updateDoctor.mutateAsync({
        id: doctor!.id,
        data: {
          name: form.name,
          phone: form.phone,
          degree: form.degree,
          departmentId: form.departmentId ? Number(form.departmentId) : undefined,
          specialtyId: form.specialtyId ? Number(form.specialtyId) : undefined,
          locationId: form.locationId ? Number(form.locationId) : undefined,
          chamberAddress: form.chamberAddress,
          visitingTime: form.visitingTime,
          consultationFee: form.consultationFee ? Number(form.consultationFee) : undefined,
          about: form.about,
          education: form.education,
        }
      });
      toast({ title: "Profile updated" });
      setEditing(false);
      refetch();
    } catch {
      toast({ title: "Failed to update profile", variant: "destructive" });
    }
  };

  if (!doctor) return (
    <DashboardLayout role="doctor">
      <div className="py-12 text-center text-muted-foreground">Loading profile...</div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout role="doctor">
      <div className="space-y-6 max-w-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">My Profile</h1>
            <p className="text-muted-foreground mt-1">Manage your professional information</p>
          </div>
          <div className="flex gap-2">
            {editing ? (
              <>
                <Button variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
                <Button onClick={handleSave} disabled={updateDoctor.isPending}>
                  <Save className="mr-2 h-4 w-4" />{updateDoctor.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </>
            ) : (
              <Button variant="outline" onClick={() => setEditing(true)}>
                <Edit2 className="mr-2 h-4 w-4" />Edit Profile
              </Button>
            )}
          </div>
        </div>

        <Card>
          <CardHeader><CardTitle className="text-base">Personal Info</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Full Name</Label>
                {editing ? <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /> : <p className="text-sm font-medium pt-1">{doctor.name}</p>}
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                {editing ? <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /> : <p className="text-sm font-medium pt-1">{doctor.phone || "—"}</p>}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Degree(s)</Label>
              {editing ? <Input value={form.degree} onChange={e => setForm(f => ({ ...f, degree: e.target.value }))} /> : <p className="text-sm font-medium pt-1">{doctor.degree || "—"}</p>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Practice Details</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Department</Label>
                {editing ? (
                  <Select value={form.departmentId} onValueChange={v => setForm(f => ({ ...f, departmentId: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>{departments?.map(d => <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>)}</SelectContent>
                  </Select>
                ) : <p className="text-sm font-medium pt-1">{doctor.department?.name || "—"}</p>}
              </div>
              <div className="space-y-2">
                <Label>Specialty</Label>
                {editing ? (
                  <Select value={form.specialtyId} onValueChange={v => setForm(f => ({ ...f, specialtyId: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>{specialties?.filter(s => !form.departmentId || s.departmentId === Number(form.departmentId)).map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}</SelectContent>
                  </Select>
                ) : <p className="text-sm font-medium pt-1">{doctor.specialty?.name || "—"}</p>}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Location</Label>
                {editing ? (
                  <Select value={form.locationId} onValueChange={v => setForm(f => ({ ...f, locationId: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>{locations?.map(l => <SelectItem key={l.id} value={String(l.id)}>{l.name}</SelectItem>)}</SelectContent>
                  </Select>
                ) : <p className="text-sm font-medium pt-1">{doctor.location?.name || "—"}</p>}
              </div>
              <div className="space-y-2">
                <Label>Consultation Fee (৳)</Label>
                {editing ? <Input type="number" value={form.consultationFee} onChange={e => setForm(f => ({ ...f, consultationFee: e.target.value }))} /> : <p className="text-sm font-medium pt-1">৳{doctor.consultationFee || "—"}</p>}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Chamber Address</Label>
              {editing ? <Input value={form.chamberAddress} onChange={e => setForm(f => ({ ...f, chamberAddress: e.target.value }))} /> : <p className="text-sm font-medium pt-1">{doctor.chamberAddress || "—"}</p>}
            </div>
            <div className="space-y-2">
              <Label>Visiting Time</Label>
              {editing ? <Input value={form.visitingTime} onChange={e => setForm(f => ({ ...f, visitingTime: e.target.value }))} /> : <p className="text-sm font-medium pt-1">{doctor.visitingTime || "—"}</p>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">About & Education</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>About</Label>
              {editing ? <Textarea value={form.about} onChange={e => setForm(f => ({ ...f, about: e.target.value }))} rows={3} /> : <p className="text-sm text-muted-foreground pt-1">{doctor.about || "—"}</p>}
            </div>
            <div className="space-y-2">
              <Label>Education</Label>
              {editing ? <Textarea value={form.education} onChange={e => setForm(f => ({ ...f, education: e.target.value }))} rows={2} /> : <p className="text-sm text-muted-foreground pt-1">{doctor.education || "—"}</p>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">BMDC & Subscription</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><p className="text-muted-foreground">BMDC Number</p><p className="font-medium mt-1">{doctor.bmdcNumber || "—"}</p></div>
              <div><p className="text-muted-foreground">Validity (Years)</p><p className="font-medium mt-1">{doctor.bmdcValidityYears || "—"}</p></div>
              <div><p className="text-muted-foreground">Subscription Fee</p><p className="font-medium mt-1">৳{doctor.subscriptionFee || 0}</p></div>
              <div>
                <p className="text-muted-foreground">Approval Status</p>
                <Badge className="mt-1" variant={doctor.approvalStatus === "approved" ? "default" : doctor.approvalStatus === "pending" ? "secondary" : "destructive"}>
                  {doctor.approvalStatus}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
