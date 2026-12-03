'use client';

import React, { useEffect, useState } from 'react';
import { Segmented } from '@/components/ui/segmented';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { PageTransition } from '@/components/motion/PageTransition';
import { ControlSkeleton } from './skeletons';
import type { Goal, Habit, SavingsGoal, Task } from '../../core/domain/models/types';
import { useControlData } from '../hooks/useControlData';
import { useRevealTarget } from '../hooks/useRevealTarget';
import type { ControlFocus } from '../../core/use-cases/paletteCommand';
import type { QuickRecordKind, QuickRecordTab } from './QuickRecordSheet';
import HabitForm from './HabitForm';
import TaskForm from './TaskForm';
import GoalForm from './GoalForm';
import SavingsGoalForm from './SavingsGoalForm';
import ControlHeader from './control/ControlHeader';
import TodayFocusCard from './control/TodayFocusCard';
import HabitsPanel from './control/HabitsPanel';
import TasksPanel from './control/TasksPanel';
import GoalsPanel from './control/GoalsPanel';
import AnalyticsSection from './control/AnalyticsSection';

export type ControlTab = 'habits' | 'tasks' | 'goals';

const CONTROL_TAB_OPTIONS = [
  { value: 'habits', label: 'Hábitos' },
  { value: 'tasks', label: 'Tareas' },
  { value: 'goals', label: 'Metas' },
];

interface Props {
  userId: string;
  onOpenQuickRecord?: (tab?: QuickRecordTab, kind?: QuickRecordKind) => void;
  onOpenProgress?: () => void;
  focus?: ControlFocus;
  focusNonce?: number;
  onFocusHandled?: () => void;
}

type Editing =
  | { kind: 'habit'; item: Habit }
  | { kind: 'task'; item: Task }
  | { kind: 'goal'; item: Goal }
  | { kind: 'savings-goal'; item: SavingsGoal };

const EDIT_TITLE: Record<Editing['kind'], string> = {
  habit: 'Editar hábito',
  task: 'Editar tarea',
  goal: 'Editar meta',
  'savings-goal': 'Editar meta de ahorro',
};

function tabForFocus(focus: ControlFocus | undefined): ControlTab | null {
  if (!focus) return null;
  if (focus.kind === 'habit') return 'habits';
  if (focus.kind === 'task') return 'tasks';
  return 'goals';
}

/**
 * Control y hábitos (spec 014): single centered column prioritizing today's score and
 * "Foco de Hoy", followed by a Segmented selector (Hábitos / Tareas / Metas) keeping the
 * three domain concepts distinct (Principle XIII) and collapsed-by-default analytics below.
 */
