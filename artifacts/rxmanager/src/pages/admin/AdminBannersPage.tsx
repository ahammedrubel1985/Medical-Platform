import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  useListBanners, useCreateBanner, useUpdateBanner, useDeleteBanner, getListBannersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Image, Plus, Pencil, Trash2, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Banner {
  id: number;
  title: string;
  imageUrl?: string | null;
  linkUrl?: string | null;
  description?: string | null;
  position?: string | null;
  size?: string | null;
  isActive: boolean;
  displayOrder?: number | null;
  priority?: number | null;
  startDate?: string | null;
  endDate?: string | null;
}

// Convert an ISO timestamp into the value a datetime-local input expects.
const toLocalInput = (iso?: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16);
};

const POSITIONS = [
  { value: "homepage_top", label: "Homepage — Top" },
  { value: "homepage_middle", label: "Homepage — Middle" },
  { value: "homepage_bottom", label: "Homepage — Bottom" },
  { value: "doctors_listing", label: "Doctors — Listing" },
  { value: "doctor_detail", label: "Doctor — Detail" },
];
const SIZES = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
];

const positionLabel = (v?: string | null) => POSITIONS.find(p => p.value === v)?.label ?? v ?? "—";

const emptyForm = {
  title: "", imageUrl: "", linkUrl: "", description: "",
  position: "homepage_top", size: "medium", isActive: true, displayOrder: "",
  priority: "", startDate: "", endDate: "",
};

