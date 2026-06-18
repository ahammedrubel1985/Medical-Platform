import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  useListAdminAdvertisements, useCreateAdvertisement, useUpdateAdvertisement,
  useDeleteAdvertisement, getListAdminAdvertisementsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Megaphone, Plus, Pencil, Trash2, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Ad {
  id: number;
  title: string;
  imageUrl: string;
  linkUrl?: string | null;
  location: string;
  priority?: number;
  startDate?: string | null;
  endDate?: string | null;
  isActive: boolean;
}

const LOCATIONS = [
  { value: "homepage_hero", label: "Homepage — Hero" },
  { value: "homepage_middle", label: "Homepage — Middle" },
  { value: "homepage_bottom", label: "Homepage — Bottom" },
];

const emptyForm = {
  title: "", imageUrl: "", linkUrl: "", location: "homepage_middle",
  priority: "0", startDate: "", endDate: "", isActive: true,
};

export default function AdminAdvertisementsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: ads } = useListAdminAdvertisements();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListAdminAdvertisementsQueryKey() });
  const createAd = useCreateAdvertisement({ mutation: { onSuccess: invalidate } });
  const updateAd = useUpdateAdvertisement({ mutation: { onSuccess: invalidate } });
  const deleteAd = useDeleteAdvertisement({ mutation: { onSuccess: invalidate } });

  const [dialog, setDialog] = useState(false);
  const [editAd, setEditAd] = useState<Ad | null>(null);
  const [form, setForm] = useState(emptyForm);

  const handleOpen = (ad?: Ad) => {
    if (ad) {
      setEditAd(ad);
      setForm({
        title: ad.title, imageUrl: ad.imageUrl, linkUrl: ad.linkUrl ?? "",
        location: ad.location, priority: String(ad.priority ?? 0),
        startDate: ad.startDate ?? "", endDate: ad.endDate ?? "", isActive: ad.isActive,
      });
    } else {
      setEditAd(null);
      setForm(emptyForm);
    }
    setDialog(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: form.title, imageUrl: form.imageUrl, linkUrl: form.linkUrl || undefined,
      location: form.location, priority: Number(form.priority) || 0,
      startDate: form.startDate || undefined, endDate: form.endDate || undefined,
      isActive: form.isActive,
    };
    try {
      if (editAd) {
        await updateAd.mutateAsync({ id: editAd.id, data: payload });
        toast({ title: "Advertisement updated" });
      } else {
        await createAd.mutateAsync({ data: payload });
        toast({ title: "Advertisement created" });
      }
      setDialog(false);
    } catch { toast({ title: "Failed to save", variant: "destructive" }); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this advertisement?")) return;
    try { await deleteAd.mutateAsync({ id }); toast({ title: "Deleted" }); }
    catch { toast({ title: "Failed to delete", variant: "destructive" }); }
  };

  const locationLabel = (v: string) => LOCATIONS.find(l => l.value === v)?.label ?? v;

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Advertisements</h1>
            <p className="text-muted-foreground text-sm mt-1">Time-windowed promotional blocks shown across the site</p>
          </div>
          <Button size="sm" onClick={() => handleOpen()}>
            <Plus className="mr-1.5 h-3.5 w-3.5" />Add Ad
          </Button>
        </div>

        {!ads?.length ? (
          <Card><CardContent className="py-16 text-center">
            <Megaphone className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-40" />
            <p className="text-muted-foreground">No advertisements yet.</p>
          </CardContent></Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ads.map(ad => (
              <Card key={ad.id} className={!ad.isActive ? "opacity-60" : ""}>
                <div className="aspect-[16/6] bg-muted rounded-t-lg overflow-hidden">
                  <img src={ad.imageUrl} alt={ad.title} className="w-full h-full object-cover"
                    onError={e => { (e.target as HTMLImageElement).src = "https://placehold.co/400x150?text=Ad"; }} />
                </div>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-medium text-sm truncate">{ad.title}</p>
                    <Badge variant={ad.isActive ? "default" : "secondary"} className="text-xs shrink-0 ml-2">
                      {ad.isActive ? "Active" : "Hidden"}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    <Badge variant="outline" className="text-xs">{locationLabel(ad.location)}</Badge>
                    <Badge variant="outline" className="text-xs">Priority {ad.priority}</Badge>
                  </div>
                  {(ad.startDate || ad.endDate) && (
                    <p className="text-xs text-muted-foreground mb-2">
                      {ad.startDate || "—"} {"→"} {ad.endDate || "—"}
                    </p>
                  )}
                  {ad.linkUrl && (
                    <a href={ad.linkUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-primary hover:underline mb-3">
                      <ExternalLink className="h-3 w-3" />{ad.linkUrl}
                    </a>
                  )}
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => handleOpen(ad)}><Pencil className="h-3.5 w-3.5 mr-1" />Edit</Button>
                    <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDelete(ad.id)}>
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
          <DialogHeader><DialogTitle>{editAd ? "Edit Advertisement" : "Add Advertisement"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3 mt-2">
            <div className="space-y-1.5"><Label>Title *</Label><Input required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Pharmacy promo" /></div>
            <div className="space-y-1.5"><Label>Image URL *</Label><Input required type="url" value={form.imageUrl} onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))} placeholder="https://..." /></div>
            <div className="space-y-1.5"><Label>Link URL</Label><Input type="url" value={form.linkUrl} onChange={e => setForm(f => ({ ...f, linkUrl: e.target.value }))} placeholder="https://..." /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Location</Label>
                <Select value={form.location} onValueChange={v => setForm(f => ({ ...f, location: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {LOCATIONS.map(l => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Priority</Label><Input type="number" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Start Date</Label><Input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>End Date</Label><Input type="date" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} /></div>
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="adActive">Active</Label>
              <Switch id="adActive" checked={form.isActive} onCheckedChange={v => setForm(f => ({ ...f, isActive: v }))} />
            </div>
            <Button type="submit" className="w-full" disabled={createAd.isPending || updateAd.isPending}>
              {editAd ? "Update Advertisement" : "Create Advertisement"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
