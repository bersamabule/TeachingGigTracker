import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, decimal, integer, timestamp, boolean, jsonb, pgEnum, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table updated for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`), // Keep existing ID structure
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const applicationStatusEnum = pgEnum('application_status', ['not_started', 'applied', 'interview', 'accepted', 'rejected']);

export const leadSourceEnum = pgEnum('lead_source', ['linkedin', 'job_board', 'referral', 'company_website', 'recruiter', 'networking', 'cold_outreach', 'other']);
export const priorityEnum = pgEnum('priority', ['low', 'medium', 'high', 'critical']);

export const goalTypeEnum = pgEnum('goal_type', ['applications', 'interviews', 'offers', 'income', 'activity', 'timeline']);
export const goalPeriodEnum = pgEnum('goal_period', ['daily', 'weekly', 'monthly', 'quarterly', 'custom']);

export const companies = pgTable(
  "companies", 
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: varchar("user_id").references(() => users.id), // Nullable during migration
    name: text("name").notNull(),
    payRangeMin: decimal("pay_range_min", { precision: 10, scale: 2 }).notNull(),
    payRangeMax: decimal("pay_range_max", { precision: 10, scale: 2 }).notNull(),
    targetStudents: jsonb("target_students").$type<string[]>().notNull(),
    teachingFormat: text("teaching_format").notNull(),
    requirements: text("requirements"),
    applicationUrl: text("application_url"),
    commissionRate: decimal("commission_rate", { precision: 5, scale: 2 }),
    peakHours: text("peak_hours"),
    pros: jsonb("pros").$type<string[]>(),
    cons: jsonb("cons").$type<string[]>(),
    priorityScore: decimal("priority_score", { precision: 3, scale: 1 }),
    tier: integer("tier").notNull().default(3), // 1=Premium, 2=Excellent, 3=Solid
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => [
    // Performance indexes for multi-user scale
    index("companies_user_id_idx").on(table.userId),
    index("companies_user_id_name_idx").on(table.userId, table.name),
    index("companies_user_id_updated_at_idx").on(table.userId, table.updatedAt),
  ]
);

export const applications = pgTable(
  "applications", 
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: varchar("user_id").references(() => users.id).notNull(),
    companyId: varchar("company_id").references(() => companies.id).notNull(),
    status: applicationStatusEnum("status").notNull().default('not_started'),
    applicationDate: timestamp("application_date"),
    followUpDate: timestamp("follow_up_date"),
    interviewDate: timestamp("interview_date"),
    decisionDate: timestamp("decision_date"),
    notes: text("notes"),
    nextAction: text("next_action"),
    hourlyRate: decimal("hourly_rate", { precision: 10, scale: 2 }),
    hoursPerWeek: integer("hours_per_week"),
    // Sales-focused pipeline fields
    leadScore: integer("lead_score").default(0), // 0-100 scoring system
    source: leadSourceEnum("source").default('other'),
    priority: priorityEnum("priority").default('medium'),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => [
    // Performance indexes for multi-user scale
    index("applications_user_id_idx").on(table.userId),
    index("applications_user_id_status_idx").on(table.userId, table.status),
    index("applications_user_id_updated_at_idx").on(table.userId, table.updatedAt),
    index("applications_user_id_created_at_idx").on(table.userId, table.createdAt),
  ]
);

export const incomeProjections = pgTable(
  "income_projections",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: varchar("user_id").references(() => users.id).notNull(),
    companyId: varchar("company_id").references(() => companies.id),
    scenarioType: text("scenario_type").notNull(), // conservative, realistic, optimistic
    hourlyRate: decimal("hourly_rate", { precision: 10, scale: 2 }).notNull(),
    hoursPerWeek: integer("hours_per_week").notNull(),
    commissionRate: decimal("commission_rate", { precision: 5, scale: 2 }),
    calculatedMonthlyIncome: decimal("calculated_monthly_income", { precision: 10, scale: 2 }).notNull(),
    calculatedAnnualIncome: decimal("calculated_annual_income", { precision: 10, scale: 2 }).notNull(),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => [
    index("income_projections_user_id_idx").on(table.userId),
  ]
);

export const documents = pgTable(
  "documents",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: varchar("user_id").references(() => users.id).notNull(),
    name: text("name").notNull(),
    type: text("type").notNull(), // resume, certificate, teaching_sample, cover_letter
    filePath: text("file_path").notNull(),
    fileSize: integer("file_size"),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => [
    index("documents_user_id_idx").on(table.userId),
    index("documents_user_id_type_idx").on(table.userId, table.type),
  ]
);

export const goals = pgTable(
  "goals",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: varchar("user_id").references(() => users.id).notNull(),
    title: text("title").notNull(),
    description: text("description"),
    type: goalTypeEnum("type").notNull(),
    period: goalPeriodEnum("period").notNull(),
    targetValue: decimal("target_value", { precision: 10, scale: 2 }).notNull(),
    currentValue: decimal("current_value", { precision: 10, scale: 2 }).notNull().default('0'),
    startDate: timestamp("start_date").notNull(),
    endDate: timestamp("end_date").notNull(),
    isCompleted: boolean("is_completed").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => [
    index("goals_user_id_idx").on(table.userId),
    index("goals_user_id_active_idx").on(table.userId, table.isActive),
    index("goals_user_id_type_idx").on(table.userId, table.type),
  ]
);

export const goalProgress = pgTable("goal_progress", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  goalId: varchar("goal_id").references(() => goals.id).notNull(),
  previousValue: decimal("previous_value", { precision: 10, scale: 2 }).notNull(),
  newValue: decimal("new_value", { precision: 10, scale: 2 }).notNull(),
  incrementBy: decimal("increment_by", { precision: 10, scale: 2 }).notNull(),
  triggerEvent: text("trigger_event"), // application_created, interview_scheduled, etc.
  eventId: varchar("event_id"), // related application/interview ID
  createdAt: timestamp("created_at").defaultNow(),
});

export const achievements = pgTable(
  "achievements",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: varchar("user_id").references(() => users.id).notNull(),
    badgeType: text("badge_type").notNull(), // speed_demon, researcher, goal_crusher, etc.
    title: text("title").notNull(),
    description: text("description").notNull(),
    unlockedAt: timestamp("unlocked_at").defaultNow(),
  },
  (table) => [
    index("achievements_user_id_idx").on(table.userId),
  ]
);

// Relations
export const userRelations = relations(users, ({ many }) => ({
  companies: many(companies),
  applications: many(applications),
  incomeProjections: many(incomeProjections),
  documents: many(documents),
  goals: many(goals),
  achievements: many(achievements),
}));

export const companyRelations = relations(companies, ({ one, many }) => ({
  user: one(users, {
    fields: [companies.userId],
    references: [users.id],
  }),
  applications: many(applications),
  incomeProjections: many(incomeProjections),
}));

export const applicationRelations = relations(applications, ({ one }) => ({
  user: one(users, {
    fields: [applications.userId],
    references: [users.id],
  }),
  company: one(companies, {
    fields: [applications.companyId],
    references: [companies.id],
  }),
}));

export const incomeProjectionRelations = relations(incomeProjections, ({ one }) => ({
  user: one(users, {
    fields: [incomeProjections.userId],
    references: [users.id],
  }),
  company: one(companies, {
    fields: [incomeProjections.companyId],
    references: [companies.id],
  }),
}));

export const documentRelations = relations(documents, ({ one }) => ({
  user: one(users, {
    fields: [documents.userId],
    references: [users.id],
  }),
}));

export const goalRelations = relations(goals, ({ one, many }) => ({
  user: one(users, {
    fields: [goals.userId],
    references: [users.id],
  }),
  progress: many(goalProgress),
}));

export const goalProgressRelations = relations(goalProgress, ({ one }) => ({
  goal: one(goals, {
    fields: [goalProgress.goalId],
    references: [goals.id],
  }),
}));

export const achievementRelations = relations(achievements, ({ one }) => ({
  user: one(users, {
    fields: [achievements.userId],
    references: [users.id],
  }),
}));

// Schemas for validation
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertCompanySchema = createInsertSchema(companies).omit({
  id: true,
  createdAt: true,
});

export const insertApplicationSchema = createInsertSchema(applications).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertIncomeProjectionSchema = createInsertSchema(incomeProjections).omit({
  id: true,
  createdAt: true,
});

export const insertDocumentSchema = createInsertSchema(documents).omit({
  id: true,
  createdAt: true,
});

export const insertGoalSchema = createInsertSchema(goals).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertGoalProgressSchema = createInsertSchema(goalProgress).omit({
  id: true,
  createdAt: true,
});

export const insertAchievementSchema = createInsertSchema(achievements).omit({
  id: true,
  unlockedAt: true,
});

// Types for Replit Auth
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// Legacy types for backward compatibility
export type InsertUser = z.infer<typeof insertUserSchema>;

export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type Company = typeof companies.$inferSelect;

export type InsertApplication = z.infer<typeof insertApplicationSchema>;
export type Application = typeof applications.$inferSelect;
export type ApplicationWithCompany = Application & { company: Company };

export type InsertIncomeProjection = z.infer<typeof insertIncomeProjectionSchema>;
export type IncomeProjection = typeof incomeProjections.$inferSelect;

export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documents.$inferSelect;

export type InsertGoal = z.infer<typeof insertGoalSchema>;
export type Goal = typeof goals.$inferSelect;
export type GoalWithProgress = Goal & { progress: GoalProgress[] };

export type InsertGoalProgress = z.infer<typeof insertGoalProgressSchema>;
export type GoalProgress = typeof goalProgress.$inferSelect;

export type InsertAchievement = z.infer<typeof insertAchievementSchema>;
export type Achievement = typeof achievements.$inferSelect;

export type ApplicationStatus = 'not_started' | 'applied' | 'interview' | 'accepted' | 'rejected';
export type GoalType = 'applications' | 'interviews' | 'offers' | 'income' | 'activity' | 'timeline';
export type GoalPeriod = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'custom';
