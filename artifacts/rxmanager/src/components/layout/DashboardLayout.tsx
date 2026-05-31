import { ReactNode, useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { 
  Stethoscope, 
  LogOut, 
  Menu, 
  LayoutDashboard, 
  Users, 
  Calendar, 
  Settings, 
  ClipboardPlus,
  Activity,
  MapPin,
  List,
  Building,
  CreditCard,
  Image as ImageIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface DashboardLayoutProps {
  children: ReactNode;
  role: "doctor" | "admin";
}

export function DashboardLayout({ children, role }: DashboardLayoutProps) {
  const { user, logout, isLoading } = useAuth();
  const [location, setLocation] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Redirect if not authorized
  useEffect(() => {
    if (!isLoading && (!user || user.role !== role)) {
      setLocation("/login");
    }
  }, [user, role, isLoading, setLocation]);

  if (isLoading || !user) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  const doctorNavItems = [
    { name: "Dashboard", href: "/doctor/dashboard", icon: LayoutDashboard },
    { name: "Appointments", href: "/doctor/appointments", icon: Calendar },
    { name: "Live Queue", href: "/doctor/queue", icon: Activity },
    { name: "New Prescription", href: "/doctor/new-prescription", icon: ClipboardPlus },
    { name: "Patients", href: "/doctor/patients", icon: Users },
    { name: "My Profile", href: "/doctor/profile", icon: Settings },
  ];

  const adminNavItems = [
    { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
    { name: "All Doctors", href: "/admin/doctors", icon: Users },
    { name: "Pending Approvals", href: "/admin/pending-doctors", icon: ClipboardPlus },
    { name: "Subscriptions", href: "/admin/subscriptions", icon: CreditCard },
    { name: "Appointments", href: "/admin/appointments", icon: Calendar },
    { name: "Departments", href: "/admin/departments", icon: Building },
    { name: "Specialties", href: "/admin/specialties", icon: List },
    { name: "Locations", href: "/admin/locations", icon: MapPin },
    { name: "Banners", href: "/admin/banners", icon: ImageIcon },
    { name: "Settings", href: "/admin/settings", icon: Settings },
  ];

  const navItems = role === "doctor" ? doctorNavItems : adminNavItems;

  return (
    <div className="flex min-h-screen bg-muted/40">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-50 w-64 hidden flex-col border-r bg-sidebar md:flex">
        <div className="flex h-14 items-center border-b px-6">
          <Link href="/" className="flex items-center gap-2 text-sidebar-foreground">
            <Stethoscope className="h-6 w-6 text-primary" />
            <span className="font-bold">{role === "admin" ? "Admin Panel" : "Doctor Portal"}</span>
          </Link>
        </div>
        <ScrollArea className="flex-1 py-4">
          <nav className="grid gap-1 px-4">
            {navItems.map((item) => {
              const isActive = location === item.href;
              return (
                <Link key={item.name} href={item.href}>
                  <span className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all cursor-pointer",
                    isActive 
                      ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" 
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                  )}>
                    <item.icon className="h-4 w-4" />
                    {item.name}
                  </span>
                </Link>
              );
            })}
          </nav>
        </ScrollArea>
        <div className="p-4 border-t mt-auto">
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <Avatar className="h-9 w-9 border border-border">
              <AvatarImage src="" alt={user.name || "User"} />
              <AvatarFallback className="bg-primary/10 text-primary">{user.name?.charAt(0) || "U"}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col overflow-hidden">
              <span className="text-sm font-medium truncate">{user.name || "User"}</span>
              <span className="text-xs text-muted-foreground truncate">{user.email}</span>
            </div>
          </div>
          <Button variant="outline" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => logout()}>
            <LogOut className="mr-2 h-4 w-4" />
            Log out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-col flex-1 md:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:px-6 md:hidden">
          <Button variant="ghost" size="icon" className="-ml-2 md:hidden" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle Menu</span>
          </Button>
          <div className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-primary" />
            <span className="font-semibold">{role === "admin" ? "Admin" : "Doctor"}</span>
          </div>
        </header>

        {/* Mobile menu overlay */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm md:hidden" onClick={() => setIsMobileMenuOpen(false)}>
            <div className="fixed inset-y-0 left-0 w-3/4 max-w-sm border-r bg-background shadow-lg" onClick={e => e.stopPropagation()}>
               <div className="flex h-14 items-center border-b px-6">
                <span className="font-bold flex items-center gap-2">
                  <Stethoscope className="h-5 w-5 text-primary" />
                  {role === "admin" ? "Admin Panel" : "Doctor Portal"}
                </span>
              </div>
              <ScrollArea className="h-[calc(100vh-8rem)] py-4">
                <nav className="grid gap-1 px-4">
                  {navItems.map((item) => {
                    const isActive = location === item.href;
                    return (
                      <Link key={item.name} href={item.href} onClick={() => setIsMobileMenuOpen(false)}>
                        <span className={cn(
                          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all",
                          isActive 
                            ? "bg-secondary text-secondary-foreground font-medium" 
                            : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                        )}>
                          <item.icon className="h-4 w-4" />
                          {item.name}
                        </span>
                      </Link>
                    );
                  })}
                </nav>
              </ScrollArea>
              <div className="p-4 border-t absolute bottom-0 left-0 right-0 bg-background">
                <Button variant="outline" className="w-full justify-start text-destructive" onClick={() => logout()}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Log out
                </Button>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
