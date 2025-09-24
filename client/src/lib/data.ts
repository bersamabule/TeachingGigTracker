// Utility functions for data processing and calculations

export interface Company {
  id: string;
  name: string;
  payRangeMin: string;
  payRangeMax: string;
  targetStudents: string[];
  teachingFormat: string;
  requirements?: string;
  applicationUrl?: string;
  commissionRate?: string;
  peakHours?: string;
  pros?: string[];
  cons?: string[];
  priorityScore?: string;
  tier: number;
  createdAt: string;
}

export interface Application {
  id: string;
  userId: string;
  companyId: string;
  status: 'not_started' | 'applied' | 'interview' | 'accepted' | 'rejected';
  applicationDate?: string;
  followUpDate?: string;
  interviewDate?: string;
  decisionDate?: string;
  notes?: string;
  nextAction?: string;
  hourlyRate?: string;
  hoursPerWeek?: number;
  createdAt: string;
  updatedAt: string;
  company?: Company;
}

export interface IncomeProjection {
  id: string;
  userId: string;
  companyId?: string;
  scenarioType: string;
  hourlyRate: string;
  hoursPerWeek: number;
  commissionRate?: string;
  calculatedMonthlyIncome: string;
  calculatedAnnualIncome: string;
  createdAt: string;
}

// Calculate effective hourly rate after commission
export function calculateEffectiveRate(hourlyRate: number, commissionRate: number = 0): number {
  return hourlyRate * (1 - commissionRate / 100);
}

// Calculate monthly income from hourly rate and hours
export function calculateMonthlyIncome(hourlyRate: number, hoursPerWeek: number, commissionRate: number = 0): number {
  const effectiveRate = calculateEffectiveRate(hourlyRate, commissionRate);
  const weeklyIncome = effectiveRate * hoursPerWeek;
  return weeklyIncome * 4.33; // Average weeks per month
}

// Calculate annual income
export function calculateAnnualIncome(monthlyIncome: number): number {
  return monthlyIncome * 12;
}

