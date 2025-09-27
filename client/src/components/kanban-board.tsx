import { useState, memo, useMemo, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Clock, Send, AlertCircle, CheckCircle2, XCircle, 
  Edit3, Trash2, ExternalLink, Star, Target, TrendingUp, 
  Users, Linkedin, Globe, UserCheck
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface Application {
  id: string;
  company?: {
    name: string;
    applicationUrl?: string;
  };
  status: 'not_started' | 'applied' | 'interview' | 'accepted' | 'rejected';
  applicationDate?: string;
  followUpDate?: string;
  interviewDate?: string;
  decisionDate?: string;
  notes?: string;
  nextAction?: string;
  hourlyRate?: string;
  hoursPerWeek?: number;
  // Sales-focused pipeline fields
  leadScore?: number;
  source?: 'linkedin' | 'job_board' | 'referral' | 'company_website' | 'recruiter' | 'networking' | 'cold_outreach' | 'other';
  priority?: 'low' | 'medium' | 'high' | 'critical';
}

interface KanbanBoardProps {
  applications: Application[];
  onEdit: (application: Application) => void;
  onDelete: (id: string) => void;
}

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

// Memoized ApplicationCard component to prevent unnecessary re-renders
const ApplicationCard = memo(({ app, onEdit, onDelete }: { 
  app: Application; 
  onEdit: (app: Application) => void; 
  onDelete: (id: string) => void; 
}) => {
  // Memoize expensive date formatting
  const formattedDates = useMemo(() => {
    return {
      applicationDate: app.applicationDate ? format(new Date(app.applicationDate), "MMM dd") : null,
      interviewDate: app.interviewDate ? format(new Date(app.interviewDate), "MMM dd") : null,
      followUpDate: app.followUpDate ? format(new Date(app.followUpDate), "MMM dd") : null,
    };
  }, [app.applicationDate, app.interviewDate, app.followUpDate]);

  const handleEdit = useCallback(() => onEdit(app), [app, onEdit]);
  const handleDelete = useCallback(() => onDelete(app.id), [app.id, onDelete]);
  const handleOpenUrl = useCallback(() => {
    if (app.company?.applicationUrl) {
      window.open(app.company.applicationUrl, '_blank');
    }
  }, [app.company?.applicationUrl]);

  return (
    <Card 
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
            onClick={handleEdit}
            data-testid={`button-edit-${app.id}`}
          >
            <Edit3 className="h-3 w-3" />
          </Button>
          <Button 
            size="sm" 
            variant="ghost" 
            className="h-6 w-6 p-0 text-destructive"
            onClick={handleDelete}
            data-testid={`button-delete-${app.id}`}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Sales Pipeline Features */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2">
          {/* Lead Score */}
          {app.leadScore !== undefined && app.leadScore > 0 && (
            <div className="flex items-center space-x-1">
              <Star className="w-3 h-3 text-yellow-500" />
              <span className="text-xs font-medium text-yellow-600">{app.leadScore}</span>
            </div>
          )}
          
          {/* Source */}
          {app.source && sourceConfig[app.source] && (() => {
            const SourceIcon = sourceConfig[app.source].icon;
            return (
              <div className="flex items-center space-x-1" title={sourceConfig[app.source].label}>
                <SourceIcon className="w-3 h-3 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">{sourceConfig[app.source].label}</span>
              </div>
            );
          })()}
        </div>
        
        {/* Priority Badge */}
        {app.priority && priorityConfig[app.priority] && (() => {
          const PriorityIcon = priorityConfig[app.priority].icon;
          return (
            <Badge 
              variant="secondary" 
              className={cn("text-xs px-2 py-0.5", priorityConfig[app.priority].color)}
              data-testid={`priority-${app.priority}`}
            >
              <PriorityIcon className="w-3 h-3 mr-1" />
              {priorityConfig[app.priority].label}
            </Badge>
          );
        })()}
      </div>
      
      {app.hourlyRate && (
        <div className="text-xs text-green-600 font-medium mb-1">
          ${app.hourlyRate}/hour
        </div>
      )}
      
      {formattedDates.applicationDate && (
        <div className="text-xs text-muted-foreground mb-2">
          Applied: {formattedDates.applicationDate}
        </div>
      )}
      
      {formattedDates.interviewDate && (
        <div className="text-xs text-blue-600 mb-2">
          Interview: {formattedDates.interviewDate}
        </div>
      )}
      
      {formattedDates.followUpDate && (
        <div className="text-xs text-orange-600 mb-2">
          Follow-up: {formattedDates.followUpDate}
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
          onClick={handleOpenUrl}
          data-testid={`button-company-url-${app.id}`}
        >
          <ExternalLink className="w-3 h-3 mr-1" />
          View Job
        </Button>
      )}
    </Card>
  );
});

ApplicationCard.displayName = 'ApplicationCard';

// Memoized KanbanColumn component
const KanbanColumn = memo(({ 
  status, 
  applications, 
  onEdit, 
  onDelete 
}: { 
  status: keyof typeof statusConfig;
  applications: Application[];
  onEdit: (app: Application) => void;
  onDelete: (id: string) => void;
}) => {
  const StatusIcon = statusConfig[status].icon;
  
  return (
    <Card className="kanban-column" data-testid={`kanban-column-${status}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <StatusIcon className="w-4 h-4" />
            <CardTitle className="text-sm font-medium">
              {statusConfig[status].label}
            </CardTitle>
          </div>
          <Badge variant="secondary" className="text-xs" data-testid={`status-count-${status}`}>
            {applications.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pb-6">
        {applications.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <div className="text-sm">No applications</div>
          </div>
        ) : (
          applications.map((app) => (
            <ApplicationCard
              key={app.id}
              app={app}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))
        )}
      </CardContent>
    </Card>
  );
});

KanbanColumn.displayName = 'KanbanColumn';

export default memo(function KanbanBoard({ applications, onEdit, onDelete }: KanbanBoardProps) {
  // Memoize expensive grouping operation
  const applicationsByStatus = useMemo(() => {
    return applications.reduce((acc, app) => {
      if (!acc[app.status]) {
        acc[app.status] = [];
      }
      acc[app.status].push(app);
      return acc;
    }, {} as Record<string, Application[]>);
  }, [applications]);

  const statuses = useMemo(() => 
    Object.keys(statusConfig) as Array<keyof typeof statusConfig>, 
    []
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6" data-testid="kanban-board">
      {statuses.map((status) => (
        <KanbanColumn
          key={status}
          status={status}
          applications={applicationsByStatus[status] || []}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
});
