import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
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
  Plus, Target, Calendar as CalendarIcon, Trophy, Clock, 
  TrendingUp, Edit3, Trash2, CheckCircle2, AlertTriangle
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const goalFormSchema = z.object({
  title: z.string().min(1, "Goal title is required"),
  description: z.string().optional(),
  type: z.enum(["applications", "interviews", "offers", "income", "activity", "timeline"]),
  period: z.enum(["daily", "weekly", "monthly", "quarterly", "custom"]),
  targetValue: z.string().min(1, "Target value is required"),
  startDate: z.date(),
  endDate: z.date(),
});

type GoalFormData = z.infer<typeof goalFormSchema>;

const goalTypeConfig = {
  applications: {
    label: "Applications",
    icon: Target,
    color: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
    description: "Track job applications submitted"
  },
  interviews: {
    label: "Interviews", 
    icon: TrendingUp,
    color: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
    description: "Monitor interview opportunities"
  },
  offers: {
    label: "Offers",
    icon: Trophy,
    color: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300", 
    description: "Count job offers received"
  },
  income: {
    label: "Income",
    icon: TrendingUp,
    color: "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
    description: "Target salary or hourly rate"
  },
  activity: {
    label: "Activity",
    icon: Clock,
    color: "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300",
    description: "Daily/weekly activities"
  },
  timeline: {
    label: "Timeline",
    icon: CalendarIcon,
    color: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
    description: "Date-based milestones"
  },
};

const periodConfig = {
  daily: "Daily",
  weekly: "Weekly", 
  monthly: "Monthly",
  quarterly: "Quarterly",
  custom: "Custom Period"
};

