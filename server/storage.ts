import { 
  users, companies, applications, incomeProjections, documents, goals, goalProgress, achievements,
  type User, type InsertUser, type UpsertUser, type Company, type InsertCompany, 
  type Application, type InsertApplication, type ApplicationWithCompany,
  type IncomeProjection, type InsertIncomeProjection, type Document, type InsertDocument,
  type Goal, type InsertGoal, type GoalWithProgress,
  type GoalProgress, type InsertGoalProgress,
  type Achievement, type InsertAchievement,
  type ApplicationStatus
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql, lte, gte, or, ilike } from "drizzle-orm";
import { cacheService } from "./cache";

// Global broadcast function for real-time updates
declare global {
  var broadcastToUser: (userId: string, data: any) => void;
}

export interface IStorage {
  // User methods (for Replit Auth compatibility)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Company methods - now user-scoped for multi-user performance with pagination and filtering
  getUserCompanies(userId: string, limit?: number, offset?: number, search?: string, tier?: string): Promise<Company[]>;
  getCompany(id: string, userId: string): Promise<Company | undefined>;
  createCompany(company: InsertCompany): Promise<Company>;
  updateCompany(id: string, userId: string, updates: Partial<InsertCompany>): Promise<Company | undefined>;
  deleteCompany(id: string, userId: string): Promise<boolean>;
  
  // Application methods with pagination
  getUserApplications(userId: string, limit?: number, offset?: number): Promise<ApplicationWithCompany[]>;
  getApplication(id: string): Promise<Application | undefined>;
  createApplication(application: InsertApplication): Promise<Application>;
  updateApplication(id: string, updates: Partial<InsertApplication>): Promise<Application | undefined>;
  deleteApplication(id: string): Promise<boolean>;
  getApplicationsByStatus(userId: string, status: ApplicationStatus, limit?: number, offset?: number): Promise<ApplicationWithCompany[]>;
  
  // Income projection methods
  getUserIncomeProjections(userId: string): Promise<IncomeProjection[]>;
  createIncomeProjection(projection: InsertIncomeProjection): Promise<IncomeProjection>;
  updateIncomeProjection(id: string, updates: Partial<InsertIncomeProjection>): Promise<IncomeProjection | undefined>;
  deleteIncomeProjection(id: string): Promise<boolean>;
  
  // Document methods
  getUserDocuments(userId: string): Promise<Document[]>;
  createDocument(document: InsertDocument): Promise<Document>;
  deleteDocument(id: string): Promise<boolean>;
  
  // Goals methods
  getUserGoals(userId: string): Promise<Goal[]>;
  getUserGoalsWithProgress(userId: string): Promise<GoalWithProgress[]>;
  getGoal(id: string): Promise<Goal | undefined>;
  createGoal(goal: InsertGoal): Promise<Goal>;
  updateGoal(id: string, updates: Partial<InsertGoal>): Promise<Goal | undefined>;
  deleteGoal(id: string): Promise<boolean>;
  updateGoalProgress(goalId: string, incrementBy: number, triggerEvent?: string, eventId?: string): Promise<void>;
  
  // Achievement methods
  getUserAchievements(userId: string): Promise<Achievement[]>;
  createAchievement(achievement: InsertAchievement): Promise<Achievement>;
  
  // Analytics methods
  getDashboardStats(userId: string): Promise<{
    totalApplications: number;
    responseRate: number;
    activeInterviews: number;
    projectedIncome: number;
    pipelineStats: Record<ApplicationStatus, number>;
  }>;
  getAnalyticsData(userId: string, timeRange: string): Promise<{
    performanceData: any[];
    tierAnalysis: any[];
    marketAnalysis: any[];
    monthlyTrends: any[];
  }>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  // Replit Auth required method: upsert user for OAuth login
  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    // Legacy method - username column removed for auth migration
    return undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async getUserCompanies(userId: string, limit: number = 50, offset: number = 0, search: string = "", tier: string = "all"): Promise<Company[]> {
    // Build all conditions in a single where clause to preserve user isolation
    const conditions = [eq(companies.userId, userId)];

    // Add search filter
    if (search.trim()) {
      conditions.push(
        or(
          ilike(companies.name, `%${search}%`),
          sql`array_to_string(${companies.targetStudents}, ',') ILIKE ${`%${search}%`}`
        )
      );
    }

    // Add tier filter (only for valid numeric tiers, not "all")
    if (tier !== "all" && !isNaN(parseInt(tier))) {
      conditions.push(eq(companies.tier, parseInt(tier)));
    }

    return await db
      .select()
      .from(companies)
      .where(and(...conditions))
      .orderBy(desc(companies.priorityScore))
      .limit(limit)
      .offset(offset);
  }

