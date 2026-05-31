import { useState } from "react";
import { useListPrescriptions, useGetPrescription } from "@workspace/api-client-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Search, FileText, Printer, User } from "lucide-react";

function PrescriptionDetail({ id }: { id: number }) {
  const { data: rx } = useGetPrescription(id);
  if (!rx) return <div className="py-8 text-center text-muted-foreground">Loading...</div>;
  return (
    <div className="space-y-4 print:text-black">
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div><span className="text-muted-foreground">Patient:</span> <strong>{rx.patientName}</strong></div>
        <div><span className="text-muted-foreground">Age/Gender:</span> <strong>{rx.patientAge ? `${rx.patientAge}yr` : ""} {rx.patientGender}</strong></div>
        <div><span className="text-muted-foreground">Phone:</span> <strong>{rx.patientPhone || "—"}</strong></div>
        <div><span className="text-muted-foreground">Date:</span> <strong>{rx.createdAt ? new Date(rx.createdAt).toLocaleDateString() : "—"}</strong></div>
        {rx.followUpDate && <div><span className="text-muted-foreground">Follow-up:</span> <strong>{rx.followUpDate}</strong></div>}
      </div>
      <Separator />
      <div>
        <p className="text-sm font-medium text-muted-foreground mb-1">Diagnosis</p>
        <p className="font-semibold">{rx.diagnosis}</p>
      </div>
      {rx.notes && (
        <div>
          <p className="text-sm font-medium text-muted-foreground mb-1">Clinical Notes</p>
          <p className="text-sm">{rx.notes}</p>
        </div>
      )}
      {rx.medicines && rx.medicines.length > 0 && (
        <div>
          <p className="text-sm font-bold mb-2 flex items-center gap-1"><FileText className="h-4 w-4" />Medicines</p>
          <div className="space-y-2">
            {rx.medicines.map((med: any, i: number) => (
              <div key={i} className="p-3 border rounded bg-muted/30">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{med.brandName} {med.strength}</p>
                    <p className="text-xs text-muted-foreground">{med.genericName} · {med.dosageForm}</p>
                  </div>
                  <Badge variant="outline" className="text-xs shrink-0">{med.frequency}</Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {med.dosage && `${med.dosage} · `}{med.duration}{med.instructions && ` · ${med.instructions}`}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function DoctorPatientsPage() {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [page, setPage] = useState(1);

  const { data } = useListPrescriptions({ search: search || undefined, page, limit: 20 });

  const prescriptions = data?.prescriptions || [];

  return (
    <DashboardLayout role="doctor">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Patient Prescriptions</h1>
          <p className="text-muted-foreground mt-1">View and manage past prescriptions</p>
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search by patient name, phone..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {prescriptions.length === 0 ? (
            <div className="col-span-3 text-center py-12 text-muted-foreground">
              <FileText className="h-10 w-10 mx-auto mb-3 opacity-30" />
              <p>No prescriptions found</p>
            </div>
          ) : prescriptions.map(rx => (
            <Card key={rx.id} className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setSelectedId(rx.id)}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <User className="h-4 w-4 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm truncate">{rx.patientName}</p>
                    <p className="text-xs text-muted-foreground">{rx.patientPhone || "—"}</p>
                    <p className="text-xs text-muted-foreground mt-1 truncate">{rx.diagnosis}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-3 pt-2 border-t">
                  <span className="text-xs text-muted-foreground">
                    {rx.createdAt ? new Date(rx.createdAt).toLocaleDateString() : "—"}
                  </span>
                  <Badge variant="secondary" className="text-xs">
                    {(rx.medicines as any[])?.length || 0} medicines
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {data && data.total > 20 && (
          <div className="flex justify-center gap-2">
            <Button variant="outline" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <span className="px-4 py-2 text-sm">Page {page}</span>
            <Button variant="outline" disabled={page >= Math.ceil(data.total / 20)} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        )}
      </div>

      <Dialog open={selectedId !== null} onOpenChange={() => setSelectedId(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Prescription Details</span>
              <Button variant="ghost" size="icon" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>
          {selectedId && <PrescriptionDetail id={selectedId} />}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
