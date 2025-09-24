import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, decimal, integer, timestamp, boolean, jsonb, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email").notNull().unique(),
  fullName: text("full_name").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const applicationStatusEnum = pgEnum('application_status', ['not_started', 'applied', 'interview', 'accepted', 'rejected']);

export const companies = pgTable("companies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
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
});

export const applications = pgTable("applications", {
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
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const incomeProjections = pgTable("income_projections", {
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
});

export const documents = pgTable("documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  name: text("name").notNull(),
  type: text("type").notNull(), // resume, certificate, teaching_sample, cover_letter
  filePath: text("file_path").notNull(),
  fileSize: integer("file_size"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const userRelations = relations(users, ({ many }) => ({
  applications: many(applications),
  incomeProjections: many(incomeProjections),
  documents: many(documents),
}));

export const companyRelations = relations(companies, ({ many }) => ({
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

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type Company = typeof companies.$inferSelect;

export type InsertApplication = z.infer<typeof insertApplicationSchema>;
export type Application = typeof applications.$inferSelect;
export type ApplicationWithCompany = Application & { company: Company };

export type InsertIncomeProjection = z.infer<typeof insertIncomeProjectionSchema>;
export type IncomeProjection = typeof incomeProjections.$inferSelect;

export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documents.$inferSelect;

export type ApplicationStatus = 'not_started' | 'applied' | 'interview' | 'accepted' | 'rejected';