  async getCompany(id: string, userId: string): Promise<Company | undefined> {
    const [company] = await db
      .select()
      .from(companies)
      .where(and(eq(companies.id, id), eq(companies.userId, userId)));
    return company || undefined;
  }

  async createCompany(insertCompany: InsertCompany): Promise<Company> {
    const [company] = await db
      .insert(companies)
      .values([insertCompany])
      .returning();
    
    // Invalidate analytics and dashboard cache for user (companies affect both)
    cacheService.invalidateAnalyticsData(insertCompany.userId);
    cacheService.invalidateDashboardStats(insertCompany.userId);
    
    // Broadcast real-time update
    if (global.broadcastToUser) {
      global.broadcastToUser(insertCompany.userId, {
        type: 'company_created',
        data: company
      });
    }
    
    return company;
  }

  async updateCompany(id: string, userId: string, updates: Partial<InsertCompany>): Promise<Company | undefined> {
    const [company] = await db
      .update(companies)
      .set(updates)
      .where(and(eq(companies.id, id), eq(companies.userId, userId)))
      .returning();
    
    // Invalidate analytics and dashboard cache for user (company changes affect both)
    if (company) {
      cacheService.invalidateAnalyticsData(userId);
      cacheService.invalidateDashboardStats(userId);
      
      // Broadcast real-time update
      if (global.broadcastToUser) {
        global.broadcastToUser(userId, {
          type: 'company_updated',
          data: company
        });
      }
    }
    
    return company || undefined;
  }

  async deleteCompany(id: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(companies)
      .where(and(eq(companies.id, id), eq(companies.userId, userId)));
    
    if ((result.rowCount ?? 0) > 0) {
      // Invalidate analytics and dashboard cache for user (company deletion affects both)
      cacheService.invalidateAnalyticsData(userId);
      cacheService.invalidateDashboardStats(userId);
      
      // Broadcast real-time update
      if (global.broadcastToUser) {
        global.broadcastToUser(userId, {
          type: 'company_deleted',
          data: { id }
        });
      }
    }
    
    return (result.rowCount ?? 0) > 0;
  }

  async getUserApplications(userId: string, limit: number = 50, offset: number = 0): Promise<ApplicationWithCompany[]> {
    return await db
      .select({
        id: applications.id,
        userId: applications.userId,
        companyId: applications.companyId,
        status: applications.status,
        applicationDate: applications.applicationDate,
        followUpDate: applications.followUpDate,
        interviewDate: applications.interviewDate,
        decisionDate: applications.decisionDate,
        notes: applications.notes,
        nextAction: applications.nextAction,
        hourlyRate: applications.hourlyRate,
        hoursPerWeek: applications.hoursPerWeek,
        leadScore: applications.leadScore,
        source: applications.source,
        priority: applications.priority,
        createdAt: applications.createdAt,
        updatedAt: applications.updatedAt,
        company: companies,
      })
      .from(applications)
      .leftJoin(companies, eq(applications.companyId, companies.id))
      .where(eq(applications.userId, userId))
      .orderBy(desc(applications.updatedAt))
      .limit(limit)
      .offset(offset);
  }

  async getApplication(id: string): Promise<Application | undefined> {
    const [application] = await db.select().from(applications).where(eq(applications.id, id));
    return application || undefined;
  }

  async createApplication(insertApplication: InsertApplication): Promise<Application> {
    const [application] = await db
      .insert(applications)
      .values({
        ...insertApplication,
        updatedAt: new Date(),
      })
      .returning();
    
    // Automatically update goal progress for application creation
    try {
      await this.updateGoalsForEvent(
        insertApplication.userId, 
        'application_created', 
        application.id, 
        insertApplication.applicationDate || new Date()
      );
    } catch (error) {
      console.error("Error updating goals for application creation:", error);
      // Don't fail the application creation if goal update fails
    }
    
    // Invalidate cache for user
    cacheService.invalidateDashboardStats(insertApplication.userId);
    cacheService.invalidateAnalyticsData(insertApplication.userId);
    
    // Broadcast real-time update
    if (global.broadcastToUser) {
      global.broadcastToUser(insertApplication.userId, {
        type: 'application_created',
        data: application
      });
    }
    
    return application;
  }

