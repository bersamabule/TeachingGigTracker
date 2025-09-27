import { useQuery, useMutation } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Search, Filter, ExternalLink, Plus, Star, Users, Clock, DollarSign,
  ArrowUpDown, Briefcase, Globe, ChevronLeft, ChevronRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useSettings } from "@/contexts/settings-context";

const companyFormSchema = z.object({
  name: z.string().min(1, "Company name is required"),
  payRangeMin: z.string().min(1, "Minimum pay is required"),
  payRangeMax: z.string().min(1, "Maximum pay is required"),
  targetStudents: z.array(z.string()).min(1, "At least one target student group is required"),
  teachingFormat: z.string().min(1, "Teaching format is required"),
  requirements: z.string().optional(),
  applicationUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  commissionRate: z.string().optional(),
  peakHours: z.string().optional(),
  priorityScore: z.string().optional(),
  tier: z.number().min(1).max(3).default(3),
});

type CompanyFormData = z.infer<typeof companyFormSchema>;

const studentGroups = [
  "Chinese", "Vietnamese", "Indonesian", "Japanese", "Korean", "Global"
];

const teachingFormats = [
  "1-on-1", "Small Groups", "Large Classes", "Flexible"
];

export default function Companies() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterTier, setFilterTier] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("priority");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [limit] = useState(12); // Show 12 companies per page
  const { toast } = useToast();
  const { formatCurrency, companySortBy } = useSettings();

  // Update sortBy state when settings change
  useEffect(() => {
    const settingsToLocalMap: Record<string, string> = {
      "tier": "priority",
      "pay-high": "pay", 
      "pay-low": "pay",
      "market": "name",
      "alphabetical": "name"
    };
    setSortBy(settingsToLocalMap[companySortBy] || "priority");
  }, [companySortBy]);

  // Reset to first page when search/filter changes
  useEffect(() => {
    setPage(0);
  }, [searchTerm, filterTier]);

  const { data: companiesResponse, isLoading } = useQuery({
    queryKey: ['/api/companies', { limit, offset: page * limit, search: searchTerm, tier: filterTier }],
    queryFn: async () => {
      const params = new URLSearchParams({
        limit: limit.toString(),
        offset: (page * limit).toString(),
        search: searchTerm,
        tier: filterTier
      });
      const response = await fetch(`/api/companies?${params}`);
      if (!response.ok) throw new Error('Failed to fetch companies');
      return response.json();
    },
  });

  const companies = companiesResponse?.data || [];
  const pagination = companiesResponse?.pagination;

  const form = useForm<CompanyFormData>({
    resolver: zodResolver(companyFormSchema),
    defaultValues: {
      targetStudents: [],
      tier: 3,
    },
  });

  const createCompanyMutation = useMutation({
    mutationFn: async (data: CompanyFormData) => {
      return await apiRequest('POST', '/api/companies', {
        ...data,
        payRangeMin: parseFloat(data.payRangeMin),
        payRangeMax: parseFloat(data.payRangeMax),
        commissionRate: parseFloat(data.commissionRate || "0"),
        priorityScore: parseFloat(data.priorityScore || "5.0"),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/companies'] });
      setPage(0); // Reset to first page after adding
      setIsAddDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Company added successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add company",
        variant: "destructive",
      });
    },
  });

  // Server-side filtering now - just sort the filtered results from backend
  const sortedCompanies = [...companies].sort((a: any, b: any) => {
    switch (companySortBy) {
      case "tier":
        return a.tier - b.tier;
      case "pay-high":
        return parseFloat(b.payRangeMax || '0') - parseFloat(a.payRangeMax || '0');
      case "pay-low":
        return parseFloat(a.payRangeMin || '0') - parseFloat(b.payRangeMin || '0');
      case "market":
        const aMarkets = Array.isArray(a.targetStudents) ? a.targetStudents.join(", ") : "";
        const bMarkets = Array.isArray(b.targetStudents) ? b.targetStudents.join(", ") : "";
        return aMarkets.localeCompare(bMarkets);
      case "alphabetical":
        return a.name.localeCompare(b.name);
      default:
        return parseFloat(b.priorityScore || '0') - parseFloat(a.priorityScore || '0');
    }
  });

  const onSubmit = (data: CompanyFormData) => {
    createCompanyMutation.mutate(data);
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-full">Loading companies...</div>;
  }

  return (
    <div data-testid="companies-page">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground" data-testid="page-title">
            Teaching Companies
          </h1>
          <p className="text-muted-foreground">
            Browse and manage online teaching opportunities
          </p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-company">
              <Plus className="w-4 h-4 mr-2" />
              Add Company
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Company</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Name</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-company-name" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="payRangeMin"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Min Pay ($/hour)</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} data-testid="input-pay-min" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="payRangeMax"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Pay ($/hour)</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} data-testid="input-pay-max" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="targetStudents"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Target Students</FormLabel>
                      <div className="grid grid-cols-3 gap-2">
                        {studentGroups.map((group) => (
                          <label key={group} className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              checked={field.value.includes(group)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  field.onChange([...field.value, group]);
                                } else {
                                  field.onChange(field.value.filter(v => v !== group));
                                }
                              }}
                              data-testid={`checkbox-${group.toLowerCase()}`}
                            />
                            <span className="text-sm">{group}</span>
                          </label>
                        ))}
                      </div>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="teachingFormat"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Teaching Format</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-teaching-format">
                            <SelectValue placeholder="Select format" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {teachingFormats.map((format) => (
                            <SelectItem key={format} value={format}>{format}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="applicationUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Application URL (Optional)</FormLabel>
                      <FormControl>
                        <Input type="url" {...field} data-testid="input-application-url" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="commissionRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Commission Rate (%)</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} data-testid="input-commission-rate" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="priorityScore"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Priority Score (1-10)</FormLabel>
                        <FormControl>
                          <Input type="number" min="1" max="10" step="0.1" {...field} data-testid="input-priority-score" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="requirements"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Requirements (Optional)</FormLabel>
                      <FormControl>
                        <Textarea {...field} data-testid="textarea-requirements" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <div className="flex justify-end space-x-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsAddDialogOpen(false)}
                    data-testid="button-cancel"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createCompanyMutation.isPending}
                    data-testid="button-submit-company"
                  >
                    {createCompanyMutation.isPending ? "Adding..." : "Add Company"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters and Search */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search companies or student groups..."
                  className="pl-9"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  data-testid="input-search-companies"
                />
              </div>
            </div>
            <Select value={filterTier} onValueChange={setFilterTier}>
              <SelectTrigger className="w-40" data-testid="select-filter-tier">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="All Tiers" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tiers</SelectItem>
                <SelectItem value="1">Tier 1 - Premium</SelectItem>
                <SelectItem value="2">Tier 2 - Excellent</SelectItem>
                <SelectItem value="3">Tier 3 - Solid</SelectItem>
              </SelectContent>
            </Select>
            <div className="text-sm text-muted-foreground">
              Sorting by: {
                companySortBy === "tier" ? "Tier" :
                companySortBy === "pay-high" ? "Pay (High to Low)" :
                companySortBy === "pay-low" ? "Pay (Low to High)" :
                companySortBy === "market" ? "Target Market" :
                "Alphabetical"
              }
            </div>
            {/* Pagination Info */}
            {pagination && (
              <div className="text-sm text-muted-foreground">
                Showing {pagination.offset + 1}-{Math.min(pagination.offset + pagination.limit, pagination.offset + companies.length)} 
                {pagination.hasMore && " of many"}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Companies Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {sortedCompanies.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <Briefcase className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No Companies Found</h3>
            <p className="text-muted-foreground">
              {searchTerm || filterTier !== "all" 
                ? "Try adjusting your search or filters" 
                : "Add your first company to get started"
              }
            </p>
          </div>
        ) : (
          sortedCompanies.map((company: any) => (
            <Card key={company.id} className="hover:shadow-lg transition-shadow" data-testid={`company-card-${company.id}`}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className={cn(
                      "w-3 h-3 rounded-full",
                      company.tier === 1 && "bg-yellow-500",
                      company.tier === 2 && "bg-blue-500", 
                      company.tier === 3 && "bg-gray-500"
                    )} />
                    <CardTitle className="text-lg">{company.name}</CardTitle>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Star className="w-4 h-4 text-yellow-500 fill-current" />
                    <span className="text-sm font-medium" data-testid={`priority-score-${company.id}`}>
                      {company.priorityScore || "N/A"}
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Pay Range */}
                <div className="flex items-center space-x-2">
                  <DollarSign className="w-4 h-4 text-green-600" />
                  <span className="font-semibold text-green-600" data-testid={`pay-range-${company.id}`}>
                    {formatCurrency(parseFloat(company.payRangeMin || '0'))}-{formatCurrency(parseFloat(company.payRangeMax || '0'))}/hour
                  </span>
                </div>

                {/* Target Students */}
                <div className="flex items-start space-x-2">
                  <Users className="w-4 h-4 text-blue-600 mt-0.5" />
                  <div className="flex flex-wrap gap-1">
                    {company.targetStudents?.map((student: string) => (
                      <Badge key={student} variant="secondary" className="text-xs">
                        {student}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Teaching Format */}
                <div className="flex items-center space-x-2">
                  <Globe className="w-4 h-4 text-purple-600" />
                  <span className="text-sm">{company.teachingFormat}</span>
                </div>

                {/* Peak Hours */}
                {company.peakHours && (
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-orange-600" />
                    <span className="text-sm text-muted-foreground">{company.peakHours}</span>
                  </div>
                )}

                {/* Commission */}
                {company.commissionRate && parseFloat(company.commissionRate) > 0 && (
                  <div className="text-sm text-muted-foreground">
                    Commission: {company.commissionRate}%
                  </div>
                )}

                {/* Requirements Preview */}
                {company.requirements && (
                  <div className="text-sm text-muted-foreground line-clamp-2">
                    {company.requirements}
                  </div>
                )}

                {/* Actions */}
                <div className="flex space-x-2 pt-2">
                  {company.applicationUrl && (
                    <Button 
                      size="sm" 
                      className="flex-1"
                      onClick={() => window.open(company.applicationUrl, '_blank')}
                      data-testid={`button-apply-${company.id}`}
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Apply
                    </Button>
                  )}
                  <Button 
                    size="sm" 
                    variant="outline"
                    className="flex-1"
                    data-testid={`button-add-application-${company.id}`}
                  >
                    Track Application
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Pagination Controls */}
      {pagination && (pagination.offset > 0 || pagination.hasMore) && (
        <div className="flex items-center justify-center space-x-2 mt-8">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(Math.max(0, page - 1))}
            disabled={page === 0}
            data-testid="button-prev-page"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Previous
          </Button>
          
          <div className="flex items-center space-x-1">
            <span className="text-sm text-muted-foreground">
              Page {page + 1}
            </span>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(page + 1)}
            disabled={!pagination.hasMore}
            data-testid="button-next-page"
          >
            Next
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      )}
    </div>
  );
}
