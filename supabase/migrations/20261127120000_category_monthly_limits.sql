-- Spec 017: Optional monthly spending limits per expense category + category limit notifications.
-- Additive and idempotent migration for the `ez_life` schema.
-- Apply only via `supabase db push` with explicit user confirmation.

alter table ez_life.expense_categories
  add column if not exists monthly_limit bigint check (monthly_limit is null or monthly_limit > 0);

alter table ez_life.notifications drop constraint if exists notifications_type_check;
alter table ez_life.notifications add constraint notifications_type_check check (type in (
  'budget_over_80',
  'category_limit_80',
  'category_limit_100',
  'goal_completed',
  'daily_reminder',
  'loan_due_soon',
  'shared_movement_added',
  'habit_reminder',
  'streak_at_risk',
  'task_due',
  'achievement_unlocked',
  'register_due'
));
