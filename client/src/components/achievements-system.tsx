import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { 
  Trophy, Medal, Star, Zap, Target, Calendar, TrendingUp, 
  Award, Crown, Gem, Shield, Flame, CheckCircle
} from "lucide-react";
import { useState } from "react";
import { Achievement } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

// Comprehensive Badge System Configuration
export const badgeConfig = {
  // Milestone Badges
  first_application: {
    icon: Star,
    title: "First Step",
    description: "Submitted your first application",
    color: "text-blue-600 bg-blue-100",
    category: "milestone"
  },
  applications_10: {
    icon: Target,
    title: "Double Digits",
    description: "Submitted 10 applications",
    color: "text-green-600 bg-green-100",
    category: "milestone"
  },
  applications_25: {
    icon: Award,
    title: "Quarter Century",
    description: "Submitted 25 applications",
    color: "text-purple-600 bg-purple-100",
    category: "milestone"
  },
  applications_50: {
    icon: Trophy,
    title: "Half Century",
    description: "Submitted 50 applications",
    color: "text-yellow-600 bg-yellow-100",
    category: "milestone"
  },
  
  // Interview Badges
  first_interview: {
    icon: Medal,
    title: "Breaking Through",
    description: "Landed your first interview",
    color: "text-indigo-600 bg-indigo-100",
    category: "performance"
  },
  interviews_5: {
    icon: Crown,
    title: "Interview Pro",
    description: "Scheduled 5 interviews",
    color: "text-orange-600 bg-orange-100",
    category: "performance"
  },
  
  // Performance Badges
  high_conversion: {
    icon: TrendingUp,
    title: "High Performer",
    description: "Achieved 30%+ conversion rate",
    color: "text-emerald-600 bg-emerald-100",
    category: "performance"
  },
  speed_demon: {
    icon: Zap,
    title: "Speed Demon",
    description: "Submitted 5 applications in one day",
    color: "text-red-600 bg-red-100",
    category: "performance"
  },
  
  // Consistency Badges
  weekly_warrior: {
    icon: Calendar,
    title: "Weekly Warrior",
    description: "Applied consistently for a week",
    color: "text-cyan-600 bg-cyan-100",
    category: "consistency"
  },
  streak_master: {
    icon: Flame,
    title: "Streak Master",
    description: "Maintained a 10-day application streak",
    color: "text-pink-600 bg-pink-100",
    category: "consistency"
  },
  
  // Goal Achievement Badges
  goal_crusher: {
    icon: Shield,
    title: "Goal Crusher",
    description: "Completed your first goal",
    color: "text-violet-600 bg-violet-100",
    category: "goals"
  },
  target_hitter: {
    icon: CheckCircle,
    title: "Target Hitter",
    description: "Hit 5 different goal targets",
    color: "text-teal-600 bg-teal-100",
    category: "goals"
  },
  
  // Quality Badges
  quality_seeker: {
    icon: Gem,
    title: "Quality Seeker",
    description: "Maintained 70+ average lead score",
    color: "text-rose-600 bg-rose-100",
    category: "quality"
  },
  
  // Special Badges
  researcher: {
    icon: Trophy,
    title: "The Researcher",
    description: "Added detailed notes to 20 applications",
    color: "text-amber-600 bg-amber-100",
    category: "special"
  }
} as const;

export type BadgeType = keyof typeof badgeConfig;

interface AchievementSystemProps {
  userId?: string;
  showCelebration?: boolean;
  onCelebrationClose?: () => void;
  latestAchievement?: Achievement;
}

