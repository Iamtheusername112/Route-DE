import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  pathway: text("pathway").notNull().default("anerkennung"),
  germanLevel: text("german_level").notNull().default("B1"),
  subscriptionStatus: text("subscription_status").notNull().default("free"),
  subscriptionTier: text("subscription_tier").notNull().default("free"),
  paymentProvider: text("payment_provider"),
  providerCustomerId: text("provider_customer_id"),
  providerSubscriptionId: text("provider_subscription_id"),
  currentPeriodEnd: timestamp("current_period_end"),
  aiCreditsUsedThisMonth: integer("ai_credits_used_this_month").notNull().default(0),
  creditsResetAt: timestamp("credits_reset_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const fallbeispieleScenarios = pgTable("fallbeispiele_scenarios", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  level: text("level").notNull(),
  promptDe: text("prompt_de").notNull(),
  promptEnHint: text("prompt_en_hint").notNull(),
  modelAnswerDe: text("model_answer_de").notNull(),
  isFreePreview: boolean("is_free_preview").notNull().default(false),
});

export const exerciseSubmissions = pgTable("exercise_submissions", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  scenarioId: integer("scenario_id")
    .notNull()
    .references(() => fallbeispieleScenarios.id, { onDelete: "cascade" }),
  submittedDe: text("submitted_de").notNull(),
  overallScore: integer("overall_score").notNull(),
  feedbackJson: jsonb("feedback_json").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const generatedDocuments = pgTable("generated_documents", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  docType: text("doc_type").notNull(),
  title: text("title").notNull(),
  contentJson: jsonb("content_json").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const visaMilestones = pgTable("visa_milestones", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  pathway: text("pathway").notNull(),
  stepCode: text("step_code").notNull(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  completed: boolean("completed").notNull().default(false),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const paymentTransactions = pgTable("payment_transactions", {
  id: serial("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  provider: text("provider").notNull(),
  referenceId: text("reference_id").notNull().unique(),
  currency: text("currency").notNull(),
  amountMinor: integer("amount_minor").notNull(),
  status: text("status").notNull(),
  planCode: text("plan_code").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const passwordResets = pgTable("password_resets", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
