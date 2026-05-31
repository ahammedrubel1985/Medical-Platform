import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import NotFound from "@/pages/not-found";
import HomePage from "@/pages/HomePage";
import DoctorsPage from "@/pages/DoctorsPage";
import DoctorDetailPage from "@/pages/DoctorDetailPage";
import LoginPage from "@/pages/LoginPage";
import DoctorRegisterPage from "@/pages/DoctorRegisterPage";
import TrackQueuePage from "@/pages/TrackQueuePage";
import QueueDisplayPage from "@/pages/QueueDisplayPage";
import DoctorDashboardPage from "@/pages/doctor/DoctorDashboardPage";
import DoctorAppointmentsPage from "@/pages/doctor/DoctorAppointmentsPage";
import DoctorQueuePage from "@/pages/doctor/DoctorQueuePage";
import NewPrescriptionPage from "@/pages/doctor/NewPrescriptionPage";
import DoctorPatientsPage from "@/pages/doctor/DoctorPatientsPage";
import DoctorProfilePage from "@/pages/doctor/DoctorProfilePage";
import AdminDashboardPage from "@/pages/admin/AdminDashboardPage";
import AdminDoctorsPage from "@/pages/admin/AdminDoctorsPage";
import AdminPendingDoctorsPage from "@/pages/admin/AdminPendingDoctorsPage";
import AdminSubscriptionsPage from "@/pages/admin/AdminSubscriptionsPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function Router() {
  return (
    <Switch>
      {/* Public */}
      <Route path="/" component={HomePage} />
      <Route path="/doctors" component={DoctorsPage} />
      <Route path="/doctors/:id" component={DoctorDetailPage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/doctor-register" component={DoctorRegisterPage} />
      <Route path="/track" component={TrackQueuePage} />
      <Route path="/queue-display" component={QueueDisplayPage} />

      {/* Doctor Dashboard */}
      <Route path="/doctor/dashboard" component={DoctorDashboardPage} />
      <Route path="/doctor/appointments" component={DoctorAppointmentsPage} />
      <Route path="/doctor/queue" component={DoctorQueuePage} />
      <Route path="/doctor/new-prescription" component={NewPrescriptionPage} />
      <Route path="/doctor/patients" component={DoctorPatientsPage} />
      <Route path="/doctor/profile" component={DoctorProfilePage} />

      {/* Admin Panel */}
      <Route path="/admin/dashboard" component={AdminDashboardPage} />
      <Route path="/admin/doctors" component={AdminDoctorsPage} />
      <Route path="/admin/pending-doctors" component={AdminPendingDoctorsPage} />
      <Route path="/admin/subscriptions" component={AdminSubscriptionsPage} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
