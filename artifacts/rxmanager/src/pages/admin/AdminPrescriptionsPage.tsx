import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useListAdminPrescriptions, type Prescription } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu as DM, DropdownMenuContent as DMC, DropdownMenuItem as DMI, DropdownMenuTrigger as DMT } from "@/components/ui/dropdown-menu";
import { ClipboardList, Search, Download, ChevronLeft, ChevronRight, Eye } from "lucide-react";
import { exportToCsv, exportToExcel, exportToPdf } from "@/lib/export";
import { useToast } from "@/hooks/use-toast";

const PAGE_SIZE = 20;

export default function AdminPrescriptionsPage() {
  const { toast } = useToast();
  const [filters, setFilters] = useState({ patientName: "", patientPhone: "", referenceNo: "", dateFrom: "", dateTo: "" });
  const [applied, setApplied] = useState(filters);
  const [page, setPage] = useState(1);
  const [viewRx, setViewRx] = useState<Prescription | null>(null);

  const params = {
    page, limit: PAGE_SIZE,
    ...(applied.patientName ? { patientName: applied.patientName } : {}),
    ...(applied.patientPhone ? { patientPhone: applied.patientPhone } : {}),
    ...(applied.referenceNo ? { referenceNo: applied.referenceNo } : {}),
    ...(applied.dateFrom ? { dateFrom: applied.dateFrom } : {}),
    ...(applied.dateTo ? { dateTo: applied.dateTo } : {}),
  };
  const { data } = useListAdminPrescriptions(params);
  const prescriptions = data?.prescriptions ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setApplied(filters);
    setPage(1);
  };

  const exportRows = () => prescriptions.map(p => ({
    Reference: p.referenceNo ?? "",
    Patient: p.patientName,
    Phone: p.patientPhone ?? "",
    Age: p.patientAge ?? "",
    Gender: p.patientGender ?? "",
    Doctor: p.doctorName ?? "",
    Diagnosis: p.diagnosis ?? "",
    Date: new Date(p.createdAt).toLocaleDateString(),
  }));

  const doExport = (fmt: "csv" | "excel" | "pdf") => {
    const rows = exportRows();
    if (!rows.length) { toast({ title: "Nothing to export", variant: "destructive" }); return; }
    if (fmt === "csv") exportToCsv("prescriptions", rows);
    else if (fmt === "excel") exportToExcel("prescriptions", rows);
    else exportToPdf("Prescriptions", Object.keys(rows[0]), rows.map(r => Object.values(r) as (string | number)[]));
  };

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2"><ClipboardList className="h-6 w-6 text-primary" />Prescription Repository</h1>
            <p className="text-muted-foreground text-sm mt-1">Search and export prescriptions across all doctors</p>
          </div>
          <DM>
            <DMT asChild><Button variant="outline" size="sm"><Download className="h-4 w-4 mr-1.5" />Export</Button></DMT>
            <DMC align="end">
              <DMI onClick={() => doExport("csv")}>CSV</DMI>
              <DMI onClick={() => doExport("excel")}>Excel (.xlsx)</DMI>
              <DMI onClick={() => doExport("pdf")}>PDF</DMI>
            </DMC>
          </DM>
        </div>

        <Card>
          <CardContent className="p-4">
            <form onSubmit={handleSearch} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="space-y-1.5"><Label className="text-xs">Patient name</Label><Input value={filters.patientName} onChange={e => setFilters(f => ({ ...f, patientName: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label className="text-xs">Phone</Label><Input value={filters.patientPhone} onChange={e => setFilters(f => ({ ...f, patientPhone: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label className="text-xs">Reference No</Label><Input value={filters.referenceNo} onChange={e => setFilters(f => ({ ...f, referenceNo: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label className="text-xs">From</Label><Input type="date" value={filters.dateFrom} onChange={e => setFilters(f => ({ ...f, dateFrom: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label className="text-xs">To</Label><Input type="date" value={filters.dateTo} onChange={e => setFilters(f => ({ ...f, dateTo: e.target.value }))} /></div>
              <div className="sm:col-span-2 lg:col-span-5">
                <Button type="submit" size="sm"><Search className="h-4 w-4 mr-1.5" />Search</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            {!prescriptions.length ? (
              <div className="py-16 text-center text-muted-foreground">No prescriptions found.</div>
            ) : (
              <div className="divide-y">
                {prescriptions.map(p => (
                  <div key={p.id} className="flex items-center gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm truncate">{p.patientName}</p>
                        {p.referenceNo && <Badge variant="outline" className="text-xs shrink-0">{p.referenceNo}</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {p.patientPhone ?? "—"} · Dr. {p.doctorName ?? "—"} · {new Date(p.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setViewRx(p)}><Eye className="h-4 w-4 mr-1" />View</Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center justify-between">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="h-4 w-4 mr-1" />Prev</Button>
          <span className="text-sm text-muted-foreground">Page {page} of {totalPages} · {total} total</span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next<ChevronRight className="h-4 w-4 ml-1" /></Button>
        </div>
      </div>

      <Dialog open={!!viewRx} onOpenChange={o => !o && setViewRx(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{viewRx?.referenceNo ?? "Prescription"}</DialogTitle></DialogHeader>
          {viewRx && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-muted-foreground">Patient:</span> {viewRx.patientName}</div>
                <div><span className="text-muted-foreground">Phone:</span> {viewRx.patientPhone ?? "—"}</div>
                <div><span className="text-muted-foreground">Age:</span> {viewRx.patientAge ?? "—"}</div>
                <div><span className="text-muted-foreground">Gender:</span> {viewRx.patientGender ?? "—"}</div>
                <div><span className="text-muted-foreground">Doctor:</span> Dr. {viewRx.doctorName ?? "—"}</div>
                <div><span className="text-muted-foreground">Date:</span> {new Date(viewRx.createdAt).toLocaleDateString()}</div>
              </div>
              {viewRx.chiefComplaint && <p><span className="text-muted-foreground">Complaint:</span> {viewRx.chiefComplaint}</p>}
              {viewRx.diagnosis && <p><span className="text-muted-foreground">Diagnosis:</span> {viewRx.diagnosis}</p>}
              {!!viewRx.items?.length && (
                <div>
                  <p className="text-muted-foreground mb-1">Medicines:</p>
                  <ul className="list-disc pl-5 space-y-0.5">
                    {viewRx.items.map((it, i) => (
                      <li key={i}>{it.medicineName} {it.strength ?? ""} {it.dose ? `— ${it.dose}` : ""} {it.duration ? `(${it.duration})` : ""}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
