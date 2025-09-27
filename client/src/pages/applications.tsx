import { useQuery, useMutation } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Plus, Calendar as CalendarIcon, Clock, ExternalLink, Edit3, Trash2,
  ArrowRight, CheckCircle2, XCircle, AlertCircle, Send, Star, 
  Target, TrendingUp, Users, Linkedin, Globe, UserCheck,
  ChevronLeft, ChevronRight
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useSettings } from "@/contexts/settings-context";
import { triggerAchievementCheck } from "@/lib/achievement-triggers";
import { Achievement } from "@shared/schema";
import { AchievementSystem } from "@/components/achievements-system";

const applicationFormSchema = z.object({
  companyId: z.string().min(1, "Company is required"),
  status: z.enum(["not_started", "applied", "interview", "accepted", "rejected"]),
  applicationDate: z.date().optional(),
  followUpDate: z.date().optional(),
  interviewDate: z.date().optional(),
  decisionDate: z.date().optional(),
  notes: z.string().optional(),
  nextAction: z.string().optional(),
  hourlyRate: z.string().optional(),
  hoursPerWeek: z.string().optional(),
  // Sales-focused pipeline fields
  leadScore: z.string().optional().transform(val => val ? parseInt(val) : 0),
  source: z.enum(["linkedin", "job_board", "referral", "company_website", "recruiter", "networking", "cold_outreach", "other"]).default("other"),
  priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
});

type ApplicationFormData = z.infer<typeof applicationFormSchema>;

const statusConfig = {
  not_started: {
    label: "Not Started",
    color: "bg-muted text-muted-foreground",
    icon: Clock,
  },
  applied: {
    label: "Applied",
    color: "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300",
    icon: Send,
  },
  interview: {
    label: "Interview",
    color: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
    icon: AlertCircle,
  },
  accepted: {
    label: "Accepted",
    color: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
    icon: CheckCircle2,
  },
  rejected: {
    label: "Rejected",
    color: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
    icon: XCircle,
  },
};

const priorityConfig = {
  low: {
    label: "Low",
    color: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
    icon: Target,
  },
  medium: {
    label: "Medium",
    color: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
    icon: Target,
  },
  high: {
    label: "High",
    color: "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300",
    icon: TrendingUp,
  },
  critical: {
    label: "Critical",
    color: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
    icon: AlertCircle,
  },
};

const sourceConfig = {
  linkedin: { label: "LinkedIn", icon: Linkedin },
  job_board: { label: "Job Board", icon: Globe },
  referral: { label: "Referral", icon: Users },
  company_website: { label: "Company Site", icon: Globe },
  recruiter: { label: "Recruiter", icon: UserCheck },
  networking: { label: "Networking", icon: Users },
  cold_outreach: { label: "Cold Outreach", icon: Send },
  other: { label: "Other", icon: Target },
};