export default function ControlPage({ userId, onOpenQuickRecord, focus, focusNonce, onFocusHandled }: Props) {
  const data = useControlData(userId);
  const [tab, setTab] = useState<ControlTab>(() => tabForFocus(focus) ?? 'habits');
  const [editing, setEditing] = useState<Editing | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ title: string; description: string; action: () => Promise<void> } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const nextTab = tabForFocus(focus);
    if (nextTab) setTab(nextTab);
  }, [focus, focusNonce]);

  useRevealTarget(focus ? `${focus.kind}-card-${focus.id}` : undefined, focusNonce, !data.loading, onFocusHandled);

  if (data.loading) {
    return <ControlSkeleton />;
  }

  const { view } = data;
  const open = (recordTab?: QuickRecordTab, kind?: QuickRecordKind) => (kind ? onOpenQuickRecord?.(recordTab, kind) : onOpenQuickRecord?.(recordTab));
  const closeEditor = () => setEditing(null);

  const requestDelete = (title: string, description: string, action: () => Promise<void>) => {
    setActionError(null);
    setPendingDelete({ title, description, action });
  };

  const executePendingDelete = async () => {
    if (!pendingDelete) return;
    try {
      await pendingDelete.action();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'No se pudo completar la eliminación.');
    }
  };

  return (
    <div className="space-y-4" data-testid="control-page">
      <ControlHeader view={view} />
      {actionError && <p role="alert" className="text-body-sm text-destructive">{actionError}</p>}

      <TodayFocusCard
        view={view}
        isBusy={data.isBusy}
        onCompleteHabit={(id) => void data.completeHabit(id)}
        onCompleteTask={(id) => void data.completeTask(id)}
      />

      <Segmented
        ariaLabel="Secciones de control"
        idPrefix="control-sections"
        fullWidth
        value={tab}
        onValueChange={(value) => setTab(value as ControlTab)}
        options={CONTROL_TAB_OPTIONS}
      />

      <PageTransition routeKey={tab}>
        <div
          role="tabpanel"
          id={`control-sections-panel-${tab}`}
          aria-labelledby={`control-sections-tab-${tab}`}
        >
          {tab === 'habits' && (
            <HabitsPanel
              cards={view.habits}
              adherence={view.adherence}
              isBusy={data.isBusy}
              onComplete={id => void data.completeHabit(id)}
              onNew={() => open('habit', 'habit')}
              onEdit={habit => setEditing({ kind: 'habit', item: habit })}
              onDelete={habit => requestDelete('Eliminar hábito', '¿Seguro que deseas eliminar este hábito?', () => data.deleteHabit(habit.id))}
            />
          )}

          {tab === 'tasks' && (
            <TasksPanel
              windows={view.tasks}
              today={view.today}
              urgentCount={view.load.urgentTasks}
              isBusy={data.isBusy}
              onAdd={data.addQuickTask}
              onDone={id => void data.completeTask(id)}
              onNew={() => open('habit', 'task')}
              onEdit={task => setEditing({ kind: 'task', item: task })}
              onDelete={task => requestDelete('Eliminar tarea', '¿Seguro que deseas eliminar esta tarea?', () => data.deleteTask(task.id))}
              onStopRecurrence={task => void data.stopTaskRecurrence(task)}
              revealTaskId={focus?.kind === 'task' ? focus.id : undefined}
              revealNonce={focusNonce}
            />
          )}

          {tab === 'goals' && (
            <GoalsPanel
              goals={view.goals}
              savingsGoals={view.savingsGoals}
              activeCount={view.load.activeGoals}
              isBusy={data.isBusy}
              onNew={() => open('goal', 'goal')}
              onIncrement={goal => void data.incrementGoal(goal)}
              onToggleMilestone={(goal, milestoneId, done) => void data.toggleMilestone(goal, milestoneId, done)}
              onEditGoal={goal => setEditing({ kind: 'goal', item: goal })}
              onDeleteGoal={goal => requestDelete('Eliminar meta', '¿Seguro que deseas eliminar esta meta?', () => data.deleteGoal(goal.id))}
              onEditSavings={goal => setEditing({ kind: 'savings-goal', item: goal })}
              onDeleteSavings={goal => requestDelete('Eliminar meta de ahorro', '¿Seguro que deseas eliminar esta meta?', () => data.deleteSavingsGoal(goal.id))}
              onAllocate={() => open('expense')}
            />
          )}
        </div>
      </PageTransition>

      <AnalyticsSection userId={userId} />

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => { if (!open) setPendingDelete(null); }}
        title={pendingDelete?.title ?? 'Eliminar'}
        description={pendingDelete?.description ?? ''}
        confirmLabel="Eliminar"
        onConfirm={executePendingDelete}
      />

      <Sheet open={editing !== null} onOpenChange={next => { if (!next) closeEditor(); }}>
        <SheetContent>
          {editing && (
            <>
              <SheetHeader>
                <SheetTitle className="font-heading text-headline-sm font-semibold">{EDIT_TITLE[editing.kind]}</SheetTitle>
                <SheetDescription className="sr-only">Modifica los datos y guarda los cambios.</SheetDescription>
              </SheetHeader>
              {editing.kind === 'habit' && <HabitForm userId={userId} existing={editing.item} embedded onComplete={closeEditor} onCancel={closeEditor} />}
              {editing.kind === 'task' && <TaskForm userId={userId} existing={editing.item} embedded onComplete={closeEditor} onCancel={closeEditor} />}
              {editing.kind === 'goal' && <GoalForm userId={userId} existing={editing.item} embedded onComplete={closeEditor} onCancel={closeEditor} />}
              {editing.kind === 'savings-goal' && <SavingsGoalForm userId={userId} existing={editing.item} embedded onComplete={closeEditor} onCancel={closeEditor} />}
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
