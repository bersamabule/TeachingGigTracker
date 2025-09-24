import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calculator as CalculatorIcon, DollarSign, Clock, TrendingUp, Save, Download } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from "recharts";
import { cn } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface CalculatorState {
  hourlyRate: number;
  hoursPerWeek: number;
  commissionRate: number;
  selectedCompanyId: string;
  scenarioType: "conservative" | "realistic" | "optimistic";
}

const scenarioMultipliers = {
  conservative: 0.8,
  realistic: 1.0,
  optimistic: 1.3,
};

const monthlyData = [
  { month: "Jan", conservative: 2400, realistic: 3000, optimistic: 3900 },
  { month: "Feb", conservative: 2500, realistic: 3100, optimistic: 4000 },
  { month: "Mar", conservative: 2600, realistic: 3200, optimistic: 4100 },
  { month: "Apr", conservative: 2700, realistic: 3300, optimistic: 4200 },
  { month: "May", conservative: 2800, realistic: 3400, optimistic: 4300 },
  { month: "Jun", conservative: 2900, realistic: 3500, optimistic: 4400 },
];

const pieColors = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))"];

export default function Calculator() {
  const [calculator, setCalculator] = useState<CalculatorState>({
    hourlyRate: 25,
    hoursPerWeek: 20,
    commissionRate: 15,
    selectedCompanyId: "custom",
    scenarioType: "realistic",
  });

  const { toast } = useToast();

  const { data: companies } = useQuery({
    queryKey: ['/api/companies'],
  });

  const { data: projections } = useQuery({
    queryKey: ['/api/income-projections'],
  });

  const saveProjectionMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest('POST', '/api/income-projections', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/income-projections'] });
      toast({
        title: "Success",
        description: "Income projection saved successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save projection",
        variant: "destructive",
      });
    },
  });

  const calculateIncome = () => {
    const weeklyGross = calculator.hourlyRate * calculator.hoursPerWeek;
    const weeklyNet = weeklyGross * (1 - calculator.commissionRate / 100);
    const monthlyNet = weeklyNet * 4.33; // Average weeks per month
    const annualNet = monthlyNet * 12;
    
    const multiplier = scenarioMultipliers[calculator.scenarioType];
    
    return {
      weekly: weeklyNet * multiplier,
      monthly: monthlyNet * multiplier,
      annual: annualNet * multiplier,
      gross: {
        weekly: weeklyGross * multiplier,
        monthly: weeklyGross * 4.33 * multiplier,
        annual: weeklyGross * 4.33 * 12 * multiplier,
      }
    };
  };

  const income = calculateIncome();

  const handleSaveProjection = () => {
    saveProjectionMutation.mutate({
      companyId: (calculator.selectedCompanyId && calculator.selectedCompanyId !== "custom") ? calculator.selectedCompanyId : null,
      scenarioType: calculator.scenarioType,
      hourlyRate: calculator.hourlyRate.toString(),
      hoursPerWeek: calculator.hoursPerWeek,
      commissionRate: calculator.commissionRate.toString(),
      calculatedMonthlyIncome: income.monthly.toString(),
      calculatedAnnualIncome: income.annual.toString(),
    });
  };

  const taxEstimationData = [
    { name: "Take Home", value: income.annual * 0.75, color: "hsl(var(--chart-1))" },
    { name: "Federal Tax", value: income.annual * 0.15, color: "hsl(var(--chart-2))" },
    { name: "State Tax", value: income.annual * 0.05, color: "hsl(var(--chart-3))" },
    { name: "Self-Employment", value: income.annual * 0.05, color: "hsl(var(--chart-4))" },
  ];

  const progressToGoal = Math.min((income.monthly / 4000) * 100, 100);

  return (
    <div data-testid="calculator-page">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground" data-testid="page-title">
            Income Calculator
          </h1>
          <p className="text-muted-foreground">
            Plan your teaching income with different scenarios and companies
          </p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" data-testid="button-export">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          <Button onClick={handleSaveProjection} disabled={saveProjectionMutation.isPending} data-testid="button-save-projection">
            <Save className="w-4 h-4 mr-2" />
            {saveProjectionMutation.isPending ? "Saving..." : "Save Projection"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Calculator Controls */}
        <Card className="lg:col-span-1" data-testid="calculator-controls">
          <CardHeader>
            <CardTitle className="flex items-center">
              <CalculatorIcon className="w-5 h-5 mr-2" />
              Calculator Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Company Selection */}
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                Company (Optional)
              </label>
              <Select 
                value={calculator.selectedCompanyId} 
                onValueChange={(value) => setCalculator(prev => ({ ...prev, selectedCompanyId: value }))}
              >
                <SelectTrigger data-testid="select-company">
                  <SelectValue placeholder="Select a company" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="custom">Custom Calculation</SelectItem>
                  {Array.isArray(companies) ? companies.map((company: any) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.name} (${company.payRangeMin}-${company.payRangeMax}/hr)
                    </SelectItem>
                  )) : []}
                </SelectContent>
              </Select>
            </div>

            {/* Scenario Type */}
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                Scenario Type
              </label>
              <div className="flex space-x-2">
                {(Object.keys(scenarioMultipliers) as Array<keyof typeof scenarioMultipliers>).map((scenario) => (
                  <Button
                    key={scenario}
                    variant={calculator.scenarioType === scenario ? "default" : "outline"}
                    size="sm"
                    onClick={() => setCalculator(prev => ({ ...prev, scenarioType: scenario }))}
                    data-testid={`button-scenario-${scenario}`}
                  >
                    {scenario.charAt(0).toUpperCase() + scenario.slice(1)}
                  </Button>
                ))}
              </div>
            </div>

            {/* Hourly Rate Slider */}
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                Hourly Rate: ${calculator.hourlyRate}
              </label>
              <Slider
                value={[calculator.hourlyRate]}
                onValueChange={(value) => setCalculator(prev => ({ ...prev, hourlyRate: value[0] }))}
                max={50}
                min={10}
                step={1}
                className="income-slider"
                data-testid="slider-hourly-rate"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>$10</span>
                <span>$50</span>
              </div>
            </div>

            {/* Hours Per Week Slider */}
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                Hours Per Week: {calculator.hoursPerWeek}
              </label>
              <Slider
                value={[calculator.hoursPerWeek]}
                onValueChange={(value) => setCalculator(prev => ({ ...prev, hoursPerWeek: value[0] }))}
                max={40}
                min={5}
                step={1}
                className="income-slider"
                data-testid="slider-hours-per-week"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>5 hrs</span>
                <span>40 hrs</span>
              </div>
            </div>

            {/* Commission Rate Slider */}
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                Commission Rate: {calculator.commissionRate}%
              </label>
              <Slider
                value={[calculator.commissionRate]}
                onValueChange={(value) => setCalculator(prev => ({ ...prev, commissionRate: value[0] }))}
                max={50}
                min={0}
                step={1}
                className="income-slider"
                data-testid="slider-commission-rate"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>0%</span>
                <span>50%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Income Results */}
        <Card className="lg:col-span-2" data-testid="income-results">
          <CardHeader>
            <CardTitle className="flex items-center">
              <DollarSign className="w-5 h-5 mr-2" />
              Income Projection ({calculator.scenarioType})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-foreground" data-testid="weekly-income">
                  ${income.weekly.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </div>
                <div className="text-sm text-muted-foreground">Weekly Net</div>
                <div className="text-xs text-muted-foreground">
                  (${income.gross.weekly.toLocaleString(undefined, { maximumFractionDigits: 0 })} gross)
                </div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-green-600" data-testid="monthly-income">
                  ${income.monthly.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </div>
                <div className="text-sm text-muted-foreground">Monthly Net</div>
                <div className="text-xs text-muted-foreground">
                  (${income.gross.monthly.toLocaleString(undefined, { maximumFractionDigits: 0 })} gross)
                </div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-foreground" data-testid="annual-income">
                  ${income.annual.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </div>
                <div className="text-sm text-muted-foreground">Annual Net</div>
                <div className="text-xs text-muted-foreground">
                  (${income.gross.annual.toLocaleString(undefined, { maximumFractionDigits: 0 })} gross)
                </div>
              </div>
            </div>

            {/* Progress to Goal */}
            <div className="mb-6">
              <div className="flex justify-between text-sm text-muted-foreground mb-2">
                <span>Progress to $4,000/month goal</span>
                <span>{progressToGoal.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-3">
                <div 
                  className="bg-gradient-to-r from-primary to-green-500 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(progressToGoal, 100)}%` }}
                />
              </div>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="text-center p-3 bg-muted rounded-lg">
                <div className="font-semibold text-foreground">
                  ${(income.monthly / calculator.hoursPerWeek / 4.33).toFixed(2)}
                </div>
                <div className="text-muted-foreground">Effective Rate</div>
              </div>
              <div className="text-center p-3 bg-muted rounded-lg">
                <div className="font-semibold text-foreground">
                  {(calculator.hoursPerWeek * 4.33).toFixed(0)} hrs
                </div>
                <div className="text-muted-foreground">Monthly Hours</div>
              </div>
              <div className="text-center p-3 bg-muted rounded-lg">
                <div className="font-semibold text-foreground">
                  ${(income.monthly * calculator.commissionRate / 100).toFixed(0)}
                </div>
                <div className="text-muted-foreground">Monthly Fees</div>
              </div>
              <div className="text-center p-3 bg-muted rounded-lg">
                <div className="font-semibold text-foreground">
                  {calculator.commissionRate === 0 ? "None" : `${calculator.commissionRate}%`}
                </div>
                <div className="text-muted-foreground">Commission</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Analysis */}
      <Tabs defaultValue="projections" className="space-y-6">
        <TabsList>
          <TabsTrigger value="projections" data-testid="tab-projections">Monthly Projections</TabsTrigger>
          <TabsTrigger value="comparison" data-testid="tab-comparison">Scenario Comparison</TabsTrigger>
          <TabsTrigger value="taxes" data-testid="tab-taxes">Tax Estimation</TabsTrigger>
          <TabsTrigger value="history" data-testid="tab-history">Saved Projections</TabsTrigger>
        </TabsList>

        <TabsContent value="projections">
          <Card>
            <CardHeader>
              <CardTitle>Monthly Income Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value) => [`$${value}`, '']} />
                  <Line 
                    type="monotone" 
                    dataKey={calculator.scenarioType} 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={3}
                    dot={{ fill: "hsl(var(--primary))" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="comparison">
          <Card>
            <CardHeader>
              <CardTitle>Scenario Comparison</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value) => [`$${value}`, '']} />
                  <Bar dataKey="conservative" fill="hsl(var(--chart-3))" />
                  <Bar dataKey="realistic" fill="hsl(var(--chart-1))" />
                  <Bar dataKey="optimistic" fill="hsl(var(--chart-2))" />
                </BarChart>
              </ResponsiveContainer>
              <div className="flex justify-center space-x-6 mt-4">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: "hsl(var(--chart-3))" }}></div>
                  <span className="text-sm">Conservative</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: "hsl(var(--chart-1))" }}></div>
                  <span className="text-sm">Realistic</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: "hsl(var(--chart-2))" }}></div>
                  <span className="text-sm">Optimistic</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="taxes">
          <Card>
            <CardHeader>
              <CardTitle>Annual Tax Estimation</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={taxEstimationData}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {taxEstimationData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`$${Math.round(value as number).toLocaleString()}`, '']} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-4">
                  {taxEstimationData.map((item, index) => (
                    <div key={item.name} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div 
                          className="w-4 h-4 rounded-full" 
                          style={{ backgroundColor: pieColors[index % pieColors.length] }}
                        />
                        <span className="font-medium">{item.name}</span>
                      </div>
                      <span className="font-semibold">
                        ${Math.round(item.value).toLocaleString()}
                      </span>
                    </div>
                  ))}
                  <div className="text-xs text-muted-foreground mt-4">
                    * Tax estimates are approximate and for planning purposes only. Consult a tax professional for accurate calculations.
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Saved Projections</CardTitle>
            </CardHeader>
            <CardContent>
              {projections && projections.length > 0 ? (
                <div className="space-y-3">
                  {projections.map((projection: any) => (
                    <div key={projection.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                      <div>
                        <div className="font-medium">
                          {projection.scenarioType.charAt(0).toUpperCase() + projection.scenarioType.slice(1)} Scenario
                        </div>
                        <div className="text-sm text-muted-foreground">
                          ${projection.hourlyRate}/hr × {projection.hoursPerWeek} hrs/week
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Saved {new Date(projection.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-green-600">
                          ${parseFloat(projection.calculatedMonthlyIncome).toLocaleString()}/month
                        </div>
                        <div className="text-sm text-muted-foreground">
                          ${parseFloat(projection.calculatedAnnualIncome).toLocaleString()}/year
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <CalculatorIcon className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>No saved projections yet</p>
                  <p className="text-sm">Save your first projection to see it here</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
