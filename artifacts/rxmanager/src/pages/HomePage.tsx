import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useListDepartments, useListDoctors } from "@workspace/api-client-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, MapPin, Star, Stethoscope, Clock, ChevronRight, Users, Award, Building2 } from "lucide-react";

export default function HomePage() {
  const [search, setSearch] = useState("");
  const [, setLocation] = useLocation();

  const { data: departments } = useListDepartments();
  const { data: featuredData } = useListDoctors({ featured: true, limit: 6 });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) {
      setLocation(`/doctors?search=${encodeURIComponent(search.trim())}`);
    } else {
      setLocation("/doctors");
    }
  };

  const deptIcons: Record<string, string> = {
    Medicine: "🩺", Cardiology: "❤️", Neurology: "🧠", Dermatology: "🔬",
    Gynecology: "👶", Pediatrics: "🍼", Orthopedics: "🦴", ENT: "👂",
    Eye: "👁️", Dental: "🦷", Surgery: "⚕️", Psychiatry: "💭",
  };

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary/10 via-background to-secondary/10 py-20 md:py-32">
        <div className="container mx-auto px-4 text-center">
          <Badge className="mb-4" variant="secondary">Bangladesh's Trusted Doctor Directory</Badge>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6">
            Find the Right Doctor,<br />
            <span className="text-primary">Book Instantly</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
            Search thousands of verified doctors across Bangladesh. Check availability, book appointments, and track your queue — all in one place.
          </p>
          <form onSubmit={handleSearch} className="flex gap-2 max-w-lg mx-auto">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by doctor name, specialty..."
                className="pl-10 h-12 text-base"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <Button type="submit" size="lg" className="h-12 px-6">Search</Button>
          </form>
          <div className="flex items-center justify-center gap-8 mt-10 text-sm text-muted-foreground">
            <div className="flex items-center gap-2"><Users className="h-4 w-4 text-primary" /><span>500+ Doctors</span></div>
            <div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-primary" /><span>12 Departments</span></div>
            <div className="flex items-center gap-2"><Award className="h-4 w-4 text-primary" /><span>BMDC Verified</span></div>
          </div>
        </div>
      </section>

      {/* Departments Grid */}
      <section className="py-16 container mx-auto px-4">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold mb-3">Browse by Department</h2>
          <p className="text-muted-foreground">Find specialists in your area of concern</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {departments?.map(dept => (
            <Link key={dept.id} href={`/doctors?department=${dept.id}`}>
              <Card className="hover:border-primary hover:shadow-md transition-all cursor-pointer group">
                <CardContent className="p-4 text-center">
                  <div className="text-3xl mb-2">{deptIcons[dept.name] || "🏥"}</div>
                  <p className="text-sm font-medium group-hover:text-primary transition-colors">{dept.name}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Doctors */}
      {featuredData && featuredData.doctors.length > 0 && (
        <section className="py-16 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between mb-10">
              <div>
                <h2 className="text-3xl font-bold mb-2">Featured Doctors</h2>
                <p className="text-muted-foreground">Top-rated doctors recommended by our platform</p>
              </div>
              <Button variant="outline" asChild>
                <Link href="/doctors">
                  View All <ChevronRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredData.doctors.map(doc => (
                <Link key={doc.id} href={`/doctors/${doc.id}`}>
                  <Card className="hover:shadow-lg transition-all cursor-pointer group h-full">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4 mb-4">
                        <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <Stethoscope className="h-7 w-7 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-lg group-hover:text-primary transition-colors truncate">{doc.name}</h3>
                          <p className="text-sm text-muted-foreground truncate">{doc.degree}</p>
                          <Badge variant="secondary" className="mt-1 text-xs">{doc.department?.name}</Badge>
                        </div>
                      </div>
                      <div className="space-y-2 text-sm text-muted-foreground">
                        {doc.location && (
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{doc.location.name}</span>
                          </div>
                        )}
                        {doc.visitingTime && (
                          <div className="flex items-center gap-2">
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{doc.visitingTime}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                          <span>{doc.experience} years experience</span>
                        </div>
                      </div>
                      <div className="mt-4 pt-4 border-t flex items-center justify-between">
                        <span className="font-semibold text-primary">৳{doc.consultationFee}</span>
                        <Button size="sm" variant="outline" className="group-hover:bg-primary group-hover:text-white transition-colors">
                          Book Appointment
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* How it Works */}
      <section className="py-16 container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-3">How It Works</h2>
          <p className="text-muted-foreground">Simple steps to get medical help</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { step: "1", title: "Search & Find", desc: "Search for doctors by name, specialty, or department. Filter by location.", icon: "🔍" },
            { step: "2", title: "Book Appointment", desc: "Fill in your details and book an appointment — no login required.", icon: "📅" },
            { step: "3", title: "Track Your Queue", desc: "Get a serial number and track your position in the queue in real-time.", icon: "📊" },
          ].map(item => (
            <div key={item.step} className="text-center">
              <div className="text-4xl mb-4">{item.icon}</div>
              <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold mb-3">{item.step}</div>
              <h3 className="font-semibold text-xl mb-2">{item.title}</h3>
              <p className="text-muted-foreground">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA for doctors */}
      <section className="py-16 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">Are You a Doctor?</h2>
          <p className="text-primary-foreground/80 mb-8 max-w-xl mx-auto">
            Join our platform to reach thousands of patients. Register with your BMDC number and start managing your practice digitally.
          </p>
          <Button size="lg" variant="secondary" asChild>
            <Link href="/doctor-register">Register Now — Free for BMDC ≤3 Years</Link>
          </Button>
        </div>
      </section>
    </PublicLayout>
  );
}
