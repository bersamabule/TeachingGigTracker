import { Achievement, Application, Goal } from "@shared/schema";
import { badgeConfig } from "@/components/achievements-system";
import { apiRequest } from "@/lib/queryClient";

// Achievement Trigger System - Auto-unlock achievements based on user actions
export class AchievementTrigger {
  private static instance: AchievementTrigger;
  private unlockedAchievements: Set<string> = new Set();

  static getInstance(): AchievementTrigger {
    if (!AchievementTrigger.instance) {
      AchievementTrigger.instance = new AchievementTrigger();
    }
    return AchievementTrigger.instance;
  }

  // Initialize with existing achievements to avoid duplicates
  async initialize(existingAchievements: Achievement[]) {
    this.unlockedAchievements = new Set(existingAchievements.map(a => a.badgeType));
  }

  // Main trigger function - call this after user actions
  async checkAndUnlockAchievements(context: AchievementContext): Promise<Achievement[]> {
    const newAchievements: Achievement[] = [];

    // Check all achievement types
    const achievementChecks = [
      this.checkApplicationMilestones,
      this.checkInterviewMilestones,
      this.checkPerformanceAchievements,
      this.checkConsistencyAchievements,
      this.checkGoalAchievements,
      this.checkQualityAchievements,
      this.checkSpecialAchievements,
    ];

    for (const checkFunction of achievementChecks) {
      const achievements = await checkFunction.call(this, context);
      newAchievements.push(...achievements);
    }

    return newAchievements;
  }

  // Application Milestone Achievements
  private async checkApplicationMilestones(context: AchievementContext): Promise<Achievement[]> {
    const achievements: Achievement[] = [];
    const { applications } = context;

    // First Application
    if (applications.length === 1 && !this.unlockedAchievements.has('first_application')) {
      const achievement = await this.unlockAchievement({
        badgeType: 'first_application',
        title: badgeConfig.first_application.title,
        description: badgeConfig.first_application.description,
      });
      if (achievement) achievements.push(achievement);
    }

    // 10 Applications
    if (applications.length === 10 && !this.unlockedAchievements.has('applications_10')) {
      const achievement = await this.unlockAchievement({
        badgeType: 'applications_10',
        title: badgeConfig.applications_10.title,
        description: badgeConfig.applications_10.description,
      });
      if (achievement) achievements.push(achievement);
    }

    // 25 Applications
    if (applications.length === 25 && !this.unlockedAchievements.has('applications_25')) {
      const achievement = await this.unlockAchievement({
        badgeType: 'applications_25',
        title: badgeConfig.applications_25.title,
        description: badgeConfig.applications_25.description,
      });
      if (achievement) achievements.push(achievement);
    }

    // 50 Applications
    if (applications.length === 50 && !this.unlockedAchievements.has('applications_50')) {
      const achievement = await this.unlockAchievement({
        badgeType: 'applications_50',
        title: badgeConfig.applications_50.title,
        description: badgeConfig.applications_50.description,
      });
      if (achievement) achievements.push(achievement);
    }

    return achievements;
  }

  // Interview Milestone Achievements
  private async checkInterviewMilestones(context: AchievementContext): Promise<Achievement[]> {
    const achievements: Achievement[] = [];
    const { applications } = context;

    const interviews = applications.filter(app => 
      app.status === 'interview' || app.status === 'accepted'
    );

    // First Interview
    if (interviews.length === 1 && !this.unlockedAchievements.has('first_interview')) {
      const achievement = await this.unlockAchievement({
        badgeType: 'first_interview',
        title: badgeConfig.first_interview.title,
        description: badgeConfig.first_interview.description,
      });
      if (achievement) achievements.push(achievement);
    }

    // 5 Interviews
    if (interviews.length === 5 && !this.unlockedAchievements.has('interviews_5')) {
      const achievement = await this.unlockAchievement({
        badgeType: 'interviews_5',
        title: badgeConfig.interviews_5.title,
        description: badgeConfig.interviews_5.description,
      });
      if (achievement) achievements.push(achievement);
    }

    return achievements;
  }

  // Performance-based Achievements
  private async checkPerformanceAchievements(context: AchievementContext): Promise<Achievement[]> {
    const achievements: Achievement[] = [];
    const { applications, stats } = context;

    // High Conversion Rate (30%+)
    if (stats?.conversionRate && stats.conversionRate >= 30 && 
        !this.unlockedAchievements.has('high_conversion')) {
      const achievement = await this.unlockAchievement({
        badgeType: 'high_conversion',
        title: badgeConfig.high_conversion.title,
        description: badgeConfig.high_conversion.description,
      });
      if (achievement) achievements.push(achievement);
    }

    // Speed Demon - 5 applications in one day
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayApps = applications.filter(app => {
      const appDate = new Date(app.applicationDate || app.createdAt || '');
      appDate.setHours(0, 0, 0, 0);
      return appDate.getTime() === today.getTime();
    });

    if (todayApps.length >= 5 && !this.unlockedAchievements.has('speed_demon')) {
      const achievement = await this.unlockAchievement({
        badgeType: 'speed_demon',
        title: badgeConfig.speed_demon.title,
        description: badgeConfig.speed_demon.description,
      });
      if (achievement) achievements.push(achievement);
    }

    return achievements;
  }