export default function AdminBannersPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: banners } = useListBanners({ all: "true" });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListBannersQueryKey({ all: "true" }) });
  const createBanner = useCreateBanner({ mutation: { onSuccess: invalidate } });
  const updateBanner = useUpdateBanner({ mutation: { onSuccess: invalidate } });
  const deleteBanner = useDeleteBanner({ mutation: { onSuccess: invalidate } });

  const [dialog, setDialog] = useState(false);
  const [editBanner, setEditBanner] = useState<Banner | null>(null);
  const [form, setForm] = useState(emptyForm);

  const handleOpen = (banner?: Banner) => {
    if (banner) {
      setEditBanner(banner);
      setForm({
        title: banner.title, imageUrl: banner.imageUrl ?? "",
        linkUrl: banner.linkUrl ?? "", description: banner.description ?? "",
        position: banner.position ?? "homepage_top", size: banner.size ?? "medium",
        isActive: banner.isActive, displayOrder: banner.displayOrder?.toString() ?? "",
        priority: banner.priority?.toString() ?? "",
        startDate: toLocalInput(banner.startDate), endDate: toLocalInput(banner.endDate),
      });
    } else {
      setEditBanner(null);
      setForm(emptyForm);
    }
    setDialog(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: form.title, imageUrl: form.imageUrl,
      linkUrl: form.linkUrl || undefined, description: form.description || undefined,
      position: form.position, size: form.size,
      isActive: form.isActive, displayOrder: form.displayOrder ? Number(form.displayOrder) : undefined,
      priority: form.priority ? Number(form.priority) : undefined,
      startDate: form.startDate ? new Date(form.startDate).toISOString() : null,
      endDate: form.endDate ? new Date(form.endDate).toISOString() : null,
    };
    try {
      if (editBanner) {
        await updateBanner.mutateAsync({ id: editBanner.id, data: payload });
        toast({ title: "Banner updated" });
      } else {
        await createBanner.mutateAsync({ data: payload });
        toast({ title: "Banner created" });
      }
      setDialog(false);
    } catch { toast({ title: "Failed to save banner", variant: "destructive" }); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this banner?")) return;
    try { await deleteBanner.mutateAsync({ id }); toast({ title: "Deleted" }); }
    catch { toast({ title: "Failed to delete", variant: "destructive" }); }
  };

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Banners</h1>
            <p className="text-muted-foreground text-sm mt-1">Manage promotional banners across the site</p>
          </div>
          <Button size="sm" onClick={() => handleOpen()}>
            <Plus className="mr-1.5 h-3.5 w-3.5" />Add Banner
          </Button>
        </div>

        {!banners?.length ? (
          <Card><CardContent className="py-16 text-center">
            <Image className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-40" />
            <p className="text-muted-foreground">No banners yet. Create one to display on the site.</p>
          </CardContent></Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {banners.map(banner => (
              <Card key={banner.id} className={!banner.isActive ? "opacity-60" : ""}>
                <div className="aspect-[16/6] bg-muted rounded-t-lg overflow-hidden">
                  <img src={banner.imageUrl ?? ""} alt={banner.title} className="w-full h-full object-cover"
                    onError={e => { (e.target as HTMLImageElement).src = "https://placehold.co/400x150?text=Banner"; }} />
                </div>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-medium text-sm truncate">{banner.title}</p>
                    <Badge variant={banner.isActive ? "default" : "secondary"} className="text-xs shrink-0 ml-2">
                      {banner.isActive ? "Active" : "Hidden"}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    <Badge variant="outline" className="text-xs">{positionLabel(banner.position)}</Badge>
                    {banner.size && <Badge variant="outline" className="text-xs capitalize">{banner.size}</Badge>}
                    {banner.displayOrder != null && <Badge variant="outline" className="text-xs">Order {banner.displayOrder}</Badge>}
                    {banner.priority ? <Badge variant="outline" className="text-xs">Priority {banner.priority}</Badge> : null}
                    {(banner.startDate || banner.endDate) && (
                      <Badge variant="outline" className="text-xs">
                        {banner.startDate ? new Date(banner.startDate).toLocaleDateString() : "…"} – {banner.endDate ? new Date(banner.endDate).toLocaleDateString() : "…"}
                      </Badge>
                    )}
                  </div>
                  {banner.description && <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{banner.description}</p>}
                  {banner.linkUrl && (
                    <a href={banner.linkUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-primary hover:underline mb-3">
                      <ExternalLink className="h-3 w-3" />{banner.linkUrl}
                    </a>
                  )}
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => handleOpen(banner)}><Pencil className="h-3.5 w-3.5 mr-1" />Edit</Button>
                    <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDelete(banner.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editBanner ? "Edit Banner" : "Add Banner"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3 mt-2">
            <div className="space-y-1.5"><Label>Title *</Label><Input required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Summer Health Campaign" /></div>
            <div className="space-y-1.5"><Label>Image URL *</Label><Input required type="url" value={form.imageUrl} onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))} placeholder="https://..." /></div>
            <div className="space-y-1.5"><Label>Link URL</Label><Input type="url" value={form.linkUrl} onChange={e => setForm(f => ({ ...f, linkUrl: e.target.value }))} placeholder="https://..." /></div>
            <div className="space-y-1.5"><Label>Description</Label><Textarea rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Short description..." /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Position</Label>
                <Select value={form.position} onValueChange={v => setForm(f => ({ ...f, position: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{POSITIONS.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Size</Label>
                <Select value={form.size} onValueChange={v => setForm(f => ({ ...f, size: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{SIZES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Display Order</Label><Input type="number" value={form.displayOrder} onChange={e => setForm(f => ({ ...f, displayOrder: e.target.value }))} placeholder="1" /></div>
              <div className="space-y-1.5"><Label>Priority</Label><Input type="number" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))} placeholder="0" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Start date</Label><Input type="datetime-local" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>End date</Label><Input type="datetime-local" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} /></div>
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="bannerActive">Active</Label>
              <Switch id="bannerActive" checked={form.isActive} onCheckedChange={v => setForm(f => ({ ...f, isActive: v }))} />
            </div>
            <Button type="submit" className="w-full" disabled={createBanner.isPending || updateBanner.isPending}>
              {editBanner ? "Update Banner" : "Create Banner"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
