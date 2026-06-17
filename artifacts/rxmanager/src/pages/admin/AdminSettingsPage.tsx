import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useGetEmailSettings, useGetAppSettings, useUpdateAppSettings, getGetAppSettingsQueryKey, useAdminResetPassword } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Mail, MessageSquare, ShieldCheck, Settings, Globe, Bell, QrCode, KeyRound } from "lucide-react";

export default function AdminSettingsPage() {
  const { toast } = useToast();
  const { data: emailSettings } = useGetEmailSettings();
  const { data: appSettings } = useGetAppSettings();
  const queryClient = useQueryClient();
  const adminResetMut = useAdminResetPassword();
  const [resetEmail, setResetEmail] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");

  const handleAdminReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetNewPassword.length < 6) {
      toast({ title: "Password must be at least 6 characters", variant: "destructive" });
      return;
    }
    try {
      await adminResetMut.mutateAsync({ data: { email: resetEmail, newPassword: resetNewPassword } });
      toast({ title: "Password reset successfully" });
      setResetEmail("");
      setResetNewPassword("");
    } catch (err: any) {
      toast({
        title: err?.message?.includes("404") ? "No user with that email" : "Failed to reset password",
        variant: "destructive",
      });
    }
  };
  const updateAppSettings = useUpdateAppSettings({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetAppSettingsQueryKey() }),
    },
  });
  const qrEnabled = appSettings?.prescriptionQrEnabled ?? true;

  const envVars = [
    { key: "SMTP_HOST", desc: "SMTP server hostname", example: "smtp.gmail.com", required: true },
    { key: "SMTP_PORT", desc: "SMTP port", example: "587", required: true },
    { key: "SMTP_USER", desc: "SMTP username / email", example: "noreply@yourdomain.com", required: true },
    { key: "SMTP_PASS", desc: "SMTP password or app password", example: "••••••••", required: true },
    { key: "SMTP_FROM_EMAIL", desc: "From email address", example: "noreply@qrx.com.bd", required: false },
    { key: "SMTP_FROM_NAME", desc: "Display name for sent emails", example: "QRX", required: false },
    { key: "SMTP_ENABLED", desc: "Enable email sending (set to 'true')", example: "true", required: false },
    { key: "SMS_PROVIDER", desc: "SMS provider name", example: "twilio / infobip / ssl_commerz", required: false },
    { key: "SMS_API_KEY", desc: "SMS provider API key", example: "••••••••", required: false },
    { key: "SESSION_SECRET", desc: "Express session secret (set and keep secure)", example: "••••••••", required: true },
  ];

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Settings className="h-6 w-6" />System Settings</h1>
          <p className="text-muted-foreground text-sm mt-1">Platform configuration and integration status</p>
        </div>

        {/* Email Status */}
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Mail className="h-4 w-4 text-primary" />Email Notifications</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-muted/40 rounded-lg">
              <div>
                <p className="font-medium text-sm">SMTP Status</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {emailSettings?.configured ? `Configured — From: ${emailSettings.fromEmail}` : "Not configured — Set SMTP_HOST environment variable"}
                </p>
              </div>
              <Badge variant={emailSettings?.configured ? (emailSettings.enabled ? "default" : "secondary") : "destructive"}>
                {emailSettings?.configured ? (emailSettings.enabled ? "Active" : "Disabled") : "Not Set"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              When configured, appointment confirmation emails are automatically sent to patients who provide an email address during booking.
            </p>
          </CardContent>
        </Card>

        {/* SMS Status */}
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><MessageSquare className="h-4 w-4 text-primary" />SMS Notifications</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-muted/40 rounded-lg">
              <div>
                <p className="font-medium text-sm">SMS Status</p>
                <p className="text-xs text-muted-foreground mt-0.5">Architecture ready — set SMS_PROVIDER and SMS_API_KEY to enable</p>
              </div>
              <Badge variant="secondary">Architecture Ready</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              SMS logs are created for every appointment booking. Provider integration is triggered by setting SMS_PROVIDER and SMS_API_KEY environment variables.
            </p>
          </CardContent>
        </Card>

        {/* Prescription QR Toggle */}
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><QrCode className="h-4 w-4 text-primary" />Prescription QR Code</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-muted/40 rounded-lg">
              <div className="pr-4">
                <p className="font-medium text-sm">Show QR on printed prescriptions</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Global control. A QR only prints when both this and the doctor's own setting are on.
                </p>
              </div>
              <Switch
                checked={qrEnabled}
                disabled={updateAppSettings.isPending}
                onCheckedChange={v => updateAppSettings.mutate({ data: { prescriptionQrEnabled: v } })}
              />
            </div>
          </CardContent>
        </Card>

        {/* Admin Password Reset */}
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><KeyRound className="h-4 w-4 text-primary" />Reset User Password</CardTitle></CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-3">
              Reset the password for any user (doctor, assistant, or admin) by email. Use this when a user is locked out.
            </p>
            <form onSubmit={handleAdminReset} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <div className="space-y-1.5">
                <Label htmlFor="reset-email">User email</Label>
                <Input id="reset-email" type="email" placeholder="user@email.com"
                  value={resetEmail} onChange={e => setResetEmail(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reset-pass">New password</Label>
                <Input id="reset-pass" type="text" placeholder="Min 6 characters"
                  value={resetNewPassword} onChange={e => setResetNewPassword(e.target.value)} required />
              </div>
              <Button type="submit" disabled={adminResetMut.isPending}>
                <KeyRound className="h-4 w-4 mr-1.5" /> Reset
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Environment Variables Guide */}
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Globe className="h-4 w-4 text-primary" />Environment Variables</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Configure these in the Replit Secrets panel (Tools → Secrets) or via your deployment environment:
            </p>
            <div className="space-y-2">
              {envVars.map(v => (
                <div key={v.key} className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg border">
                  <code className="text-xs font-mono bg-background px-2 py-1 rounded border text-primary shrink-0 mt-0.5">{v.key}</code>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium">{v.desc}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Example: <code className="text-xs">{v.example}</code></p>
                  </div>
                  <Badge variant={v.required ? "destructive" : "outline"} className="text-xs shrink-0">
                    {v.required ? "Required" : "Optional"}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Features Overview */}
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Bell className="h-4 w-4 text-primary" />Platform Features</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { name: "Doctor Directory", status: "active", desc: "International search with filters" },
                { name: "Online Booking", status: "active", desc: "No-account appointment booking" },
                { name: "Live Queue", status: "active", desc: "Real-time queue display" },
                { name: "Doctor Network", status: "active", desc: "Connect & chat between doctors" },
                { name: "Prescription Writer", status: "active", desc: "Professional Rx management" },
                { name: "Reviews System", status: "active", desc: "Patient reviews with moderation" },
                { name: "Email Notifications", status: emailSettings?.configured ? "active" : "setup_required", desc: "Appointment confirmations" },
                { name: "SMS Notifications", status: "architecture_ready", desc: "Requires provider API key" },
                { name: "Shop", status: "active", desc: "Medical products store" },
                { name: "Admin Panel", status: "active", desc: "Full platform management" },
              ].map(f => (
                <div key={f.name} className="flex items-center gap-3 p-2.5 border rounded-lg">
                  <ShieldCheck className={`h-4 w-4 shrink-0 ${f.status === "active" ? "text-green-500" : f.status === "architecture_ready" ? "text-blue-500" : "text-amber-500"}`} />
                  <div>
                    <p className="text-xs font-medium">{f.name}</p>
                    <p className="text-xs text-muted-foreground">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
