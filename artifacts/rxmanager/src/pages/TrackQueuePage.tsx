import { useState } from "react";
import { useTrackAppointment } from "@workspace/api-client-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Phone, Clock, MapPin, Activity } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function TrackQueuePage() {
  const { toast } = useToast();
  const [phone, setPhone] = useState("");
  const [searched, setSearched] = useState(false);

  const { data, isLoading, refetch } = useTrackAppointment({ phone }, {
    query: { enabled: false }
  });

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;
    setSearched(true);
    try {
      await refetch();
    } catch {
      toast({ title: "Error", description: "Could not find appointments for this number.", variant: "destructive" });
    }
  };

  const statusColor: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
    confirmed: "bg-blue-100 text-blue-800 border-blue-200",
    completed: "bg-green-100 text-green-800 border-green-200",
    cancelled: "bg-red-100 text-red-800 border-red-200",
  };

  return (
    <PublicLayout>
      <div className="container mx-auto px-4 py-12 max-w-lg">
        <div className="text-center mb-10">
          <Activity className="h-12 w-12 text-primary mx-auto mb-4" />
          <h1 className="text-3xl font-bold mb-2">Track Your Queue</h1>
          <p className="text-muted-foreground">Enter your phone number to check your appointment status</p>
        </div>

        <Card className="mb-6">
          <CardContent className="p-6">
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="phone"
                    className="pl-9"
                    placeholder="01711XXXXXX"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    required
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Searching..." : "Track Appointment"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {searched && !isLoading && (
          <>
            {!data || data.appointments.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  <p className="text-lg font-medium">No appointments found</p>
                  <p className="text-sm mt-1">No upcoming appointments found for this phone number.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">{data.appointments.length} appointment(s) found</p>
                {data.appointments.map((appt, idx) => (
                  <Card key={idx} className="overflow-hidden">
                    <div className="h-1 bg-primary" />
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-semibold">{appt.doctorName}</h3>
                          <p className="text-sm text-muted-foreground">{appt.specialty}</p>
                        </div>
                        <div className="text-right">
                          <div className="text-3xl font-bold text-primary">#{appt.serialNo}</div>
                          <div className="text-xs text-muted-foreground">Serial No.</div>
                        </div>
                      </div>
                      <div className="space-y-2 text-sm text-muted-foreground">
                        {appt.chamberAddress && (
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            <span>{appt.chamberAddress}</span>
                          </div>
                        )}
                        {appt.appointmentDate && (
                          <div className="flex items-center gap-2">
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                            <span>{appt.appointmentDate}</span>
                          </div>
                        )}
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <span className={`text-xs font-medium px-2 py-1 rounded-full border ${statusColor[appt.status || "pending"]}`}>
                          {(appt.status || "pending").charAt(0).toUpperCase() + (appt.status || "pending").slice(1)}
                        </span>
                        {appt.queuePosition != null && (
                          <span className="text-sm text-muted-foreground">
                            Queue position: <strong>{appt.queuePosition}</strong>
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </PublicLayout>
  );
}
