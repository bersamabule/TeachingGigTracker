import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from "recharts";
import { 
  TrendingUp, Target, Clock, Building2, DollarSign, Users, 
  Award, AlertTriangle, CheckCircle, Activity, Star, Zap
} from "lucide-react";
import { useState } from "react";

const colors = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

// Mock data for demonstration - in real app this would come from API
const performanceData = [
  { month: "Jan", applications: 4, interviews: 2, accepted: 1, income: 1200 },
  { month: "Feb", applications: 6, interviews: 3, accepted: 2, income: 2400 },
  { month: "Mar", applications: 8, interviews: 5, accepted: 2, income: 2800 },
  { month: "Apr", applications: 5, interviews: 4, accepted: 3, income: 3200 },
  { month: "May", applications: 7, interviews: 4, accepted: 2, income: 3000 },
  { month: "Jun", applications: 9, interviews: 6, accepted: 4, income: 3800 },
];

const tierAnalysis = [
  { tier: "Tier 1 (Premium)", applications: 12, success: 8, rate: 67 },
  { tier: "Tier 2 (Excellent)", applications: 18, success: 10, rate: 56 },
  { tier: "Tier 3 (Solid)", applications: 24, success: 12, rate: 50 },
];

const marketAnalysis = [
  { market: "Chinese Students", applications: 15, success: 10, avgPay: 28 },
  { market: "Vietnamese Students", applications: 12, success: 8, avgPay: 22 },
  { market: "Global Markets", applications: 18, success: 9, avgPay: 25 },
  { market: "Indonesian Students", applications: 8, success: 5, avgPay: 20 },
];

const radarData = [
  { skill: "Pay Potential", score: 85 },
  { skill: "Market Match", score: 90 },
  { skill: "Requirements", score: 75 },
  { skill: "Competition", score: 60 },
  { skill: "Growth", score: 80 },
  { skill: "Stability", score: 70 },
];