export function AchievementSystem({ 
  userId, 
  showCelebration = false, 
  onCelebrationClose, 
  latestAchievement 
}: AchievementSystemProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const { toast } = useToast();

  const { data: achievements = [], isLoading } = useQuery({
    queryKey: ['/api/achievements'],
  }) as { data: Achievement[], isLoading: boolean };

  // Group achievements by category
  const achievementsByCategory = achievements.reduce((acc: any, achievement: Achievement) => {
    const badge = badgeConfig[achievement.badgeType as BadgeType];
    const category = badge?.category || 'other';
    if (!acc[category]) acc[category] = [];
    acc[category].push(achievement);
    return acc;
  }, {});

  const categories = [
    { key: "all", label: "All Badges", count: achievements.length },
    { key: "milestone", label: "Milestones", count: achievementsByCategory.milestone?.length || 0 },
    { key: "performance", label: "Performance", count: achievementsByCategory.performance?.length || 0 },
    { key: "consistency", label: "Consistency", count: achievementsByCategory.consistency?.length || 0 },
    { key: "goals", label: "Goals", count: achievementsByCategory.goals?.length || 0 },
    { key: "quality", label: "Quality", count: achievementsByCategory.quality?.length || 0 },
    { key: "special", label: "Special", count: achievementsByCategory.special?.length || 0 },
  ];

  const filteredAchievements = selectedCategory === "all" 
    ? achievements 
    : achievementsByCategory[selectedCategory] || [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <>
      {/* Achievement Celebration Modal */}
      <Dialog open={showCelebration} onOpenChange={onCelebrationClose}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center">🎉 Achievement Unlocked!</DialogTitle>
          </DialogHeader>
          {latestAchievement && (() => {
            const badge = badgeConfig[latestAchievement.badgeType as BadgeType];
            const BadgeIcon = badge?.icon || Trophy;
            return (
              <div className="flex flex-col items-center space-y-4 p-6">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center ${badge?.color || 'text-yellow-600 bg-yellow-100'}`}>
                  <BadgeIcon className="w-8 h-8" />
                </div>
                <div className="text-center">
                  <h3 className="text-lg font-semibold">{latestAchievement.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{latestAchievement.description}</p>
                </div>
                <Button onClick={onCelebrationClose} className="w-full">
                  Continue Your Journey
                </Button>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Achievement System Main UI */}
      <div className="space-y-6" data-testid="achievements-system">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Achievements</h2>
            <p className="text-muted-foreground">
              Track your job search milestones and celebrate your progress
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Trophy className="w-5 h-5 text-yellow-600" />
            <span className="font-semibold">{achievements.length} Badges Earned</span>
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <Badge
              key={category.key}
              variant={selectedCategory === category.key ? "default" : "secondary"}
              className="cursor-pointer hover:bg-primary/20"
              onClick={() => setSelectedCategory(category.key)}
              data-testid={`category-filter-${category.key}`}
            >
              {category.label} ({category.count})
            </Badge>
          ))}
        </div>

        {/* Achievement Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAchievements.map((achievement: Achievement) => {
            const badge = badgeConfig[achievement.badgeType as BadgeType];
            const BadgeIcon = badge?.icon || Trophy;
            
            return (
              <Card 
                key={achievement.id} 
                className="hover:shadow-md transition-shadow"
                data-testid={`achievement-card-${achievement.badgeType}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start space-x-3">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${badge?.color || 'text-yellow-600 bg-yellow-100'}`}>
                      <BadgeIcon className="w-6 h-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm">{achievement.title}</h3>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {achievement.description}
                      </p>
                      <div className="text-xs text-muted-foreground mt-2">
                        Unlocked {new Date(achievement.unlockedAt!).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {filteredAchievements.length === 0 && (
          <div className="text-center py-12">
            <Trophy className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-muted-foreground mb-2">
              {selectedCategory === "all" ? "No achievements yet" : `No ${selectedCategory} badges yet`}
            </h3>
            <p className="text-sm text-muted-foreground">
              Start submitting applications to unlock your first achievements!
            </p>
          </div>
        )}
      </div>
    </>
  );
}

// Achievement Progress Component for Dashboard
export function AchievementProgress() {
  const { data: achievements = [] } = useQuery({
    queryKey: ['/api/achievements'],
  }) as { data: Achievement[] };

  const recentAchievements = achievements
    .sort((a: Achievement, b: Achievement) => 
      new Date(b.unlockedAt!).getTime() - new Date(a.unlockedAt!).getTime()
    )
    .slice(0, 3);

  if (recentAchievements.length === 0) {
    return (
      <Card data-testid="achievement-progress">
        <CardHeader>
          <CardTitle className="flex items-center text-sm">
            <Trophy className="w-4 h-4 mr-2" />
            Recent Achievements
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <Trophy className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Start your journey to unlock achievements!</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="achievement-progress">
      <CardHeader>
        <CardTitle className="flex items-center text-sm">
          <Trophy className="w-4 h-4 mr-2" />
          Recent Achievements
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {recentAchievements.map((achievement: Achievement) => {
            const badge = badgeConfig[achievement.badgeType as BadgeType];
            const BadgeIcon = badge?.icon || Trophy;
            
            return (
              <div key={achievement.id} className="flex items-center space-x-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${badge?.color || 'text-yellow-600 bg-yellow-100'}`}>
                  <BadgeIcon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{achievement.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(achievement.unlockedAt!).toLocaleDateString()}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-4 pt-4 border-t">
          <div className="text-xs text-center text-muted-foreground">
            {achievements.length} total achievements earned
          </div>
        </div>
      </CardContent>
    </Card>
  );
}