  // Consistency Achievements
  private async checkConsistencyAchievements(context: AchievementContext): Promise<Achievement[]> {
    const achievements: Achievement[] = [];
    const { applications } = context;

    // Weekly Warrior - applications for 7 consecutive days
    if (this.hasWeeklyConsistency(applications) && 
        !this.unlockedAchievements.has('weekly_warrior')) {
      const achievement = await this.unlockAchievement({
        badgeType: 'weekly_warrior',
        title: badgeConfig.weekly_warrior.title,
        description: badgeConfig.weekly_warrior.description,
      });
      if (achievement) achievements.push(achievement);
    }

    // Streak Master - 10 day streak
    const streakDays = this.calculateApplicationStreak(applications);
    if (streakDays >= 10 && !this.unlockedAchievements.has('streak_master')) {
      const achievement = await this.unlockAchievement({
        badgeType: 'streak_master',
        title: badgeConfig.streak_master.title,
        description: badgeConfig.streak_master.description,
      });
      if (achievement) achievements.push(achievement);
    }

    return achievements;
  }

  // Goal-based Achievements
  private async checkGoalAchievements(context: AchievementContext): Promise<Achievement[]> {
    const achievements: Achievement[] = [];
    const { goals } = context;

    if (!goals) return achievements;

    const completedGoals = goals.filter(goal => goal.isCompleted);

    // First Goal Completed
    if (completedGoals.length === 1 && !this.unlockedAchievements.has('goal_crusher')) {
      const achievement = await this.unlockAchievement({
        badgeType: 'goal_crusher',
        title: badgeConfig.goal_crusher.title,
        description: badgeConfig.goal_crusher.description,
      });
      if (achievement) achievements.push(achievement);
    }

    // 5 Goals Completed
    if (completedGoals.length === 5 && !this.unlockedAchievements.has('target_hitter')) {
      const achievement = await this.unlockAchievement({
        badgeType: 'target_hitter',
        title: badgeConfig.target_hitter.title,
        description: badgeConfig.target_hitter.description,
      });
      if (achievement) achievements.push(achievement);
    }

    return achievements;
  }

  // Quality-based Achievements
  private async checkQualityAchievements(context: AchievementContext): Promise<Achievement[]> {
    const achievements: Achievement[] = [];
    const { applications } = context;

    // Quality Seeker - 70+ average lead score
    const appsWithScores = applications.filter(app => app.leadScore && app.leadScore > 0);
    if (appsWithScores.length >= 5) {
      const avgLeadScore = appsWithScores.reduce((sum, app) => sum + (app.leadScore || 0), 0) / appsWithScores.length;
      
      if (avgLeadScore >= 70 && !this.unlockedAchievements.has('quality_seeker')) {
        const achievement = await this.unlockAchievement({
          badgeType: 'quality_seeker',
          title: badgeConfig.quality_seeker.title,
          description: badgeConfig.quality_seeker.description,
        });
        if (achievement) achievements.push(achievement);
      }
    }

    return achievements;
  }

  // Special Achievements
  private async checkSpecialAchievements(context: AchievementContext): Promise<Achievement[]> {
    const achievements: Achievement[] = [];
    const { applications } = context;

    // The Researcher - 20 applications with detailed notes
    const appsWithNotes = applications.filter(app => app.notes && app.notes.length > 50);
    if (appsWithNotes.length >= 20 && !this.unlockedAchievements.has('researcher')) {
      const achievement = await this.unlockAchievement({
        badgeType: 'researcher',
        title: badgeConfig.researcher.title,
        description: badgeConfig.researcher.description,
      });
      if (achievement) achievements.push(achievement);
    }

    return achievements;
  }

  // Helper: Check for weekly consistency
  private hasWeeklyConsistency(applications: Application[]): boolean {
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      return date.getTime();
    });

    return last7Days.every(dayTime => 
      applications.some(app => {
        const appDate = new Date(app.applicationDate || app.createdAt || '');
        appDate.setHours(0, 0, 0, 0);
        return appDate.getTime() === dayTime;
      })
    );
  }

  // Helper: Calculate application streak
  private calculateApplicationStreak(applications: Application[]): number {
    const sortedDates = applications
      .map(app => new Date(app.applicationDate || app.createdAt || ''))
      .map(date => {
        date.setHours(0, 0, 0, 0);
        return date.getTime();
      })
      .filter((date, index, arr) => arr.indexOf(date) === index)
      .sort((a, b) => b - a);

    let streak = 0;
    const oneDayMs = 24 * 60 * 60 * 1000;
    
    for (let i = 0; i < sortedDates.length - 1; i++) {
      const currentDate = sortedDates[i];
      const nextDate = sortedDates[i + 1];
      
      if (currentDate - nextDate === oneDayMs) {
        streak++;
      } else {
        break;
      }
    }
    
    return streak + 1; // Include the current day
  }

  // Unlock achievement and add to API
  private async unlockAchievement(achievementData: {
    badgeType: string;
    title: string;
    description: string;
  }): Promise<Achievement | null> {
    try {
      const achievement = await fetch('/api/achievements', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(achievementData),
      }).then(res => res.json());

      this.unlockedAchievements.add(achievementData.badgeType);
      return achievement;
    } catch (error) {
      console.error('Failed to unlock achievement:', error);
      return null;
    }
  }
}

// Context interface for achievement checking
export interface AchievementContext {
  applications: Application[];
  goals?: Goal[];
  stats?: {
    conversionRate?: number;
    successRate?: number;
    totalApplications?: number;
  };
}

// Convenience function to trigger achievement checks
export async function triggerAchievementCheck(
  applications: Application[], 
  existingAchievements: Achievement[],
  goals?: Goal[],
  stats?: any
): Promise<Achievement[]> {
  const trigger = AchievementTrigger.getInstance();
  await trigger.initialize(existingAchievements);
  
  return await trigger.checkAndUnlockAchievements({
    applications,
    goals,
    stats,
  });
}