export default function Analytics() {
  const [timeRange, setTimeRange] = useState("6months");
  
  const { data: stats } = useQuery({
    queryKey: ['/api/dashboard/stats'],
  });

  const { data: applications } = useQuery({
    queryKey: ['/api/applications'],
  });

  const { data: companies } = useQuery({
    queryKey: ['/api/companies'],
  });

  const conversionRate = (stats as any)?.pipelineStats ? 
    Math.round((((stats as any).pipelineStats.interview + (stats as any).pipelineStats.accepted) / Math.max(1, (stats as any).totalApplications || 0)) * 100) : 0;

  const successRate = (stats as any)?.pipelineStats ? 
    Math.round(((stats as any).pipelineStats.accepted / Math.max(1, (stats as any).totalApplications || 0)) * 100) : 0;

  const averageTimeToResponse = 7; // Mock data - would calculate from actual data
  const targetMonthlyIncome = 4000;
  const currentProjectedIncome = (stats as any)?.projectedIncome || 0;

  // Pipeline Analytics Calculations
  const pipelineApps = Array.isArray(applications) ? applications : [];
  
  // Average Lead Score
  const avgLeadScore = pipelineApps.length > 0 
    ? Math.round(pipelineApps.reduce((sum: number, app: any) => sum + (app.leadScore || 0), 0) / pipelineApps.length)
    : 0;

  // Source Performance Analysis
  const sourcePerformance = pipelineApps.reduce((acc: any, app: any) => {
    const source = app.source || 'other';
    if (!acc[source]) {
      acc[source] = { total: 0, interviews: 0, accepted: 0 };
    }
    acc[source].total++;
    if (app.status === 'interview' || app.status === 'accepted') acc[source].interviews++;
    if (app.status === 'accepted') acc[source].accepted++;
    return acc;
  }, {});

  const sourceData = Object.entries(sourcePerformance).map(([source, data]: [string, any]) => ({
    source,
    total: data.total,
    interviews: data.interviews,
    accepted: data.accepted,
    conversionRate: data.total > 0 ? Math.round((data.interviews / data.total) * 100) : 0,
    successRate: data.total > 0 ? Math.round((data.accepted / data.total) * 100) : 0,
  }));

  // Priority Performance Analysis
  const priorityPerformance = pipelineApps.reduce((acc: any, app: any) => {
    const priority = app.priority || 'low';
    if (!acc[priority]) {
      acc[priority] = { total: 0, interviews: 0, accepted: 0 };
    }
    acc[priority].total++;
    if (app.status === 'interview' || app.status === 'accepted') acc[priority].interviews++;
    if (app.status === 'accepted') acc[priority].accepted++;
    return acc;
  }, {});

  const priorityData = Object.entries(priorityPerformance).map(([priority, data]: [string, any]) => ({
    priority,
    total: data.total,
    interviews: data.interviews,
    accepted: data.accepted,
    conversionRate: data.total > 0 ? Math.round((data.interviews / data.total) * 100) : 0,
    successRate: data.total > 0 ? Math.round((data.accepted / data.total) * 100) : 0,
  }));

  // Lead Score Performance Analysis
  const leadScoreRanges = [
    { range: '0-20', min: 0, max: 20 },
    { range: '21-40', min: 21, max: 40 },
    { range: '41-60', min: 41, max: 60 },
    { range: '61-80', min: 61, max: 80 },
    { range: '81-100', min: 81, max: 100 },
  ];

  const leadScoreData = leadScoreRanges.map(({ range, min, max }) => {
    const rangeApps = pipelineApps.filter((app: any) => {
      const score = app.leadScore || 0;
      return score >= min && score <= max;
    });
    const interviews = rangeApps.filter((app: any) => app.status === 'interview' || app.status === 'accepted').length;
    const accepted = rangeApps.filter((app: any) => app.status === 'accepted').length;
    
    return {
      range,
      total: rangeApps.length,
      interviews,
      accepted,
      conversionRate: rangeApps.length > 0 ? Math.round((interviews / rangeApps.length) * 100) : 0,
      successRate: rangeApps.length > 0 ? Math.round((accepted / rangeApps.length) * 100) : 0,
    };
  });

  return (
    <div data-testid="analytics-page">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground" data-testid="page-title">
            Analytics Dashboard
          </h1>
          <p className="text-muted-foreground">
            Analyze your job search performance and market insights
          </p>
        </div>
        <Select value={timeRange} onValueChange={setTimeRange}>
          <SelectTrigger className="w-40" data-testid="select-time-range">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1month">Last Month</SelectItem>
            <SelectItem value="3months">Last 3 Months</SelectItem>
            <SelectItem value="6months">Last 6 Months</SelectItem>
            <SelectItem value="1year">Last Year</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Key Performance Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card data-testid="kpi-conversion-rate">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Conversion Rate</p>
                <p className="text-2xl font-bold text-foreground">{conversionRate}%</p>
              </div>
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="text-blue-600" />
              </div>
            </div>
            <Progress value={conversionRate} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-1">Applications to interviews</p>
          </CardContent>
        </Card>

        <Card data-testid="kpi-success-rate">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Success Rate</p>
                <p className="text-2xl font-bold text-foreground">{successRate}%</p>
              </div>
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <Target className="text-green-600" />
              </div>
            </div>
            <Progress value={successRate} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-1">Applications to acceptances</p>
          </CardContent>
        </Card>

        <Card data-testid="kpi-response-time">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Avg Response Time</p>
                <p className="text-2xl font-bold text-foreground">{averageTimeToResponse} days</p>
              </div>
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <Clock className="text-orange-600" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">From application to response</p>
          </CardContent>
        </Card>

        <Card data-testid="kpi-income-progress">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Income Goal</p>
                <p className="text-2xl font-bold text-foreground">
                  {Math.round((currentProjectedIncome / targetMonthlyIncome) * 100)}%
                </p>
              </div>
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <DollarSign className="text-green-600" />
              </div>
            </div>
            <Progress value={(currentProjectedIncome / targetMonthlyIncome) * 100} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-1">
              ${currentProjectedIncome.toLocaleString()} / ${targetMonthlyIncome.toLocaleString()}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Tabs */}
      <Tabs defaultValue="performance" className="space-y-6">
        <TabsList>
          <TabsTrigger value="performance" data-testid="tab-performance">Performance</TabsTrigger>
          <TabsTrigger value="pipeline" data-testid="tab-pipeline">Pipeline</TabsTrigger>
          <TabsTrigger value="market" data-testid="tab-market">Market Analysis</TabsTrigger>
          <TabsTrigger value="companies" data-testid="tab-companies">Company Insights</TabsTrigger>
          <TabsTrigger value="strategy" data-testid="tab-strategy">Strategy</TabsTrigger>
        </TabsList>

        <TabsContent value="performance">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Performance Trend */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Application Performance Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={performanceData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="applications" stroke="hsl(var(--chart-1))" strokeWidth={2} />
                    <Line type="monotone" dataKey="interviews" stroke="hsl(var(--chart-2))" strokeWidth={2} />
                    <Line type="monotone" dataKey="accepted" stroke="hsl(var(--chart-3))" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
                <div className="flex justify-center space-x-6 mt-4">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: "hsl(var(--chart-1))" }}></div>
                    <span className="text-sm">Applications</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: "hsl(var(--chart-2))" }}></div>
                    <span className="text-sm">Interviews</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: "hsl(var(--chart-3))" }}></div>
                    <span className="text-sm">Accepted</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Monthly Income Trend */}
            <Card>
              <CardHeader>
                <CardTitle>Income Progression</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={performanceData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(value) => [`$${value}`, 'Income']} />
                    <Bar dataKey="income" fill="hsl(var(--chart-1))" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Success Metrics */}
            <Card>
              <CardHeader>
                <CardTitle>Success Metrics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Application → Interview</span>
                  <div className="flex items-center space-x-2">
                    <Progress value={conversionRate} className="w-20" />
                    <span className="text-sm font-medium">{conversionRate}%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Interview → Offer</span>
                  <div className="flex items-center space-x-2">
                    <Progress value={75} className="w-20" />
                    <span className="text-sm font-medium">75%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Overall Success</span>
                  <div className="flex items-center space-x-2">
                    <Progress value={successRate} className="w-20" />
                    <span className="text-sm font-medium">{successRate}%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Goal Achievement</span>
                  <div className="flex items-center space-x-2">
                    <Progress value={(currentProjectedIncome / targetMonthlyIncome) * 100} className="w-20" />
                    <span className="text-sm font-medium">
                      {Math.round((currentProjectedIncome / targetMonthlyIncome) * 100)}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="pipeline">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pipeline KPIs */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Pipeline Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-foreground">{avgLeadScore}</div>
                    <div className="text-sm text-muted-foreground">Average Lead Score</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-foreground">{sourceData.length}</div>
                    <div className="text-sm text-muted-foreground">Active Sources</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-foreground">
                      {priorityData.find(p => p.priority === 'high')?.total || 0}
                    </div>
                    <div className="text-sm text-muted-foreground">High Priority Applications</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Source Performance */}
            <Card>
              <CardHeader>
                <CardTitle>Source Effectiveness</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={sourceData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="source" />
                    <YAxis />
                    <Tooltip formatter={(value, name) => [`${value}%`, name === 'conversionRate' ? 'Conversion Rate' : 'Success Rate']} />
                    <Bar dataKey="conversionRate" fill="hsl(var(--chart-1))" name="Conversion Rate" />
                    <Bar dataKey="successRate" fill="hsl(var(--chart-2))" name="Success Rate" />
                  </BarChart>
                </ResponsiveContainer>
                <div className="mt-4 space-y-2">
                  {sourceData.map((source) => (
                    <div key={source.source} className="text-sm flex justify-between">
                      <span className="capitalize">{source.source.replace('_', ' ')}</span>
                      <span>{source.total} apps, {source.conversionRate}% conv.</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Priority Analysis */}
            <Card>
              <CardHeader>
                <CardTitle>Priority Impact</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={priorityData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="priority" />
                    <YAxis />
                    <Tooltip formatter={(value, name) => [`${value}%`, name === 'conversionRate' ? 'Conversion Rate' : 'Success Rate']} />
                    <Bar dataKey="conversionRate" fill="hsl(var(--chart-3))" name="Conversion Rate" />
                    <Bar dataKey="successRate" fill="hsl(var(--chart-4))" name="Success Rate" />
                  </BarChart>
                </ResponsiveContainer>
                <div className="mt-4 space-y-2">
                  {priorityData.map((priority) => (
                    <div key={priority.priority} className="text-sm flex justify-between">
                      <span className="capitalize">{priority.priority} Priority</span>
                      <span>{priority.total} apps, {priority.successRate}% success</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Lead Score Analysis */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Lead Quality Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={leadScoreData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="range" />
                    <YAxis />
                    <Tooltip formatter={(value, name) => [
                      `${value}${name === 'total' ? ' applications' : '%'}`, 
                      name === 'total' ? 'Total Applications' : 
                      name === 'conversionRate' ? 'Conversion Rate' : 'Success Rate'
                    ]} />
                    <Bar dataKey="total" fill="hsl(var(--chart-1))" name="Total Applications" />
                    <Bar dataKey="conversionRate" fill="hsl(var(--chart-2))" name="Conversion Rate" />
                    <Bar dataKey="successRate" fill="hsl(var(--chart-3))" name="Success Rate" />
                  </BarChart>
                </ResponsiveContainer>
                <div className="mt-4 grid grid-cols-2 md:grid-cols-5 gap-4">
                  {leadScoreData.map((range) => (
                    <div key={range.range} className="text-center p-3 bg-muted rounded-lg">
                      <div className="font-medium">{range.range}</div>
                      <div className="text-sm text-muted-foreground">{range.total} apps</div>
                      <div className="text-sm font-medium">{range.successRate}% success</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Pipeline Insights */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Target className="w-5 h-5 mr-2" />
                  Pipeline Insights
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Best Source Insight */}
                {sourceData.length > 0 && (() => {
                  const bestSource = sourceData.reduce((best, current) => 
                    current.successRate > best.successRate ? current : best, sourceData[0]);
                  return (
                    <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                      <div className="flex items-start space-x-3">
                        <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                        <div>
                          <div className="font-medium text-green-900 dark:text-green-100">
                            Best Performing Source: {bestSource.source.replace('_', ' ')}
                          </div>
                          <div className="text-sm text-green-700 dark:text-green-300">
                            {bestSource.successRate}% success rate from {bestSource.total} applications. Focus your efforts here.
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
                
                {/* Lead Score Insight */}
                {avgLeadScore > 0 && (
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                    <div className="flex items-start space-x-3">
                      <Star className="w-5 h-5 text-blue-600 mt-0.5" />
                      <div>
                        <div className="font-medium text-blue-900 dark:text-blue-100">
                          Lead Quality: {avgLeadScore > 70 ? 'Excellent' : avgLeadScore > 50 ? 'Good' : 'Needs Improvement'}
                        </div>
                        <div className="text-sm text-blue-700 dark:text-blue-300">
                          Average lead score of {avgLeadScore}/100. {avgLeadScore < 60 ? 'Focus on higher-quality opportunities' : 'Keep targeting quality leads'}.
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Priority Strategy Insight */}
                {priorityData.length > 0 && (() => {
                  const highPriority = priorityData.find(p => p.priority === 'high');
                  const lowPriority = priorityData.find(p => p.priority === 'low');
                  const shouldFocusOnHighPriority = highPriority && lowPriority && 
                    highPriority.successRate > lowPriority.successRate;
                  
                  return shouldFocusOnHighPriority ? (
                    <div className="p-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg">
                      <div className="flex items-start space-x-3">
                        <Zap className="w-5 h-5 text-orange-600 mt-0.5" />
                        <div>
                          <div className="font-medium text-orange-900 dark:text-orange-100">
                            Priority Strategy Working
                          </div>
                          <div className="text-sm text-orange-700 dark:text-orange-300">
                            High priority applications show {highPriority?.successRate}% success vs {lowPriority?.successRate}% for low priority. Continue prioritizing!
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null;
                })()}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="market">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Market Performance */}
            <Card>
              <CardHeader>
                <CardTitle>Market Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {marketAnalysis.map((market, index) => (
                    <div key={market.market} className="p-4 border border-border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium">{market.market}</span>
                        <Badge variant="secondary">${market.avgPay}/hr avg</Badge>
                      </div>
                      <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
                        <span>{market.applications} applications</span>
                        <span>{market.success} successful</span>
                      </div>
                      <Progress value={(market.success / market.applications) * 100} />
                      <div className="text-xs text-muted-foreground mt-1">
                        {Math.round((market.success / market.applications) * 100)}% success rate
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Tier Analysis */}
            <Card>
              <CardHeader>
                <CardTitle>Tier Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={tierAnalysis} layout="horizontal">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="tier" type="category" width={100} />
                    <Tooltip />
                    <Bar dataKey="rate" fill="hsl(var(--chart-1))" />
                  </BarChart>
                </ResponsiveContainer>
                <div className="mt-4 space-y-2">
                  {tierAnalysis.map((tier) => (
                    <div key={tier.tier} className="text-sm flex justify-between">
                      <span>{tier.tier}</span>
                      <span>{tier.success}/{tier.applications} ({tier.rate}%)</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Geographic Distribution */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Student Market Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {marketAnalysis.map((market, index) => (
                    <div key={market.market} className="text-center p-4 bg-muted rounded-lg">
                      <div className="text-2xl font-bold text-foreground">
                        {Math.round((market.success / market.applications) * 100)}%
                      </div>
                      <div className="text-sm text-muted-foreground">{market.market}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        ${market.avgPay}/hr average
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="companies">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Performing Companies */}
            <Card>
              <CardHeader>
                <CardTitle>Top Performing Companies</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {(Array.isArray(companies) ? companies : []).slice(0, 5).map((company: any, index: number) => (
                    <div key={company.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div>
                        <div className="font-medium">{company.name}</div>
                        <div className="text-sm text-muted-foreground">
                          ${company.payRangeMin}-${company.payRangeMax}/hr
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">{company.priorityScore}/10</div>
                        <div className="text-xs text-muted-foreground">Priority Score</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Company Radar Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Market Position Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="skill" />
                    <PolarRadiusAxis domain={[0, 100]} />
                    <Radar
                      name="Score"
                      dataKey="score"
                      stroke="hsl(var(--chart-1))"
                      fill="hsl(var(--chart-1))"
                      fillOpacity={0.3}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="strategy">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recommendations */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Award className="w-5 h-5 mr-2" />
                  Strategic Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                  <div className="flex items-start space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                    <div>
                      <div className="font-medium text-green-900 dark:text-green-100">
                        Focus on Tier 1 Companies
                      </div>
                      <div className="text-sm text-green-700 dark:text-green-300">
                        Your success rate with premium companies is 67%. Target more Tier 1 opportunities.
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                  <div className="flex items-start space-x-3">
                    <Activity className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <div className="font-medium text-blue-900 dark:text-blue-100">
                        Optimize Chinese Market
                      </div>
                      <div className="text-sm text-blue-700 dark:text-blue-300">
                        Chinese student market shows highest conversion. Consider specialization.
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="p-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg">
                  <div className="flex items-start space-x-3">
                    <AlertTriangle className="w-5 h-5 text-orange-600 mt-0.5" />
                    <div>
                      <div className="font-medium text-orange-900 dark:text-orange-100">
                        Improve Follow-up Strategy
                      </div>
                      <div className="text-sm text-orange-700 dark:text-orange-300">
                        Average response time is 7 days. Consider more proactive follow-ups.
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Goal Tracking */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Target className="w-5 h-5 mr-2" />
                  Goal Tracking
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <div className="flex justify-between text-sm font-medium mb-2">
                    <span>Monthly Income Goal</span>
                    <span>${currentProjectedIncome.toLocaleString()} / $4,000</span>
                  </div>
                  <Progress value={(currentProjectedIncome / 4000) * 100} />
                  <div className="text-xs text-muted-foreground mt-1">
                    {Math.round((currentProjectedIncome / 4000) * 100)}% of target achieved
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between text-sm font-medium mb-2">
                    <span>Application Target</span>
                    <span>{(stats as any)?.totalApplications || 0} / 50</span>
                  </div>
                  <Progress value={(((stats as any)?.totalApplications || 0) / 50) * 100} />
                  <div className="text-xs text-muted-foreground mt-1">
                    {Math.round((((stats as any)?.totalApplications || 0) / 50) * 100)}% of monthly target
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between text-sm font-medium mb-2">
                    <span>Success Rate Target</span>
                    <span>{successRate}% / 25%</span>
                  </div>
                  <Progress value={(successRate / 25) * 100} />
                  <div className="text-xs text-muted-foreground mt-1">
                    {successRate >= 25 ? "Target achieved!" : "Keep improving"}
                  </div>
                </div>
                
                <div className="pt-4 border-t border-border">
                  <div className="text-sm font-medium mb-2">Next Actions</div>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Apply to 3 more Tier 1 companies this week</li>
                    <li>• Follow up on pending applications from last week</li>
                    <li>• Update teaching portfolio for Chinese market</li>
                    <li>• Research 2 new high-paying opportunities</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
