import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { queryClient } from "@/lib/queryClient";
import StatsCard from "@/components/stats-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Send, TrendingUp, Video, DollarSign, Plus, Search, Calculator, Download,
  ExternalLink, AlertCircle, Clock, FileText, CheckCircle, Calendar, Upload
} from "lucide-react";
import { AchievementProgress } from "@/components/achievements-system";
import { Link } from "wouter";
import { cn } from "@/lib/utils";

interface DashboardStats {
  totalApplications: number;
  responseRate: number;
  activeInterviews: number;
  projectedIncome: number;
  pipelineStats: {
    not_started: number;
    applied: number;
    interview: number;
    accepted: number;
    rejected: number;
  };
}

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ['/api/dashboard/stats'],
  });

  const { data: companies, isLoading: companiesLoading } = useQuery({
    queryKey: ['/api/companies'],
  });

  const { data: applications, isLoading: applicationsLoading } = useQuery({
    queryKey: ['/api/applications'],
  });

  // Seed companies on first load if empty
  useEffect(() => {
    if (companies && Array.isArray(companies) && companies.length === 0) {
      fetch('/api/seed-companies', { method: 'POST' })
        .then(() => {
          // Refresh companies list after seeding using query invalidation
          queryClient.invalidateQueries({ queryKey: ['/api/companies'] });
          queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
        })
        .catch(console.error);
    }
  }, [companies]);

  if (isLoading) {
    return <div className="flex items-center justify-center h-full">Loading dashboard...</div>;
  }

  const topCompanies = Array.isArray(companies) ? companies.slice(0, 3) : [];
  const recentApplications = Array.isArray(applications) ? applications.slice(0, 4) : [];
  const successRate = stats ? Math.round(((stats.pipelineStats.interview + stats.pipelineStats.accepted) / Math.max(1, stats.totalApplications)) * 100) : 0;

  return (
    <div data-testid="dashboard-page">
      {/* Quick Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatsCard
          title="Total Applications"
          value={stats?.totalApplications || 0}
          change="+12%"
          changeType="positive"
          icon={Send}
          iconColor="bg-primary/10 text-primary"
        />
        <StatsCard
          title="Response Rate"
          value={`${stats?.responseRate || 0}%`}
          change="+5%"
          changeType="positive"
          icon={TrendingUp}
          iconColor="bg-green-100 text-green-600"
        />
        <StatsCard
          title="Active Interviews"
          value={stats?.activeInterviews || 0}
          change="3 this week"
          changeType="neutral"
          icon={Video}
          iconColor="bg-orange-100 text-orange-600"
        />
        <StatsCard
          title="Est. Monthly Income"
          value={`$${stats?.projectedIncome?.toLocaleString() || '0'}`}
          change="Target: $4,000"
          changeType="neutral"
          icon={DollarSign}
          iconColor="bg-green-100 text-green-600"
        />
      </div>

      {/* Action Items & Quick Access */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Action Items */}
        <Card data-testid="action-items-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="text-lg font-semibold">Action Items</CardTitle>
            <Badge variant="destructive" className="text-xs">3 urgent</Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-muted rounded-lg border-l-4 border-l-destructive">
              <div className="flex items-center space-x-3">
                <AlertCircle className="text-destructive h-4 w-4" />
                <div>
                  <p className="text-sm font-medium text-foreground">Follow up with AmazingTalker</p>
                  <p className="text-xs text-muted-foreground">Application submitted 5 days ago</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" data-testid="button-mark-complete">
                Mark Complete
              </Button>
            </div>
            <div className="flex items-center justify-between p-3 bg-muted rounded-lg border-l-4 border-l-orange-500">
              <div className="flex items-center space-x-3">
                <Clock className="text-orange-500 h-4 w-4" />
                <div>
                  <p className="text-sm font-medium text-foreground">Interview with Preply</p>
                  <p className="text-xs text-muted-foreground">Tomorrow at 2:00 PM EST</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" data-testid="button-view-details">
                View Details
              </Button>
            </div>
            <div className="flex items-center justify-between p-3 bg-muted rounded-lg border-l-4 border-l-primary">
              <div className="flex items-center space-x-3">
                <FileText className="text-primary h-4 w-4" />
                <div>
                  <p className="text-sm font-medium text-foreground">Update teaching certificates</p>
                  <p className="text-xs text-muted-foreground">For NorthStar American School</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" data-testid="button-upload-docs">
                Upload
              </Button>
            </div>
            <Button variant="ghost" className="w-full" data-testid="button-view-all-actions">
              View All Actions
            </Button>
          </CardContent>
        </Card>

        {/* Quick Access */}
        <Card data-testid="quick-access-card">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Quick Access</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <Link href="/applications">
                <Button className="flex flex-col items-center h-20 w-full" data-testid="button-new-application">
                  <Plus className="text-2xl mb-2" />
                  <span className="text-sm font-medium">New Application</span>
                </Button>
              </Link>
              <Link href="/companies">
                <Button variant="secondary" className="flex flex-col items-center h-20 w-full" data-testid="button-browse-companies">
                  <Search className="text-2xl mb-2" />
                  <span className="text-sm font-medium">Browse Companies</span>
                </Button>
              </Link>
              <Link href="/calculator">
                <Button variant="secondary" className="flex flex-col items-center h-20 w-full" data-testid="button-income-calculator">
                  <Calculator className="text-2xl mb-2" />
                  <span className="text-sm font-medium">Income Calculator</span>
                </Button>
              </Link>
              <Button variant="secondary" className="flex flex-col items-center h-20 w-full" data-testid="button-export-data">
                <Download className="text-2xl mb-2" />
                <span className="text-sm font-medium">Export Data</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Opportunities & Application Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Top Opportunities */}
        <Card className="lg:col-span-2" data-testid="top-opportunities-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="text-lg font-semibold">Top Opportunities</CardTitle>
            <Link href="/companies">
              <Button variant="ghost" size="sm" data-testid="button-view-all-opportunities">
                View All
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Company</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Pay Range</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Students</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Priority</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody className="text-foreground">
                  {companiesLoading ? (
                    <tr><td colSpan={5} className="text-center py-8">Loading companies...</td></tr>
                  ) : topCompanies.length === 0 ? (
                    <tr><td colSpan={5} className="text-center py-8">No companies found</td></tr>
                  ) : (
                    topCompanies.map((company: any) => (
                      <tr key={company.id} className="border-b border-border hover:bg-muted/50" data-testid={`company-row-${company.id}`}>
                        <td className="py-3 px-2">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                              <ExternalLink className="text-primary text-xs" />
                            </div>
                            <div>
                              <p className="font-medium">{company.name}</p>
                              <p className="text-xs text-muted-foreground">{company.teachingFormat}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          <span className="font-semibold text-green-600">
                            ${company.payRangeMin}-${company.payRangeMax}/hr
                          </span>
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex flex-wrap gap-1">
                            {company.targetStudents?.slice(0, 2).map((student: string) => (
                              <Badge key={student} variant="secondary" className="text-xs">
                                {student}
                              </Badge>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex items-center">
                            <div className="w-12 bg-muted rounded-full h-2">
                              <div 
                                className="bg-green-500 h-2 rounded-full priority-bar" 
                                style={{ width: `${(parseFloat(company.priorityScore || '0') / 10) * 100}%` }}
                              />
                            </div>
                            <span className="text-xs text-muted-foreground ml-2">
                              {company.priorityScore}/10
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          <Badge className="status-not-started">Not Started</Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Application Pipeline */}
        <Card data-testid="application-pipeline-card">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Application Pipeline</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-muted rounded-full"></div>
                <span className="text-sm text-muted-foreground">Not Started</span>
              </div>
              <span className="text-sm font-medium text-foreground" data-testid="pipeline-not-started">
                {stats?.pipelineStats.not_started || 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                <span className="text-sm text-muted-foreground">Applied</span>
              </div>
              <span className="text-sm font-medium text-foreground" data-testid="pipeline-applied">
                {stats?.pipelineStats.applied || 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <span className="text-sm text-muted-foreground">Interview</span>
              </div>
              <span className="text-sm font-medium text-foreground" data-testid="pipeline-interview">
                {stats?.pipelineStats.interview || 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-sm text-muted-foreground">Accepted</span>
              </div>
              <span className="text-sm font-medium text-foreground" data-testid="pipeline-accepted">
                {stats?.pipelineStats.accepted || 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-destructive rounded-full"></div>
                <span className="text-sm text-muted-foreground">Rejected</span>
              </div>
              <span className="text-sm font-medium text-foreground" data-testid="pipeline-rejected">
                {stats?.pipelineStats.rejected || 0}
              </span>
            </div>
            
            {/* Pipeline Visual */}
            <div className="mt-6">
              <Progress value={successRate} className="w-full" />
              <p className="text-xs text-muted-foreground mt-2 text-center">
                {successRate}% Success Rate (Interview + Accepted)
              </p>
            </div>
            
            <Link href="/applications">
              <Button variant="ghost" className="w-full" data-testid="button-view-kanban">
                View Kanban Board
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Income Projection, Recent Activity & Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Income Projection */}
        <Card data-testid="income-projection-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="text-lg font-semibold">Income Projection</CardTitle>
            <Link href="/calculator">
              <Button variant="ghost" size="sm" data-testid="button-full-calculator">
                Full Calculator
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Quick Scenario Tabs */}
            <div className="flex space-x-2">
              <Badge className="bg-primary text-primary-foreground">Conservative</Badge>
              <Badge variant="secondary">Realistic</Badge>
              <Badge variant="secondary">Optimistic</Badge>
            </div>
            
            {/* Current Projection */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Monthly (Conservative)</span>
                <span className="text-xl font-bold text-foreground" data-testid="projection-monthly">
                  ${stats?.projectedIncome?.toLocaleString() || '0'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Annual (Conservative)</span>
                <span className="text-lg font-semibold text-foreground" data-testid="projection-annual">
                  ${((stats?.projectedIncome || 0) * 12).toLocaleString()}
                </span>
              </div>
              
              {/* Visual Progress to Goal */}
              <div className="mt-4">
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>Progress to $4,000/month goal</span>
                  <span>{Math.round(((stats?.projectedIncome || 0) / 4000) * 100)}%</span>
                </div>
                <Progress value={Math.min(((stats?.projectedIncome || 0) / 4000) * 100, 100)} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card data-testid="recent-activity-card">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {applicationsLoading ? (
              <div className="text-center py-4">Loading activities...</div>
            ) : recentApplications.length === 0 ? (
              <div className="text-center py-4 text-muted-foreground">No recent activities</div>
            ) : (
              recentApplications.map((app: any, index: number) => (
                <div key={app.id} className="flex items-start space-x-3" data-testid={`activity-${index}`}>
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5",
                    app.status === 'accepted' && "bg-green-100 text-green-600",
                    app.status === 'interview' && "bg-blue-100 text-blue-600",
                    app.status === 'applied' && "bg-orange-100 text-orange-600",
                    app.status === 'not_started' && "bg-muted text-muted-foreground"
                  )}>
                    {app.status === 'accepted' && <CheckCircle className="h-4 w-4" />}
                    {app.status === 'interview' && <Calendar className="h-4 w-4" />}
                    {app.status === 'applied' && <Send className="h-4 w-4" />}
                    {app.status === 'not_started' && <Clock className="h-4 w-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground">
                      {app.status === 'accepted' && `Application accepted at `}
                      {app.status === 'interview' && `Interview scheduled with `}
                      {app.status === 'applied' && `Applied to `}
                      {app.status === 'not_started' && `Added `}
                      <strong>{app.company?.name || 'Unknown Company'}</strong>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {app.updatedAt ? new Date(app.updatedAt).toLocaleDateString() : 'Recently'}
                    </p>
                  </div>
                </div>
              ))
            )}
            <Button variant="ghost" className="w-full" data-testid="button-view-all-activity">
              View All Activity
            </Button>
          </CardContent>
        </Card>

        {/* Achievements */}
        <AchievementProgress />
      </div>
    </div>
  );
}