// Format currency values
export function formatCurrency(amount: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

// Format percentages
export function formatPercentage(value: number, decimals: number = 1): string {
  return `${value.toFixed(decimals)}%`;
}

// Calculate application success rate
export function calculateSuccessRate(accepted: number, total: number): number {
  if (total === 0) return 0;
  return (accepted / total) * 100;
}

// Calculate conversion rate (applications to interviews/offers)
export function calculateConversionRate(converted: number, total: number): number {
  if (total === 0) return 0;
  return (converted / total) * 100;
}

// Get priority score color class
export function getPriorityScoreColor(score: number): string {
  if (score >= 9) return "text-green-600";
  if (score >= 7) return "text-yellow-600";
  return "text-red-600";
}

// Get tier badge color
export function getTierBadgeColor(tier: number): string {
  switch (tier) {
    case 1: return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
    case 2: return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
    case 3: return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
  }
}

// Get status badge color
export function getStatusBadgeColor(status: Application['status']): string {
  switch (status) {
    case 'not_started': return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    case 'applied': return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300";
    case 'interview': return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
    case 'accepted': return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
    case 'rejected': return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
  }
}

// Sort companies by priority score
export function sortCompaniesByPriority(companies: Company[]): Company[] {
  return [...companies].sort((a, b) => {
    const scoreA = parseFloat(a.priorityScore || '0');
    const scoreB = parseFloat(b.priorityScore || '0');
    return scoreB - scoreA;
  });
}

// Filter companies by criteria
export function filterCompanies(
  companies: Company[],
  filters: {
    searchTerm?: string;
    tier?: number;
    minPay?: number;
    maxPay?: number;
    targetStudents?: string[];
  }
): Company[] {
  return companies.filter(company => {
    // Search term filter
    if (filters.searchTerm) {
      const searchLower = filters.searchTerm.toLowerCase();
      const matchesName = company.name.toLowerCase().includes(searchLower);
      const matchesStudents = company.targetStudents?.some(student => 
        student.toLowerCase().includes(searchLower)
      );
      if (!matchesName && !matchesStudents) return false;
    }

    // Tier filter
    if (filters.tier && company.tier !== filters.tier) return false;

    // Pay range filter
    if (filters.minPay) {
      const maxPay = parseFloat(company.payRangeMax);
      if (maxPay < filters.minPay) return false;
    }
    if (filters.maxPay) {
      const minPay = parseFloat(company.payRangeMin);
      if (minPay > filters.maxPay) return false;
    }

    // Target students filter
    if (filters.targetStudents && filters.targetStudents.length > 0) {
      const hasMatchingStudent = filters.targetStudents.some(target =>
        company.targetStudents?.includes(target)
      );
      if (!hasMatchingStudent) return false;
    }

    return true;
  });
}

// Calculate average response time
export function calculateAverageResponseTime(applications: Application[]): number {
  const applicationsWithDates = applications.filter(app => 
    app.applicationDate && (app.interviewDate || app.decisionDate)
  );

  if (applicationsWithDates.length === 0) return 0;

  const totalDays = applicationsWithDates.reduce((sum, app) => {
    const applicationDate = new Date(app.applicationDate!);
    const responseDate = new Date(app.interviewDate || app.decisionDate!);
    const diffDays = Math.ceil((responseDate.getTime() - applicationDate.getTime()) / (1000 * 60 * 60 * 24));
    return sum + diffDays;
  }, 0);

  return Math.round(totalDays / applicationsWithDates.length);
}

// Get upcoming deadlines
export function getUpcomingDeadlines(applications: Application[], days: number = 7): Application[] {
  const now = new Date();
  const futureDate = new Date(now.getTime() + (days * 24 * 60 * 60 * 1000));

  return applications.filter(app => {
    if (app.followUpDate) {
      const followUpDate = new Date(app.followUpDate);
      return followUpDate >= now && followUpDate <= futureDate;
    }
    if (app.interviewDate) {
      const interviewDate = new Date(app.interviewDate);
      return interviewDate >= now && interviewDate <= futureDate;
    }
    return false;
  });
}

// Calculate market performance
export function calculateMarketPerformance(applications: Application[]): { [market: string]: { total: number; success: number; rate: number } } {
  const marketStats: { [market: string]: { total: number; success: number; rate: number } } = {};

  applications.forEach(app => {
    if (app.company?.targetStudents) {
      app.company.targetStudents.forEach(market => {
        if (!marketStats[market]) {
          marketStats[market] = { total: 0, success: 0, rate: 0 };
        }
        marketStats[market].total++;
        if (app.status === 'accepted') {
          marketStats[market].success++;
        }
      });
    }
  });

  // Calculate success rates
  Object.keys(marketStats).forEach(market => {
    marketStats[market].rate = calculateSuccessRate(
      marketStats[market].success,
      marketStats[market].total
    );
  });

  return marketStats;
}

// Generate mock data for charts (used when real data is insufficient)
export function generateMockPerformanceData(months: number = 6) {
  const data = [];
  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - months + 1);

  for (let i = 0; i < months; i++) {
    const month = new Date(startDate);
    month.setMonth(startDate.getMonth() + i);
    
    data.push({
      month: month.toLocaleDateString('en-US', { month: 'short' }),
      applications: Math.floor(Math.random() * 8) + 3,
      interviews: Math.floor(Math.random() * 5) + 1,
      accepted: Math.floor(Math.random() * 3) + 1,
      income: (Math.floor(Math.random() * 2000) + 2000),
    });
  }

  return data;
}

// Validate email format
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Validate URL format
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

// Debounce function for search inputs
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

// Format file size
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Get time zone abbreviation
export function getTimezoneAbbr(): string {
  return Intl.DateTimeFormat('en', { timeZoneName: 'short' })
    .formatToParts(new Date())
    .find(part => part.type === 'timeZoneName')?.value || 'UTC';
}

// Calculate business days between dates
export function calculateBusinessDays(startDate: Date, endDate: Date): number {
  let count = 0;
  const current = new Date(startDate);
  
  while (current <= endDate) {
    const dayOfWeek = current.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) { // Not Sunday (0) or Saturday (6)
      count++;
    }
    current.setDate(current.getDate() + 1);
  }
  
  return count;
}
