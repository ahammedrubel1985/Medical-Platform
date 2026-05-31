import { useListSubscriptions, useUpdateSubscription } from "@workspace/api-client-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useState } from "react";
import { CheckCircle, CreditCard } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AdminSubscriptionsPage() {
  const { toast } = useToast();
  const [status, setStatus] = useState("");
  const { data, refetch } = useListSubscriptions({ status: status && status !== "all" ? status : undefined });
  const update = useUpdateSubscription();

  const handleMarkPaid = async (id: number) => {
    try {
      await update.mutateAsync({ id, data: { paymentStatus: "paid", status: "active" } });
      toast({ title: "Marked as paid" });
      refetch();
    } catch {
      toast({ title: "Error", variant: "destructive" });
    }
  };

  const subscriptions = data?.subscriptions || [];

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Subscriptions</h1>
          <p className="text-muted-foreground mt-1">Manage doctor subscription payments</p>
        </div>

        <div className="flex gap-3">
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-40"><SelectValue placeholder="All Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Card>
          <CardHeader><CardTitle className="text-base">Subscriptions ({subscriptions.length})</CardTitle></CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Doctor</TableHead>
                  <TableHead>BMDC Years</TableHead>
                  <TableHead>Fee</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Valid Until</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subscriptions.map(sub => (
                  <TableRow key={sub.id}>
                    <TableCell className="font-medium text-sm">{(sub as any).doctorName || `Doctor #${sub.doctorId}`}</TableCell>
                    <TableCell>{sub.bmdcValidityYears} yrs</TableCell>
                    <TableCell>
                      <span className={sub.fee === 0 ? "text-green-600 font-medium" : "font-medium"}>
                        {sub.fee === 0 ? "Free" : `৳${sub.fee}`}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={
                        sub.paymentStatus === "paid" ? "default" :
                        sub.paymentStatus === "free" ? "outline" : "secondary"
                      }>
                        {sub.paymentStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={sub.status === "active" ? "default" : "secondary"}>{sub.status}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">{sub.endDate || "—"}</TableCell>
                    <TableCell>
                      {sub.paymentStatus === "unpaid" && sub.fee! > 0 && (
                        <Button size="sm" variant="outline" className="text-green-600 border-green-300 hover:bg-green-50" onClick={() => handleMarkPaid(sub.id!)}>
                          <CheckCircle className="mr-1 h-3.5 w-3.5" />Mark Paid
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {subscriptions.length === 0 && (
              <div className="py-10 text-center text-muted-foreground">
                <CreditCard className="h-10 w-10 mx-auto mb-3 opacity-30" />
                <p>No subscriptions found</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
