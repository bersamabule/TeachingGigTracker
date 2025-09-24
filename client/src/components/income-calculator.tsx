import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Calculator, DollarSign, TrendingUp, Target } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface IncomeCalculatorProps {
  onSave?: (projection: any) => void;
  compact?: boolean;
}

const scenarioMultipliers = {
  conservative: 0.8,
  realistic: 1.0,
  optimistic: 1.3,
};

const monthlyTrendData = [
  { month: "Jan", conservative: 2400, realistic: 3000, optimistic: 3900 },
  { month: "Feb", conservative: 2500, realistic: 3100, optimistic: 4000 },
  { month: "Mar", conservative: 2600, realistic: 3200, optimistic: 4100 },
  { month: "Apr", conservative: 2700, realistic: 3300, optimistic: 4200 },
  { month: "May", conservative: 2800, realistic: 3400, optimistic: 4300 },
  { month: "Jun", conservative: 2900, realistic: 3500, optimistic: 4400 },
];

export default function IncomeCalculator({ onSave, compact = false }: IncomeCalculatorProps) {
  const [hourlyRate, setHourlyRate] = useState(25);
  const [hoursPerWeek, setHoursPerWeek] = useState(20);
  const [commissionRate, setCommissionRate] = useState(15);
  const [scenarioType, setScenarioType] = useState<keyof typeof scenarioMultipliers>("realistic");

  const calculateIncome = () => {
    const weeklyGross = hourlyRate * hoursPerWeek;
    const weeklyNet = weeklyGross * (1 - commissionRate / 100);
    const monthlyNet = weeklyNet * 4.33; // Average weeks per month
    const annualNet = monthlyNet * 12;
    
    const multiplier = scenarioMultipliers[scenarioType];
    
    return {
      weekly: weeklyNet * multiplier,
      monthly: monthlyNet * multiplier,
      annual: annualNet * multiplier,
    };
  };

  const income = calculateIncome();
  const progressToGoal = Math.min((income.monthly / 4000) * 100, 100);

  const handleSave = () => {
    if (onSave) {
      onSave({
        scenarioType,
        hourlyRate: hourlyRate.toString(),
        hoursPerWeek,
        commissionRate: commissionRate.toString(),
        calculatedMonthlyIncome: income.monthly.toString(),
        calculatedAnnualIncome: income.annual.toString(),
      });
    }
  };

  if (compact) {
    return (
      <Card data-testid="income-calculator-compact">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center">
            <Calculator className="w-5 h-5 mr-2" />
            Quick Calculator
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Scenario Buttons */}
          <div className="flex space-x-2">
            {(Object.keys(scenarioMultipliers) as Array<keyof typeof scenarioMultipliers>).map((scenario) => (
              <Button
                key={scenario}
                variant={scenarioType === scenario ? "default" : "outline"}
                size="sm"
                onClick={() => setScenarioType(scenario)}
                data-testid={`button-scenario-${scenario}`}
              >
                {scenario.charAt(0).toUpperCase() + scenario.slice(1)}
              </Button>
            ))}
          </div>

          {/* Quick Sliders */}
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium block mb-1">
                Rate: ${hourlyRate}/hr
              </label>
              <Slider
                value={[hourlyRate]}
                onValueChange={(value) => setHourlyRate(value[0])}
                max={50}
                min={10}
                step={1}
                data-testid="slider-hourly-rate-compact"
              />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">
                Hours: {hoursPerWeek}/week
              </label>
              <Slider
                value={[hoursPerWeek]}
                onValueChange={(value) => setHoursPerWeek(value[0])}
                max={40}
                min={5}
                step={1}
                data-testid="slider-hours-compact"
              />
            </div>
          </div>

          {/* Results */}
          <div className="text-center pt-2">
            <div className="text-2xl font-bold text-green-600" data-testid="monthly-income-compact">
              ${income.monthly.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <div className="text-sm text-muted-foreground">Monthly Income</div>
          </div>

          {/* Progress to Goal */}
          <div>
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>Goal Progress</span>
              <span>{progressToGoal.toFixed(1)}%</span>
            </div>
            <Progress value={progressToGoal} />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6" data-testid="income-calculator-full">
      {/* Calculator Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calculator className="w-5 h-5 mr-2" />
            Income Calculator
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Scenario Selection */}
          <div>
            <label className="text-sm font-medium block mb-2">Scenario Type</label>
            <div className="flex space-x-2">
              {(Object.keys(scenarioMultipliers) as Array<keyof typeof scenarioMultipliers>).map((scenario) => (
                <Button
                  key={scenario}
                  variant={scenarioType === scenario ? "default" : "outline"}
                  size="sm"
                  onClick={() => setScenarioType(scenario)}
                  data-testid={`button-scenario-${scenario}`}
                >
                  {scenario.charAt(0).toUpperCase() + scenario.slice(1)}
                </Button>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="text-sm font-medium block mb-2">
                Hourly Rate: ${hourlyRate}
              </label>
              <Slider
                value={[hourlyRate]}
                onValueChange={(value) => setHourlyRate(value[0])}
                max={50}
                min={10}
                step={1}
                data-testid="slider-hourly-rate"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>$10</span>
                <span>$50</span>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium block mb-2">
                Hours Per Week: {hoursPerWeek}
              </label>
              <Slider
                value={[hoursPerWeek]}
                onValueChange={(value) => setHoursPerWeek(value[0])}
                max={40}
                min={5}
                step={1}
                data-testid="slider-hours-per-week"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>5 hrs</span>
                <span>40 hrs</span>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium block mb-2">
                Commission: {commissionRate}%
              </label>
              <Slider
                value={[commissionRate]}
                onValueChange={(value) => setCommissionRate(value[0])}
                max={50}
                min={0}
                step={1}
                data-testid="slider-commission-rate"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>0%</span>
                <span>50%</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="pt-6 text-center">
            <div className="text-2xl font-bold text-foreground" data-testid="weekly-income">
              ${income.weekly.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <div className="text-sm text-muted-foreground">Weekly</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 text-center">
            <div className="text-3xl font-bold text-green-600" data-testid="monthly-income">
              ${income.monthly.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <div className="text-sm text-muted-foreground">Monthly</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 text-center">
            <div className="text-2xl font-bold text-foreground" data-testid="annual-income">
              ${income.annual.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <div className="text-sm text-muted-foreground">Annual</div>
          </CardContent>
        </Card>
      </div>

      {/* Progress and Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Target className="w-5 h-5 mr-2" />
              Goal Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm font-medium mb-2">
                <span>Monthly Income Goal</span>
                <span>${income.monthly.toLocaleString()} / $4,000</span>
              </div>
              <Progress value={progressToGoal} />
              <div className="text-xs text-muted-foreground mt-1">
                {progressToGoal.toFixed(1)}% of target achieved
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="text-center p-3 bg-muted rounded-lg">
                <div className="font-semibold">
                  ${(income.monthly / hoursPerWeek / 4.33).toFixed(2)}
                </div>
                <div className="text-muted-foreground">Effective Rate</div>
              </div>
              <div className="text-center p-3 bg-muted rounded-lg">
                <div className="font-semibold">
                  {(hoursPerWeek * 4.33).toFixed(0)} hrs
                </div>
                <div className="text-muted-foreground">Monthly Hours</div>
              </div>
            </div>

            {onSave && (
              <Button onClick={handleSave} className="w-full" data-testid="button-save-projection">
                Save Projection
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="w-5 h-5 mr-2" />
              Projected Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={monthlyTrendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value) => [`$${value}`, '']} />
                <Line 
                  type="monotone" 
                  dataKey={scenarioType} 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