  async updateApplication(id: string, updates: Partial<InsertApplication>): Promise<Application | undefined> {
    // Get the original application to compare changes
    const originalApplication = await this.getApplication(id);
    
    const [application] = await db
      .update(applications)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(applications.id, id))
      .returning();
    
    // Check if interview was scheduled (new interview date added)
    if (application && originalApplication && updates.interviewDate && !originalApplication.interviewDate) {
      try {
        await this.updateGoalsForEvent(
          application.userId,
          'interview_scheduled',
          application.id,
          new Date(updates.interviewDate)
        );
      } catch (error) {
        console.error("Error updating goals for interview scheduling:", error);
        // Don't fail the update if goal update fails
      }
    }
    
    // Invalidate cache for user if application was updated
    if (application) {
      cacheService.invalidateDashboardStats(application.userId);
      cacheService.invalidateAnalyticsData(application.userId);
      
      // Broadcast real-time update
      if (global.broadcastToUser) {
        global.broadcastToUser(application.userId, {
          type: 'application_updated',
          data: application
        });
      }
    }
    
    return application || undefined;
  }

  async deleteApplication(id: string): Promise<boolean> {
    // Get the current application to find userId for cache invalidation
    const [current] = await db.select().from(applications).where(eq(applications.id, id));
    const result = await db.delete(applications).where(eq(applications.id, id));
    
    if ((result.rowCount ?? 0) > 0 && current) {
      // Invalidate cache for user
      cacheService.invalidateDashboardStats(current.userId);
      cacheService.invalidateAnalyticsData(current.userId);
      
      // Broadcast real-time update
      if (global.broadcastToUser) {
        global.broadcastToUser(current.userId, {
          type: 'application_deleted',
          data: { id: current.id }
        });
      }
    }
    
    return (result.rowCount ?? 0) > 0;
  }

  async getApplicationsByStatus(userId: string, status: ApplicationStatus, limit: number = 50, offset: number = 0): Promise<ApplicationWithCompany[]> {
    return await db
      .select({
        id: applications.id,
        userId: applications.userId,
        companyId: applications.companyId,
        status: applications.status,
        applicationDate: applications.applicationDate,
        followUpDate: applications.followUpDate,
        interviewDate: applications.interviewDate,
        decisionDate: applications.decisionDate,
        notes: applications.notes,
        nextAction: applications.nextAction,
        hourlyRate: applications.hourlyRate,
        hoursPerWeek: applications.hoursPerWeek,
        leadScore: applications.leadScore,
        source: applications.source,
        priority: applications.priority,
        createdAt: applications.createdAt,
        updatedAt: applications.updatedAt,
        company: companies,
      })
      .from(applications)
      .leftJoin(companies, eq(applications.companyId, companies.id))
      .where(and(eq(applications.userId, userId), eq(applications.status, status)))
      .orderBy(desc(applications.updatedAt))
      .limit(limit)
      .offset(offset);
  }

  async getUserIncomeProjections(userId: string): Promise<IncomeProjection[]> {
    return await db
      .select()
      .from(incomeProjections)
      .where(eq(incomeProjections.userId, userId))
      .orderBy(desc(incomeProjections.createdAt));
  }

  async createIncomeProjection(insertProjection: InsertIncomeProjection): Promise<IncomeProjection> {
    const [projection] = await db
      .insert(incomeProjections)
      .values(insertProjection)
      .returning();
    
    // Invalidate dashboard stats cache (projected income affects dashboard)
    cacheService.invalidateDashboardStats(insertProjection.userId);
    cacheService.invalidateAnalyticsData(insertProjection.userId);
    
    return projection;
  }

  async updateIncomeProjection(id: string, updates: Partial<InsertIncomeProjection>): Promise<IncomeProjection | undefined> {
    const [projection] = await db
      .update(incomeProjections)
      .set(updates)
      .where(eq(incomeProjections.id, id))
      .returning();
    
    // Invalidate dashboard stats cache if projection was updated
    if (projection) {
      cacheService.invalidateDashboardStats(projection.userId);
      cacheService.invalidateAnalyticsData(projection.userId);
    }
    
    return projection || undefined;
  }

  async deleteIncomeProjection(id: string): Promise<boolean> {
    const result = await db.delete(incomeProjections).where(eq(incomeProjections.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getUserDocuments(userId: string): Promise<Document[]> {
    return await db
      .select()
      .from(documents)
      .where(eq(documents.userId, userId))
      .orderBy(desc(documents.createdAt));
  }

  async createDocument(insertDocument: InsertDocument): Promise<Document> {
    const [document] = await db
      .insert(documents)
      .values(insertDocument)
      .returning();
    return document;
  }

  async deleteDocument(id: string): Promise<boolean> {
    const result = await db.delete(documents).where(eq(documents.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getDashboardStats(userId: string): Promise<{
    totalApplications: number;
    responseRate: number;
    activeInterviews: number;
    projectedIncome: number;
    pipelineStats: Record<ApplicationStatus, number>;
  }> {
    // Check cache first
    const cachedStats = cacheService.getDashboardStats(userId);
    if (cachedStats) {
      return cachedStats as any;
    }

    console.log(`[ANALYTICS] Computing dashboard stats for user ${userId}`);

    // Get total applications
    const totalAppsResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(applications)
      .where(eq(applications.userId, userId));
    
    const totalApplications = totalAppsResult[0]?.count || 0;

    // Get pipeline stats
    const pipelineResult = await db
      .select({
        status: applications.status,
        count: sql<number>`count(*)`
      })
      .from(applications)
      .where(eq(applications.userId, userId))
      .groupBy(applications.status);

    const pipelineStats = pipelineResult.reduce((acc, row) => {
      acc[row.status] = row.count;
      return acc;
    }, {} as Record<ApplicationStatus, number>);

    // Ensure all statuses are represented
    const allStatuses: ApplicationStatus[] = ['not_started', 'applied', 'interview', 'accepted', 'rejected'];
    allStatuses.forEach(status => {
      if (!(status in pipelineStats)) {
        pipelineStats[status] = 0;
      }
    });

    // Calculate response rate
    const responded = (pipelineStats.interview || 0) + (pipelineStats.accepted || 0) + (pipelineStats.rejected || 0);
    const applied = (pipelineStats.applied || 0) + responded;
    const responseRate = applied > 0 ? Math.round((responded / applied) * 100) : 0;

    // Active interviews
    const activeInterviews = pipelineStats.interview || 0;

    // Get projected income from latest projections
    const latestProjection = await db
      .select()
      .from(incomeProjections)
      .where(eq(incomeProjections.userId, userId))
      .orderBy(desc(incomeProjections.createdAt))
      .limit(1);

    const projectedIncome = latestProjection[0]?.calculatedMonthlyIncome 
      ? parseFloat(latestProjection[0].calculatedMonthlyIncome) 
      : 0;

    const stats = {
      totalApplications,
      responseRate,
      activeInterviews,
      projectedIncome,
      pipelineStats,
    };

    // Cache the computed stats
    cacheService.setDashboardStats(userId, stats);

    return stats;
  }

  async getAnalyticsData(userId: string, timeRange: string): Promise<{
    performanceData: any[];
    tierAnalysis: any[];
    marketAnalysis: any[];
    monthlyTrends: any[];
  }> {
    // Check cache first
    const cachedData = cacheService.getAnalyticsData(userId, timeRange);
    if (cachedData) {
      return cachedData as any;
    }

    console.log(`[ANALYTICS] Computing analytics data for user ${userId}, timeRange: ${timeRange}`);

    // Calculate time bounds based on timeRange
    const now = new Date();
    let startDate: Date;
    
    switch (timeRange) {
      case '3months':
        startDate = new Date(now.getTime() - 3 * 30 * 24 * 60 * 60 * 1000);
        break;
      case '6months':
        startDate = new Date(now.getTime() - 6 * 30 * 24 * 60 * 60 * 1000);
        break;
      case '1year':
        startDate = new Date(now.getTime() - 12 * 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 6 * 30 * 24 * 60 * 60 * 1000); // Default 6 months
    }

    // Get applications within time range
    const applicationsData = await db
      .select({
        id: applications.id,
        status: applications.status,
        applicationDate: applications.applicationDate,
        interviewDate: applications.interviewDate,
        hourlyRate: applications.hourlyRate,
        company: companies,
      })
      .from(applications)
      .leftJoin(companies, eq(applications.companyId, companies.id))
      .where(
        and(
          eq(applications.userId, userId),
          gte(applications.applicationDate, startDate)
        )
      )
      .orderBy(applications.applicationDate);

    // Calculate performance data (monthly aggregation)
    const performanceData = this.calculateMonthlyPerformance(applicationsData);

    // Calculate tier analysis
    const tierAnalysis = this.calculateTierAnalysis(applicationsData);

    // Calculate market analysis 
    const marketAnalysis = this.calculateMarketAnalysis(applicationsData);

    // Calculate monthly trends
    const monthlyTrends = this.calculateMonthlyTrends(applicationsData);

    const analyticsData = {
      performanceData,
      tierAnalysis,
      marketAnalysis,
      monthlyTrends,
    };

    // Cache the computed analytics
    cacheService.setAnalyticsData(userId, timeRange, analyticsData);

    return analyticsData;
  }

  private calculateMonthlyPerformance(applicationsData: any[]): any[] {
    const monthlyData: { [key: string]: any } = {};

    applicationsData.forEach(app => {
      if (!app.applicationDate) return;
      
      const month = new Date(app.applicationDate).toLocaleDateString('en-US', { 
        month: 'short', 
        year: 'numeric' 
      });
      
      if (!monthlyData[month]) {
        monthlyData[month] = {
          month,
          applications: 0,
          interviews: 0,
          accepted: 0,
          income: 0,
        };
      }
      
      monthlyData[month].applications++;
      
      if (app.status === 'interview' || app.status === 'accepted') {
        monthlyData[month].interviews++;
      }
      
      if (app.status === 'accepted') {
        monthlyData[month].accepted++;
        if (app.hourlyRate) {
          monthlyData[month].income += parseFloat(app.hourlyRate) * 160; // Assume 160 hours/month
        }
      }
    });

    return Object.values(monthlyData).slice(-6); // Last 6 months
  }

  private calculateTierAnalysis(applicationsData: any[]): any[] {
    const tierData: { [key: number]: any } = {};

    applicationsData.forEach(app => {
      if (!app.company?.tier) return;
      
      const tier = app.company.tier;
      if (!tierData[tier]) {
        tierData[tier] = {
          tier: `Tier ${tier} ${tier === 1 ? '(Premium)' : tier === 2 ? '(Excellent)' : '(Solid)'}`,
          applications: 0,
          success: 0,
          rate: 0,
        };
      }
      
      tierData[tier].applications++;
      if (app.status === 'accepted') {
        tierData[tier].success++;
      }
    });

    // Calculate success rates
    Object.values(tierData).forEach((tier: any) => {
      tier.rate = tier.applications > 0 ? Math.round((tier.success / tier.applications) * 100) : 0;
    });

    return Object.values(tierData);
  }

  private calculateMarketAnalysis(applicationsData: any[]): any[] {
    const marketData: { [key: string]: any } = {};

    applicationsData.forEach(app => {
      if (!app.company?.targetStudents) return;
      
      // Use first target student as primary market
      const market = Array.isArray(app.company.targetStudents) 
        ? app.company.targetStudents[0] 
        : app.company.targetStudents;
      
      if (!marketData[market]) {
        marketData[market] = {
          market,
          applications: 0,
          success: 0,
          totalPay: 0,
          avgPay: 0,
        };
      }
      
      marketData[market].applications++;
      if (app.status === 'accepted') {
        marketData[market].success++;
        if (app.hourlyRate) {
          marketData[market].totalPay += parseFloat(app.hourlyRate);
        }
      }
    });

    // Calculate average pay
    Object.values(marketData).forEach((market: any) => {
      if (market.success > 0) {
        market.avgPay = Math.round(market.totalPay / market.success);
      }
    });

    return Object.values(marketData);
  }

  private calculateMonthlyTrends(applicationsData: any[]): any[] {
    // Similar to performance data but with different aggregation
    return this.calculateMonthlyPerformance(applicationsData);
  }

  // Goals methods implementation
  async getUserGoals(userId: string): Promise<Goal[]> {
    return await db
      .select()
      .from(goals)
      .where(eq(goals.userId, userId))
      .orderBy(desc(goals.createdAt));
  }

  async getUserGoalsWithProgress(userId: string): Promise<GoalWithProgress[]> {
    const userGoals = await this.getUserGoals(userId);
    const goalsWithProgress: GoalWithProgress[] = [];
    
    for (const goal of userGoals) {
      const progress = await db
        .select()
        .from(goalProgress)
        .where(eq(goalProgress.goalId, goal.id))
        .orderBy(desc(goalProgress.createdAt));
      
      goalsWithProgress.push({
        ...goal,
        progress
      });
    }
    
    return goalsWithProgress;
  }

  async getGoal(id: string): Promise<Goal | undefined> {
    const [goal] = await db.select().from(goals).where(eq(goals.id, id));
    return goal || undefined;
  }

  async createGoal(insertGoal: InsertGoal): Promise<Goal> {
    const [goal] = await db
      .insert(goals)
      .values({
        ...insertGoal,
        updatedAt: new Date(),
      })
      .returning();
    return goal;
  }

  async updateGoal(id: string, updates: Partial<InsertGoal>): Promise<Goal | undefined> {
    const [goal] = await db
      .update(goals)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(goals.id, id))
      .returning();
    return goal || undefined;
  }

  async deleteGoal(id: string): Promise<boolean> {
    // First delete related progress records
    await db.delete(goalProgress).where(eq(goalProgress.goalId, id));
    
    // Then delete the goal
    const result = await db.delete(goals).where(eq(goals.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async updateGoalProgress(goalId: string, incrementBy: number, triggerEvent?: string, eventId?: string): Promise<void> {
    // Get current goal
    const goal = await this.getGoal(goalId);
    if (!goal) return;

    const previousValue = parseFloat(goal.currentValue || '0');
    const newValue = previousValue + incrementBy;

    // Update goal's current value
    await db
      .update(goals)
      .set({
        currentValue: newValue.toString(),
        isCompleted: newValue >= parseFloat(goal.targetValue),
        updatedAt: new Date(),
      })
      .where(eq(goals.id, goalId));

    // Record progress entry
    await db
      .insert(goalProgress)
      .values({
        goalId,
        previousValue: previousValue.toString(),
        newValue: newValue.toString(),
        incrementBy: incrementBy.toString(),
        triggerEvent,
        eventId,
      });
  }

  async findRelevantGoals(userId: string, goalType: string, eventDate: Date = new Date()): Promise<Goal[]> {
    // Find active goals of the specified type that should be updated
    const relevantGoals = await db
      .select()
      .from(goals)
      .where(
        and(
          eq(goals.userId, userId),
          eq(goals.type, goalType),
          eq(goals.isCompleted, false),
          lte(goals.startDate, eventDate),
          gte(goals.endDate, eventDate)
        )
      );
    
    return relevantGoals;
  }

  async updateGoalsForEvent(userId: string, eventType: string, eventId: string, eventDate: Date = new Date()): Promise<void> {
    // Map event types to goal types
    const goalTypeMap: Record<string, string> = {
      'application_created': 'applications',
      'interview_scheduled': 'interviews',
      'offer_received': 'offers'
    };

    const goalType = goalTypeMap[eventType];
    if (!goalType) return;

    // Find relevant goals to update
    const relevantGoals = await this.findRelevantGoals(userId, goalType, eventDate);

    // Update each relevant goal
    for (const goal of relevantGoals) {
      await this.updateGoalProgress(goal.id, 1, eventType, eventId);
    }
  }

  // Achievement methods implementation
  async getUserAchievements(userId: string): Promise<Achievement[]> {
    return await db
      .select()
      .from(achievements)
      .where(eq(achievements.userId, userId))
      .orderBy(desc(achievements.unlockedAt));
  }

  async createAchievement(insertAchievement: InsertAchievement): Promise<Achievement> {
    const [achievement] = await db
      .insert(achievements)
      .values(insertAchievement)
      .returning();
    return achievement;
  }
}

export const storage = new DatabaseStorage();