export default function Applications() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingApplication, setEditingApplication] = useState<any>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [latestAchievement, setLatestAchievement] = useState<Achievement | null>(null);
  const [page, setPage] = useState(0);
  const [limit] = useState(20); // Show 20 applications per page
  const { toast } = useToast();
  const { defaultApplicationStatus, compactView } = useSettings();

  const { data: applicationsResponse, isLoading: applicationsLoading } = useQuery({
    queryKey: ['/api/applications', { limit, offset: page * limit }],
    queryFn: async () => {
      const response = await fetch(`/api/applications?limit=${limit}&offset=${page * limit}`);
      if (!response.ok) throw new Error('Failed to fetch applications');
      return response.json();
    },
  });

  const { data: companiesResponse, isLoading: companiesLoading } = useQuery({
    queryKey: ['/api/companies', { limit: 1000, offset: 0 }], // Get all companies for dropdown
    queryFn: async () => {
      const response = await fetch(`/api/companies?limit=1000&offset=0`);
      if (!response.ok) throw new Error('Failed to fetch companies');
      return response.json();
    },
  });

  const applications = applicationsResponse?.data || [];
  const applicationsPagination = applicationsResponse?.pagination;
  const companies = companiesResponse?.data || [];

  const form = useForm<ApplicationFormData>({
    resolver: zodResolver(applicationFormSchema),
    defaultValues: {
      status: defaultApplicationStatus,
    },
  });

  // Update form default status when settings change (preserve other field values)
  useEffect(() => {
    if (!editingApplication) {
      form.setValue('status', defaultApplicationStatus, { shouldDirty: false });
    }
  }, [defaultApplicationStatus, editingApplication, form]);

  const createApplicationMutation = useMutation({
    mutationFn: async (data: ApplicationFormData) => {
      return await apiRequest('POST', '/api/applications', {
        ...data,
        applicationDate: data.applicationDate?.toISOString(),
        followUpDate: data.followUpDate?.toISOString(),
        interviewDate: data.interviewDate?.toISOString(),
        decisionDate: data.decisionDate?.toISOString(),
        hourlyRate: data.hourlyRate || null,
        hoursPerWeek: data.hoursPerWeek ? parseInt(data.hoursPerWeek) : null,
        leadScore: data.leadScore || 0,
        source: data.source || 'other',
        priority: data.priority || 'medium',
      });
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['/api/applications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      setPage(0); // Reset to first page after adding
      
      // Trigger achievement checks after creating application
      try {
        // Wait for fresh data after invalidation
        const updatedApplications = await queryClient.ensureQueryData({ queryKey: ['/api/applications'] }) as any[];
        const existingAchievements = await queryClient.ensureQueryData({ queryKey: ['/api/achievements'] }) as Achievement[];
        const stats = await queryClient.ensureQueryData({ queryKey: ['/api/dashboard/stats'] }) as any;
        
        if (updatedApplications) {
          const newAchievements = await triggerAchievementCheck(
            updatedApplications, 
            existingAchievements || [],
            undefined,
            stats
          );
          
          if (newAchievements.length > 0) {
            queryClient.invalidateQueries({ queryKey: ['/api/achievements'] });
            setLatestAchievement(newAchievements[0]);
            setShowCelebration(true);
            
            toast({
              title: "🎉 Achievement Unlocked!",
              description: newAchievements[0].title,
            });
          }
        }
      } catch (error) {
        console.error('Failed to check achievements:', error);
      }
      
      setIsAddDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Application added successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add application",
        variant: "destructive",
      });
    },
  });

  const updateApplicationMutation = useMutation({
    mutationFn: async (data: { id: string; updates: Partial<ApplicationFormData> }) => {
      return await apiRequest('PUT', `/api/applications/${data.id}`, {
        ...data.updates,
        applicationDate: data.updates.applicationDate?.toISOString(),
        followUpDate: data.updates.followUpDate?.toISOString(),
        interviewDate: data.updates.interviewDate?.toISOString(),
        decisionDate: data.updates.decisionDate?.toISOString(),
        hourlyRate: data.updates.hourlyRate || null,
        hoursPerWeek: data.updates.hoursPerWeek ? parseInt(data.updates.hoursPerWeek) : null,
        leadScore: data.updates.leadScore !== undefined ? data.updates.leadScore : undefined,
        source: data.updates.source,
        priority: data.updates.priority,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/applications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      setEditingApplication(null);
      form.reset();
      toast({
        title: "Success",
        description: "Application updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update application",
        variant: "destructive",
      });
    },
  });

  const deleteApplicationMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest('DELETE', `/api/applications/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/applications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      toast({
        title: "Success",
        description: "Application deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete application",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ApplicationFormData) => {
    if (editingApplication) {
      updateApplicationMutation.mutate({
        id: editingApplication.id,
        updates: data,
      });
    } else {
      createApplicationMutation.mutate(data);
    }
  };

  const handleEdit = (application: any) => {
    setEditingApplication(application);
    form.reset({
      companyId: application.companyId,
      status: application.status,
      applicationDate: application.applicationDate ? new Date(application.applicationDate) : undefined,
      followUpDate: application.followUpDate ? new Date(application.followUpDate) : undefined,
      interviewDate: application.interviewDate ? new Date(application.interviewDate) : undefined,
      decisionDate: application.decisionDate ? new Date(application.decisionDate) : undefined,
      notes: application.notes || "",
      nextAction: application.nextAction || "",
      hourlyRate: application.hourlyRate || "",
      hoursPerWeek: application.hoursPerWeek?.toString() || "",
    });
    setIsAddDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this application?")) {
      deleteApplicationMutation.mutate(id);
    }
  };

  const handleDialogClose = (open: boolean) => {
    setIsAddDialogOpen(open);
    if (!open) {
      // Always clear editing state and reset form to default values when dialog closes
      setEditingApplication(null);
      form.reset({
        companyId: "",
        status: "not_started",
        applicationDate: undefined,
        followUpDate: undefined,
        interviewDate: undefined,
        decisionDate: undefined,
        notes: "",
        nextAction: "",
        hourlyRate: "",
        hoursPerWeek: "",
      });
    }
  };

  // Group applications by status for Kanban view
  const applicationsByStatus = Array.isArray(applications) ? applications.reduce((acc: any, app: any) => {
    if (!acc[app.status]) {
      acc[app.status] = [];
    }
    acc[app.status].push(app);
    return acc;
  }, {}) : {};

  const statuses = Object.keys(statusConfig) as Array<keyof typeof statusConfig>;

  if (applicationsLoading || companiesLoading) {
    return <div className="flex items-center justify-center h-full">Loading applications...</div>;
  }

  return (
    <div data-testid="applications-page">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground" data-testid="page-title">
            Application Tracking
          </h1>
          <p className="text-muted-foreground">
            Manage your job applications with a Kanban board
          </p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={handleDialogClose}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-application">
              <Plus className="w-4 h-4 mr-2" />
              Add Application
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto mx-4 sm:mx-auto">
            <DialogHeader>
              <DialogTitle>
                {editingApplication ? "Edit Application" : "Add New Application"}
              </DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="companyId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-company">
                            <SelectValue placeholder="Select a company" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Array.isArray(companies) ? companies.map((company: any) => (
                            <SelectItem key={company.id} value={company.id}>
                              {company.name}
                            </SelectItem>
                          )) : []}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-status">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {statuses.map((status) => (
                            <SelectItem key={status} value={status}>
                              {statusConfig[status].label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="applicationDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Application Date</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                className={cn(
                                  "w-full pl-3 text-left font-normal",
                                  !field.value && "text-muted-foreground"
                                )}
                                data-testid="button-application-date"
                              >
                                {field.value ? format(field.value, "MMM dd, yyyy") : "Pick a date"}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="followUpDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Follow-up Date</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                className={cn(
                                  "w-full pl-3 text-left font-normal",
                                  !field.value && "text-muted-foreground"
                                )}
                                data-testid="button-followup-date"
                              >
                                {field.value ? format(field.value, "MMM dd, yyyy") : "Pick a date"}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="interviewDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Interview Date</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                className={cn(
                                  "w-full pl-3 text-left font-normal",
                                  !field.value && "text-muted-foreground"
                                )}
                                data-testid="button-interview-date"
                              >
                                {field.value ? format(field.value, "MMM dd, yyyy") : "Pick a date"}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="decisionDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Decision Date</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                className={cn(
                                  "w-full pl-3 text-left font-normal",
                                  !field.value && "text-muted-foreground"
                                )}
                                data-testid="button-decision-date"
                              >
                                {field.value ? format(field.value, "MMM dd, yyyy") : "Pick a date"}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="hourlyRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Hourly Rate ($)</FormLabel>
                        <FormControl>
                          <input
                            type="number"
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            {...field}
                            data-testid="input-hourly-rate"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="hoursPerWeek"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Hours Per Week</FormLabel>
                        <FormControl>
                          <input
                            type="number"
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            {...field}
                            data-testid="input-hours-per-week"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea {...field} data-testid="textarea-notes" />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="nextAction"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Next Action</FormLabel>
                      <FormControl>
                        <input
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                          {...field}
                          data-testid="input-next-action"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                {/* Sales-focused pipeline fields */}
                <div className="border-t pt-4 space-y-4">
                  <h4 className="text-sm font-medium text-muted-foreground">Sales Pipeline</h4>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name="leadScore"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Lead Score (0-100)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              placeholder="50"
                              {...field}
                              data-testid="input-lead-score"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="source"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Lead Source</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-source">
                                <SelectValue placeholder="Select source" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {Object.entries(sourceConfig).map(([key, config]) => (
                                <SelectItem key={key} value={key}>
                                  <div className="flex items-center space-x-2">
                                    <config.icon className="w-4 h-4" />
                                    <span>{config.label}</span>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="priority"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Priority</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-priority">
                                <SelectValue placeholder="Select priority" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {Object.entries(priorityConfig).map(([key, config]) => (
                                <SelectItem key={key} value={key}>
                                  <div className="flex items-center space-x-2">
                                    <config.icon className="w-4 h-4" />
                                    <span>{config.label}</span>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => handleDialogClose(false)}
                    data-testid="button-cancel"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createApplicationMutation.isPending || updateApplicationMutation.isPending}
                    data-testid="button-submit-application"
                  >
                    {(createApplicationMutation.isPending || updateApplicationMutation.isPending) 
                      ? "Saving..." 
                      : editingApplication 
                        ? "Update Application" 
                        : "Add Application"
                    }
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
        {statuses.map((status) => {
          const statusApps = applicationsByStatus[status] || [];
          const StatusIcon = statusConfig[status].icon;
          
          return (
            <Card key={status} className="kanban-column" data-testid={`kanban-column-${status}`}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <StatusIcon className="w-4 h-4" />
                    <CardTitle className="text-sm font-medium">
                      {statusConfig[status].label}
                    </CardTitle>
                  </div>
                  <Badge variant="secondary" className="text-xs" data-testid={`status-count-${status}`}>
                    {statusApps.length}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 pb-6">
                {statusApps.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <div className="text-sm">No applications</div>
                  </div>
                ) : (
                  statusApps.map((app: any) => (
                    <Card 
                      key={app.id} 
                      className="kanban-card p-3 cursor-pointer hover:shadow-md transition-shadow"
                      data-testid={`application-card-${app.id}`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-sm line-clamp-1">
                          {app.company?.name || 'Unknown Company'}
                        </h4>
                        <div className="flex space-x-1 ml-2">
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="h-6 w-6 p-0"
                            onClick={() => handleEdit(app)}
                            data-testid={`button-edit-${app.id}`}
                          >
                            <Edit3 className="h-3 w-3" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="h-6 w-6 p-0 text-destructive"
                            onClick={() => handleDelete(app.id)}
                            data-testid={`button-delete-${app.id}`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      
                      {app.hourlyRate && (
                        <div className="text-xs text-green-600 font-medium mb-1">
                          ${app.hourlyRate}/hour
                        </div>
                      )}
                      
                      {app.applicationDate && (
                        <div className="text-xs text-muted-foreground mb-2">
                          Applied: {format(new Date(app.applicationDate), "MMM dd")}
                        </div>
                      )}
                      
                      {app.interviewDate && (
                        <div className="text-xs text-blue-600 mb-2">
                          Interview: {format(new Date(app.interviewDate), "MMM dd")}
                        </div>
                      )}
                      
                      {app.followUpDate && (
                        <div className="text-xs text-orange-600 mb-2">
                          Follow-up: {format(new Date(app.followUpDate), "MMM dd")}
                        </div>
                      )}
                      
                      {app.notes && (
                        <div className="text-xs text-muted-foreground line-clamp-2 mb-2">
                          {app.notes}
                        </div>
                      )}
                      
                      {app.nextAction && (
                        <div className="text-xs border-t border-border pt-2 mt-2">
                          <span className="text-muted-foreground">Next: </span>
                          <span className="font-medium">{app.nextAction}</span>
                        </div>
                      )}
                      
                      {app.company?.applicationUrl && (
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="w-full mt-2 h-7 text-xs"
                          onClick={() => window.open(app.company.applicationUrl, '_blank')}
                          data-testid={`button-company-url-${app.id}`}
                        >
                          <ExternalLink className="w-3 h-3 mr-1" />
                          View Job
                        </Button>
                      )}
                    </Card>
                  ))
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Pagination Controls */}
      {applicationsPagination && (applicationsPagination.offset > 0 || applicationsPagination.hasMore) && (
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
            {applicationsPagination && (
              <span className="text-xs text-muted-foreground">
                ({applicationsPagination.offset + 1}-{Math.min(applicationsPagination.offset + applicationsPagination.limit, applicationsPagination.offset + applications.length)})
              </span>
            )}
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(page + 1)}
            disabled={!applicationsPagination.hasMore}
            data-testid="button-next-page"
          >
            Next
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      )}

      {/* Achievement Celebration Modal */}
      <AchievementSystem 
        showCelebration={showCelebration}
        onCelebrationClose={() => setShowCelebration(false)}
        latestAchievement={latestAchievement}
      />
    </div>
  );
}