export default function Goals() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<any>(null);
  const { toast } = useToast();

  // Fetch goals
  const { data: goals = [], isLoading } = useQuery({
    queryKey: ["/api/goals"],
    queryFn: () => fetch("/api/goals?withProgress=true").then(res => res.json())
  });

  // Create goal mutation
  const createGoalMutation = useMutation({
    mutationFn: (data: GoalFormData) => apiRequest("POST", "/api/goals", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/goals"] });
      setIsAddDialogOpen(false);
      toast({
        title: "Goal Created",
        description: "Your new goal has been created successfully!"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create goal. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Update goal mutation
  const updateGoalMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<GoalFormData> }) => 
      apiRequest("PUT", `/api/goals/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/goals"] });
      setEditingGoal(null);
      toast({
        title: "Goal Updated",
        description: "Goal has been updated successfully!"
      });
    }
  });

  // Delete goal mutation
  const deleteGoalMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/goals/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/goals"] });
      toast({
        title: "Goal Deleted",
        description: "Goal has been deleted successfully."
      });
    }
  });

  // Form setup
  const form = useForm<GoalFormData>({
    resolver: zodResolver(goalFormSchema),
    defaultValues: {
      title: "",
      description: "",
      type: "applications",
      period: "monthly",
      targetValue: "",
      startDate: new Date(),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
    }
  });

  const onSubmit = (data: GoalFormData) => {
    if (editingGoal) {
      updateGoalMutation.mutate({ id: editingGoal.id, data });
    } else {
      createGoalMutation.mutate(data);
    }
  };

  // Calculate progress percentage
  const getProgressPercentage = (goal: any) => {
    const current = parseFloat(goal.currentValue || "0");
    const target = parseFloat(goal.targetValue || "1");
    return Math.min(Math.round((current / target) * 100), 100);
  };

  // Get status color based on progress
  const getStatusColor = (goal: any) => {
    const progress = getProgressPercentage(goal);
    const isOverdue = new Date() > new Date(goal.endDate);
    
    if (goal.isCompleted) return "text-green-600";
    if (isOverdue) return "text-red-600";
    if (progress >= 80) return "text-yellow-600";
    return "text-blue-600";
  };

  const getStatusIcon = (goal: any) => {
    const progress = getProgressPercentage(goal);
    const isOverdue = new Date() > new Date(goal.endDate);
    
    if (goal.isCompleted) return CheckCircle2;
    if (isOverdue) return AlertTriangle;
    return Clock;
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-32 bg-muted rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" data-testid="text-goals-title">Goals Dashboard</h1>
          <p className="text-muted-foreground">Track your job search progress and achievements</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-goal">
              <Plus className="mr-2 h-4 w-4" />
              Add Goal
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingGoal ? "Edit Goal" : "Create New Goal"}</DialogTitle>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Goal Title</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Apply to 20 jobs this month" {...field} data-testid="input-goal-title" />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Additional details about this goal..." {...field} data-testid="input-goal-description" />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Goal Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-goal-type">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {Object.entries(goalTypeConfig).map(([key, config]) => (
                              <SelectItem key={key} value={key} data-testid={`goal-type-${key}`}>
                                {config.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="period"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Period</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-goal-period">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {Object.entries(periodConfig).map(([key, label]) => (
                              <SelectItem key={key} value={key} data-testid={`goal-period-${key}`}>
                                {label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="targetValue"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Target Value</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="e.g., 20" {...field} data-testid="input-goal-target" />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="startDate"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Start Date</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant={"outline"}
                                className={cn(
                                  "w-full pl-3 text-left font-normal",
                                  !field.value && "text-muted-foreground"
                                )}
                                data-testid="button-start-date"
                              >
                                {field.value ? (
                                  format(field.value, "PPP")
                                ) : (
                                  <span>Pick a date</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              disabled={(date) =>
                                date < new Date("1900-01-01")
                              }
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="endDate"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>End Date</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant={"outline"}
                                className={cn(
                                  "w-full pl-3 text-left font-normal",
                                  !field.value && "text-muted-foreground"
                                )}
                                data-testid="button-end-date"
                              >
                                {field.value ? (
                                  format(field.value, "PPP")
                                ) : (
                                  <span>Pick a date</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              disabled={(date) =>
                                date < new Date("1900-01-01")
                              }
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                      </FormItem>
                    )}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => {
                      setIsAddDialogOpen(false);
                      setEditingGoal(null);
                      form.reset();
                    }}
                    data-testid="button-cancel-goal"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createGoalMutation.isPending || updateGoalMutation.isPending}
                    data-testid="button-save-goal"
                  >
                    {createGoalMutation.isPending || updateGoalMutation.isPending ? "Saving..." : editingGoal ? "Update Goal" : "Create Goal"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Goals Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Goals</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-total-goals">{goals.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600" data-testid="stat-completed-goals">
              {goals.filter((goal: any) => goal.isCompleted).length}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Clock className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600" data-testid="stat-progress-goals">
              {goals.filter((goal: any) => !goal.isCompleted && goal.isActive).length}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Progress</CardTitle>
            <TrendingUp className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600" data-testid="stat-avg-progress">
              {goals.length > 0 ? Math.round(goals.reduce((acc: number, goal: any) => acc + getProgressPercentage(goal), 0) / goals.length) : 0}%
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Goals List */}
      <div className="space-y-4">
        {goals.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Target className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium text-muted-foreground mb-2">No Goals Yet</h3>
              <p className="text-muted-foreground text-center mb-4">
                Create your first goal to start tracking your job search progress
              </p>
              <Button onClick={() => setIsAddDialogOpen(true)} data-testid="button-create-first-goal">
                <Plus className="mr-2 h-4 w-4" />
                Create Your First Goal
              </Button>
            </CardContent>
          </Card>
        ) : (
          goals.map((goal: any) => {
            const typeConfig = goalTypeConfig[goal.type as keyof typeof goalTypeConfig];
            const StatusIcon = getStatusIcon(goal);
            const progress = getProgressPercentage(goal);
            
            return (
              <Card key={goal.id} className="hover:shadow-md transition-shadow" data-testid={`card-goal-${goal.id}`}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <div className={cn("p-2 rounded-lg", typeConfig.color)}>
                        <typeConfig.icon className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-lg" data-testid={`text-goal-title-${goal.id}`}>{goal.title}</CardTitle>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" data-testid={`badge-goal-type-${goal.id}`}>
                            {typeConfig.label}
                          </Badge>
                          <Badge variant="outline" data-testid={`badge-goal-period-${goal.id}`}>
                            {periodConfig[goal.period as keyof typeof periodConfig]}
                          </Badge>
                          <div className={cn("flex items-center gap-1", getStatusColor(goal))}>
                            <StatusIcon className="h-4 w-4" />
                            <span className="text-sm font-medium">
                              {goal.isCompleted ? "Completed" : new Date() > new Date(goal.endDate) ? "Overdue" : "Active"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingGoal(goal);
                          form.reset({
                            title: goal.title,
                            description: goal.description || "",
                            type: goal.type,
                            period: goal.period,
                            targetValue: goal.targetValue,
                            startDate: new Date(goal.startDate),
                            endDate: new Date(goal.endDate),
                          });
                          setIsAddDialogOpen(true);
                        }}
                        data-testid={`button-edit-goal-${goal.id}`}
                      >
                        <Edit3 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteGoalMutation.mutate(goal.id)}
                        data-testid={`button-delete-goal-${goal.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {goal.description && (
                    <p className="text-muted-foreground mb-4" data-testid={`text-goal-description-${goal.id}`}>
                      {goal.description}
                    </p>
                  )}
                  
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Progress</span>
                      <span className="text-sm text-muted-foreground" data-testid={`text-goal-progress-${goal.id}`}>
                        {goal.currentValue} / {goal.targetValue}
                      </span>
                    </div>
                    <Progress value={progress} className="h-2" data-testid={`progress-goal-${goal.id}`} />
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>{progress}% complete</span>
                      <span>Due {format(new Date(goal.endDate), "MMM d, yyyy")}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}