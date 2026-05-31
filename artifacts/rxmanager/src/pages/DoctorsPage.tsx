import { useState, useEffect } from "react";
import { Link, useSearch } from "wouter";
import { useListDoctors, useListDepartments, useListLocations } from "@workspace/api-client-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, MapPin, Clock, Star, Stethoscope, Filter } from "lucide-react";

export default function DoctorsPage() {
  const searchStr = useSearch();
  const params = new URLSearchParams(searchStr);
  
  const [search, setSearch] = useState(params.get("search") || "");
  const [deptFilter, setDeptFilter] = useState(params.get("department") || "");
  const [locationFilter, setLocationFilter] = useState("");
  const [page, setPage] = useState(1);
  const limit = 12;

  const queryParams = {
    search: search || undefined,
    departmentId: deptFilter && deptFilter !== "all" ? Number(deptFilter) : undefined,
    locationId: locationFilter && locationFilter !== "all" ? Number(locationFilter) : undefined,
    page,
    limit,
  };

  const { data, isLoading } = useListDoctors(queryParams);
  const { data: departments } = useListDepartments();
  const { data: locations } = useListLocations();

  useEffect(() => {
    setPage(1);
  }, [search, deptFilter, locationFilter]);

  return (
    <PublicLayout>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Find a Doctor</h1>
          <p className="text-muted-foreground">Browse and search from our verified doctor directory</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, specialty..."
              className="pl-9"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Select value={deptFilter} onValueChange={setDeptFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
              <SelectValue placeholder="Department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {departments?.map(d => (
                <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={locationFilter} onValueChange={setLocationFilter}>
            <SelectTrigger className="w-full sm:w-40">
              <MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
              <SelectValue placeholder="Location" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Locations</SelectItem>
              {locations?.map(l => (
                <SelectItem key={l.id} value={String(l.id)}>{l.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i}><CardContent className="p-6"><Skeleton className="h-40" /></CardContent></Card>
            ))}
          </div>
        ) : data?.doctors.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            <Stethoscope className="h-12 w-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium">No doctors found</p>
            <p className="text-sm mt-1">Try adjusting your search or filters</p>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground mb-4">
              Showing {data?.doctors.length} of {data?.total} doctors
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {data?.doctors.map(doc => (
                <Link key={doc.id} href={`/doctors/${doc.id}`}>
                  <Card className="hover:shadow-lg transition-all cursor-pointer group h-full">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4 mb-4">
                        <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <Stethoscope className="h-6 w-6 text-primary" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold group-hover:text-primary transition-colors truncate">{doc.name}</h3>
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">{doc.degree}</p>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {doc.department && <Badge variant="secondary" className="text-xs">{doc.department.name}</Badge>}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-1.5 text-sm text-muted-foreground mb-4">
                        {doc.chamberAddress && (
                          <div className="flex items-start gap-2">
                            <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                            <span className="line-clamp-2">{doc.chamberAddress}</span>
                          </div>
                        )}
                        {doc.visitingTime && (
                          <div className="flex items-center gap-2">
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{doc.visitingTime}</span>
                          </div>
                        )}
                        {doc.experience != null && (
                          <div className="flex items-center gap-2">
                            <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500 shrink-0" />
                            <span>{doc.experience} yrs experience</span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t">
                        <span className="font-bold text-primary text-lg">৳{doc.consultationFee}</span>
                        <Button size="sm">Book Now</Button>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
            {data && data.total > limit && (
              <div className="flex justify-center gap-2 mt-8">
                <Button variant="outline" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
                <span className="px-4 py-2 text-sm">Page {page} of {Math.ceil(data.total / limit)}</span>
                <Button variant="outline" disabled={page >= Math.ceil(data.total / limit)} onClick={() => setPage(p => p + 1)}>Next</Button>
              </div>
            )}
          </>
        )}
      </div>
    </PublicLayout>
  );
}
