'use client';

import React, { useState, useEffect, useMemo, useRef, useId } from 'react';
import { LocalMovementRepository } from '../../infrastructure/repositories/local/LocalMovementRepository';
import { LocalCategoryRepository } from '../../infrastructure/repositories/local/LocalCategoryRepository';
import { LocalSavingsGoalRepository } from '../../infrastructure/repositories/local/LocalSavingsGoalRepository';
import { LocalIncomeSourceRepository } from '../../infrastructure/repositories/local/LocalIncomeSourceRepository';
import { LocalPaymentAccountRepository } from '../../infrastructure/repositories/local/LocalPaymentAccountRepository';
import { LocalProfileRepository } from '../../infrastructure/repositories/local/LocalProfileRepository';
import { parseMoney } from '../../core/use-cases/parseMoney';
import {
  convertUsdCentsToPenCents,
  DEFAULT_USD_PEN_RATE_MILLI,
  effectiveBaseAmountCents,
  formatExchangeRateMilli,
  normalizeCurrency,
  parseExchangeRateMilli,
} from '../../core/use-cases/convertMoneyCents';
import { formatMoney } from '../../core/use-cases/formatMoney';
import { parseNaturalMovement } from '../../core/use-cases/parseNaturalMovement';
import { parseReceiptOcrText } from '../../core/use-cases/parseReceiptOcrText';
import { buildPostSaveInsight } from '../../core/use-cases/buildPostSaveInsight';
import { consumeSharedReceiptFromInbox, extractTextFromReceiptImage, validateReceiptFile } from '../../infrastructure/ocr/receiptOcrClient';
import { calculateMonthlyCycle } from '../../core/use-cases/calculateMonthlyCycle';
import { calculateBudgets } from '../../core/use-cases/calculateBudgets';
import { centsToAmountInput } from '../../core/use-cases/addQuickAmount';
import { calendarKey, combineDateAndTime, parseCalendarDate, timeKey } from '../../core/use-cases/calendar';
import { defaultCashAccountId } from '../../core/use-cases/defaultPaymentAccount';
import { validateMovementAmount } from '../../core/use-cases/validateMovementAmount';
import { validateBalanceAdjustment } from '../../core/use-cases/validateBalanceAdjustment';
import {
  bucketLabel,
  canShareExpense,
  isLongCategoryList,
  NO_INCOME_SOURCE_VALUE,
  resolveInitialIncomeSourceId,
  validateMovementSelection,
} from '../../core/use-cases/quickRecordRules';
import { usableAccounts } from '../../core/use-cases/transferAccounts';
import { countActiveFields, formatMoreOptionsLabel, hasAdvancedFieldError } from '../../core/use-cases/formAdvancedFields';
import { DomainError } from '../../core/domain/errors/DomainError';
import { DistributionCategory, ExpenseCategory, ExpenseSubcategory, SavingsGoal, Movement, MovementType, IncomeSource, PaymentAccount } from '../../core/domain/models/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Segmented } from '@/components/ui/segmented';
import { Switch } from '@/components/ui/switch';
import { CollapsibleSection } from '@/components/ui/collapsible-section';
import { CalendarDays, Camera, Check, CheckCircle2, Loader2, Mic, MicOff, PencilLine, PieChart, Sparkles, Users, Wallet, X } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useVoiceInput } from '../hooks/useVoiceInput';
import AmountHero from './AmountHero';
import { AccountChips, DateTimeRow, FieldLabel, categoryIcon } from './quickRecordUi';

export interface SharedSpaceOption {
  id: string;
  name: string;
}

export interface SharedExpenseDraft {
  spaceId: string;
  /** Normalized amount ("123.45") typed in the form, to pre-fill the shared-expense form. */
  amount: string;
}

export interface MovementInitialValues {
  amountCents?: number;
  description?: string;
  accountId?: string;
  incomeSourceId?: string;
  distributionCategoryId?: string;
  expenseCategoryId?: string;
  expenseSubcategoryId?: string;
}

export interface MovementLinks {
  recurrence_rule_id?: string;
  recurrence_month?: string;
  income_source_id?: string;
}

interface Props {
  userId: string;
  onComplete: () => void;
  onCancel: () => void;
  movement?: Movement;
  /** Fixes the movement type from outside (quick-record tabs). Without it the form shows its own Gasto/Ingreso switch. */
  type?: Extract<MovementType, 'EXPENSE' | 'INCOME'>;
  /** Initial values when opened from "Por registrar" (create mode only). */
  initialValues?: MovementInitialValues;
  /** Structured links persisted on save so "Por registrar" marks the item covered. */
  links?: MovementLinks;
  /** "Guardar y registrar otro" (create only): called after the record is saved and the form is reset. */
  onSavedAndNew?: () => void;
  /** Active shared spaces of the user: enables the "¿Afecta al Espacio Compartido?" toggle (new expenses only). */
  sharedSpaces?: SharedSpaceOption[];
  /** Called instead of saving when the shared toggle is on; the host switches to the shared-expense form. */
  onContinueShared?: (draft: SharedExpenseDraft) => void;
  /** True when opened from PWA Share Target (`/app?shared_receipt=1`, spec 018). */
  sharedReceiptPending?: boolean;
  /** Optional host callback to switch between Gasto/Ingreso tabs when OCR detects the opposite type. */
  onSwitchType?: (next: 'EXPENSE' | 'INCOME') => void;
  autoFocusAmount?: boolean;
}

const TYPE_OPTIONS = [
  { value: 'EXPENSE', label: 'Gasto' },
  { value: 'INCOME', label: 'Ingreso' },
];

export default function MovementForm({
  userId, onComplete, onCancel, movement, type: typeProp, initialValues, links, onSavedAndNew, sharedSpaces = [], onContinueShared, sharedReceiptPending = false, onSwitchType, autoFocusAmount = false,
}: Props) {
  const editing = Boolean(movement);
  const [internalType, setInternalType] = useState<MovementType>(movement?.type ?? 'EXPENSE');
  const type: MovementType = typeProp ?? internalType;
  const [amount, setAmount] = useState<string>(
    movement ? centsToAmountInput(movement.amount)
      : initialValues?.amountCents !== undefined ? centsToAmountInput(initialValues.amountCents) : ''
  );
  const [description, setDescription] = useState<string>(movement?.description ?? initialValues?.description ?? '');
  const initialDateRef = useRef(calendarKey(movement?.date ?? new Date()));
  const initialTimeRef = useRef(timeKey(movement?.date ?? new Date()));
  const [date, setDate] = useState(initialDateRef.current);
  const [time, setTime] = useState(initialTimeRef.current);
  const [accountId, setAccountId] = useState<string>(movement?.account_id ?? initialValues?.accountId ?? '');
  const [accounts, setAccounts] = useState<PaymentAccount[]>([]);
  const [incomeSourceId, setIncomeSourceId] = useState(
    movement?.income_source_id ?? links?.income_source_id ?? initialValues?.incomeSourceId ?? ''
  );
  const [incomeSources, setIncomeSources] = useState<IncomeSource[]>([]);
  const [activeLinks, setActiveLinks] = useState<MovementLinks | undefined>(links);
  const submitting = useRef(false);
  const amountRef = useRef<HTMLInputElement>(null);

  const [distCategoryId, setDistCategoryId] = useState<string>(
    movement?.distribution_category_id ?? initialValues?.distributionCategoryId ?? ''
  );
  const [distCategories, setDistCategories] = useState<DistributionCategory[]>([]);

  const [expenseCategoryId, setExpenseCategoryId] = useState<string>(
    movement?.expense_category_id ?? initialValues?.expenseCategoryId ?? ''
  );
  const [allExpenseCategories, setAllExpenseCategories] = useState<ExpenseCategory[]>([]);
  const [expenseSubcategoryId, setExpenseSubcategoryId] = useState<string>(
    movement?.expense_subcategory_id ?? initialValues?.expenseSubcategoryId ?? ''
  );
  const [subcategoriesByCategory, setSubcategoriesByCategory] = useState<Record<string, ExpenseSubcategory[]>>({});

  const [savingsGoalId, setSavingsGoalId] = useState<string>(movement?.savings_goal_id ?? '');
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);

  const [isRecurring, setIsRecurring] = useState(movement?.is_recurring ?? false);
  const [isAdjustment, setIsAdjustment] = useState(movement?.is_adjustment ?? false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [amountError, setAmountError] = useState<string | null>(null);
  const [exchangeRateInput, setExchangeRateInput] = useState<string>(() =>
    formatExchangeRateMilli(movement?.exchange_rate_milli ?? DEFAULT_USD_PEN_RATE_MILLI),
  );
  const [exchangeRateError, setExchangeRateError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [adjustmentError, setAdjustmentError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string>('');
  const [quickPhrase, setQuickPhrase] = useState('');
  const [quickHint, setQuickHint] = useState<string | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);
  const [receiptImgLoaded, setReceiptImgLoaded] = useState(false);
  const [receiptStatus, setReceiptStatus] = useState<'idle' | 'scanning' | 'done' | 'fallback' | 'error'>('idle');
  const [receiptProgress, setReceiptProgress] = useState(0);
  const [receiptMessage, setReceiptMessage] = useState<string | null>(null);
  const receiptInputRef = useRef<HTMLInputElement>(null);
  const receiptPreviewUrlRef = useRef<string | null>(null);
  const sharedReceiptConsumedRef = useRef(false);

  const [shareOn, setShareOn] = useState(false);
  const [shareSpaceId, setShareSpaceId] = useState('');

  useEffect(() => { setSavedMessage(''); }, [type]);
  useEffect(() => { setReceiptImgLoaded(false); }, [receiptPreviewUrl]);

  const categoryLabelId = useId();
  const subcategoryLabelId = useId();
  const accountLabelId = useId();
  const shareLabelId = useId();
  const shareHelpId = useId();

  useEffect(() => {
    let cancelled = false;
    const loadData = async () => {
      const catRepo = new LocalCategoryRepository();
      const goalRepo = new LocalSavingsGoalRepository();

      const [cats, expCats, goals, sources, loadedAccounts, loadedProfile] = await Promise.all([
        catRepo.getDistributionCategories(userId),
        catRepo.getExpenseCategories(userId),
        goalRepo.getAll(userId),
        new LocalIncomeSourceRepository().getAll(userId),
        new LocalPaymentAccountRepository().getAll(userId),
        new LocalProfileRepository().get(userId),
      ]);

      const orderedBuckets = [...cats].sort((a, b) => b.percentage - a.percentage);
      const subsEntries = await Promise.all(
        expCats.map(async (c) => [c.id, await catRepo.getSubcategories(c.id)] as const)
      );
      if (cancelled) return;
      const subsMap = Object.fromEntries(subsEntries);

      const withSubs = expCats.filter(c => (subsMap[c.id]?.length ?? 0) > 0);
      const selectableCats = [
        ...orderedBuckets.flatMap(bucket => withSubs.filter(c => c.distribution_category_id === bucket.id)),
        ...withSubs.filter(c => !cats.some(bucket => bucket.id === c.distribution_category_id)),
      ];

      setDistCategories(cats);
      setAllExpenseCategories(selectableCats);
      setSubcategoriesByCategory(subsMap);
      setSavingsGoals(goals);
      setIncomeSources(sources);
      setAccounts(loadedAccounts);
      if (!movement?.exchange_rate_milli && loadedProfile?.usd_pen_rate_milli) {
        setExchangeRateInput(formatExchangeRateMilli(loadedProfile.usd_pen_rate_milli));
      }
      if (!movement) {
        const usable = usableAccounts(loadedAccounts);
        const preferred =
          (initialValues?.accountId ? usable.find(a => a.id === initialValues.accountId) : undefined)
          ?? usable.find(a => a.id === defaultCashAccountId(userId))
          ?? usable[0];
        if (preferred) setAccountId(preferred.id);
        const requestedCategory = initialValues?.expenseCategoryId
          ? selectableCats.find(c => c.id === initialValues.expenseCategoryId)
          : undefined;
        const chosenCategory = requestedCategory ?? selectableCats[0];
        if (chosenCategory) {
          setExpenseCategoryId(chosenCategory.id);
          setDistCategoryId(chosenCategory.distribution_category_id);
        }
      }
      const requestedIncomeSourceId = movement?.income_source_id ?? links?.income_source_id ?? initialValues?.incomeSourceId;
      setIncomeSourceId(resolveInitialIncomeSourceId(requestedIncomeSourceId, sources.map(s => s.id)));
      setDataLoaded(true);
    };
    void loadData().catch(() => {
      // Ignore errors from aborted/unmounted reads (e.g. Dexie reset between tests).
    });
    return () => { cancelled = true; };
  }, [userId, movement, initialValues, links]);

  const selectedAccount = accounts.find(a => a.id === accountId);
  const activeCurrency = normalizeCurrency(selectedAccount?.currency ?? movement?.currency);

  const usdPreviewPenCents = useMemo(() => {
    if (activeCurrency !== 'USD' || !amount.trim()) return null;
    try {
      const cents = parseMoney(amount);
      if (cents <= 0) return null;
      const rateMilli = parseExchangeRateMilli(exchangeRateInput);
      return convertUsdCentsToPenCents(cents, rateMilli);
    } catch {
      return null;
    }
  }, [activeCurrency, amount, exchangeRateInput]);

  const subcategories = useMemo(
    () => subcategoriesByCategory[expenseCategoryId] ?? [],
    [subcategoriesByCategory, expenseCategoryId]
  );

  const selectedBucket = distCategories.find(c => c.id === distCategoryId);
  const showSavingsGoal =
    !isAdjustment &&
    type === 'EXPENSE' &&
    savingsGoals.length > 0 &&
    selectedBucket?.is_savings === true;

  const canShare = canShareExpense({ editing, type, isAdjustment, activeSpaces: onContinueShared ? sharedSpaces.length : 0 });
  const sharing = canShare && shareOn;
  const effectiveSpaceId = sharedSpaces.some(s => s.id === shareSpaceId) ? shareSpaceId : sharedSpaces[0]?.id ?? '';

  const activeAdvancedCount = countActiveFields([
    date !== initialDateRef.current || time !== initialTimeRef.current,
    shareOn,
    Boolean(savingsGoalId),
    isRecurring,
    isAdjustment,
  ]);
  const moreOptionsLabel = formatMoreOptionsLabel(activeAdvancedCount);

  const handleSelectCategory = (category: ExpenseCategory) => {
    if (category.distribution_category_id !== distCategoryId) setSavingsGoalId('');
    setExpenseCategoryId(category.id);
    setDistCategoryId(category.distribution_category_id);
    setExpenseSubcategoryId('');
    setFormError(null);
  };

  const applyNaturalPhrase = (phrase: string) => {
    const trimmed = phrase.trim();
    if (!trimmed) return;
    const parsed = parseNaturalMovement(trimmed, {
      now: new Date(),
      accounts,
      expenseCategories: allExpenseCategories,
      incomeSources,
    });
    const labels: string[] = [];
    if (!typeProp && parsed.type !== 'TRANSFER' && parsed.type !== type) {
      setInternalType(parsed.type);
    }
    if (parsed.amountCents !== undefined) {
      setAmount(centsToAmountInput(parsed.amountCents));
      setAmountError(null);
      labels.push('monto');
    }
    if (parsed.accountId) {
      setAccountId(parsed.accountId);
      labels.push('cuenta');
    }
    if (parsed.expenseCategoryId && type === 'EXPENSE') {
      const cat = allExpenseCategories.find(c => c.id === parsed.expenseCategoryId);
      if (cat) {
        setExpenseCategoryId(cat.id);
        setDistCategoryId(cat.distribution_category_id);
        setExpenseSubcategoryId('');
        labels.push('categoría');
      }
    }
    if (parsed.incomeSourceId && type === 'INCOME') {
      setIncomeSourceId(parsed.incomeSourceId);
      labels.push('fuente');
    }
    if (parsed.date) {
      setDate(calendarKey(parsed.date));
      setDateError(null);
      labels.push('fecha');
    }
    if (parsed.description) {
      setDescription(parsed.description);
    }
    setSavedMessage('');
    setQuickHint(labels.length > 0 ? `Detectado: ${labels.join(', ')}. Revisa y guarda.` : 'No se detectó un monto; completa los campos abajo.');
  };

  const voice = useVoiceInput((transcript, isFinal) => {
    setQuickPhrase(transcript);
    if (isFinal) applyNaturalPhrase(transcript);
  });

  const clearReceipt = () => {
    if (receiptPreviewUrlRef.current && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(receiptPreviewUrlRef.current);
    }
    receiptPreviewUrlRef.current = null;
    setReceiptPreviewUrl(null);
    setReceiptStatus('idle');
    setReceiptProgress(0);
    setReceiptMessage(null);
    if (receiptInputRef.current) receiptInputRef.current.value = '';
  };

  useEffect(() => () => {
    if (receiptPreviewUrlRef.current && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(receiptPreviewUrlRef.current);
      receiptPreviewUrlRef.current = null;
    }
  }, []);

  const handleReceiptFile = async (file: File) => {
    try {
      validateReceiptFile(file);
    } catch (err) {
      setReceiptStatus('error');
      setReceiptMessage(err instanceof Error ? err.message : 'No se pudo cargar la imagen.');
      return;
    }

    if (receiptPreviewUrlRef.current && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(receiptPreviewUrlRef.current);
    }
    const nextPreview = typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : null;
    receiptPreviewUrlRef.current = nextPreview;
    setReceiptPreviewUrl(nextPreview);
    setReceiptStatus('scanning');
    setReceiptProgress(0);
    setReceiptMessage('Leyendo captura en tu dispositivo...');
    setSavedMessage('');

    try {
      const rawText = await extractTextFromReceiptImage(file, setReceiptProgress);
      const parsed = parseReceiptOcrText(rawText, new Date());
      const labels: string[] = [];

      if (parsed.type !== type) {
        if (onSwitchType) onSwitchType(parsed.type);
        else if (!typeProp) setInternalType(parsed.type);
      }
      if (parsed.amountCents !== undefined) {
        setAmount(centsToAmountInput(parsed.amountCents));
        setAmountError(null);
        labels.push('monto');
      }
      if (parsed.date) {
        setDate(calendarKey(parsed.date));
        setTime(timeKey(parsed.date));
        setDateError(null);
        labels.push('fecha');
      }
      if (parsed.description) {
        setDescription(parsed.description);
        labels.push('concepto');
      }

      const hintPhrase = [parsed.accountHint, parsed.description].filter(Boolean).join(' ');
      if (hintPhrase) {
        const matched = parseNaturalMovement(hintPhrase, {
          now: new Date(),
          accounts,
          expenseCategories: allExpenseCategories,
          incomeSources,
        });
        if (matched.accountId) {
          setAccountId(matched.accountId);
          labels.push('cuenta');
        }
        if (parsed.type === 'EXPENSE' && matched.expenseCategoryId) {
          const cat = allExpenseCategories.find(c => c.id === matched.expenseCategoryId);
          if (cat) {
            setExpenseCategoryId(cat.id);
            setDistCategoryId(cat.distribution_category_id);
            setExpenseSubcategoryId('');
            labels.push('categoría');
          }
        }
      }

      if (parsed.amountCents !== undefined) {
        setReceiptStatus('done');
        setReceiptMessage(`Detectado desde captura: ${labels.join(', ')}. Revisa y guarda.`);
      } else {
        setReceiptStatus('fallback');
        setReceiptMessage('No pudimos detectar el monto exacto. Revisa tu captura arriba y complétalo abajo.');
      }
    } catch {
      setReceiptStatus('fallback');
      setReceiptMessage('No pudimos leer el texto automáticamente (puede que estés sin conexión). Revisa tu captura arriba y completa los datos abajo.');
    }
  };

  useEffect(() => {
    if (!sharedReceiptPending || editing || !dataLoaded || sharedReceiptConsumedRef.current) return;
    sharedReceiptConsumedRef.current = true;
    void consumeSharedReceiptFromInbox().then(file => {
      if (file) void handleReceiptFile(file);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sharedReceiptPending, editing, dataLoaded]);

  const resetForNext = (message = 'Registro guardado') => {
    setAmount('');
    setDescription('');
    setQuickPhrase('');
    setQuickHint(null);
    clearReceipt();
    setExpenseSubcategoryId('');
    setSavingsGoalId('');
    setIsRecurring(false);
    setIsAdjustment(false);
    setShareOn(false);
    setActiveLinks(undefined);
    setFormError(null);
    setAmountError(null);
    setDateError(null);
    setAdjustmentError(null);
    setSavedMessage(message);
    amountRef.current?.focus();
  };

  const save = async (andNew: boolean) => {
    if (submitting.current) return;
    setFormError(null);
    setDateError(null);

    let amountInCents: number;
    try {
      amountInCents = parseMoney(amount);
      validateMovementAmount(amountInCents);
    } catch (err) {
      if (err instanceof DomainError) {
        setAmountError(err.message);
      }
      return;
    }
    setAmountError(null);

    let currencyFields: { currency?: 'USD'; exchange_rate_milli?: number; base_amount_cents?: number } = {};
    if (activeCurrency === 'USD') {
      try {
        const rateMilli = parseExchangeRateMilli(exchangeRateInput);
        currencyFields = {
          currency: 'USD',
          exchange_rate_milli: rateMilli,
          base_amount_cents: convertUsdCentsToPenCents(amountInCents, rateMilli),
        };
        setExchangeRateError(null);
      } catch (err) {
        if (err instanceof DomainError) setExchangeRateError(err.message);
        return;
      }
    } else {
      setExchangeRateError(null);
    }

    let when: Date;
    try {
      parseCalendarDate(date);
      when = combineDateAndTime(date, time);
    } catch (err) {
      if (err instanceof DomainError) {
        setDateError(err.message);
        if (hasAdvancedFieldError([true])) setAdvancedOpen(true);
      }
      return;
    }

    const distributionCategoryId = !isAdjustment && type === 'EXPENSE' ? distCategoryId : undefined;
    const expenseCategoryIdToSave = !isAdjustment && type === 'EXPENSE' && expenseCategoryId ? expenseCategoryId : undefined;
    const expenseSubcategoryIdToSave = !isAdjustment && type === 'EXPENSE' && expenseSubcategoryId ? expenseSubcategoryId : undefined;

    try {
      validateBalanceAdjustment({
        is_adjustment: isAdjustment,
        description,
        distribution_category_id: distributionCategoryId,
        expense_category_id: expenseCategoryIdToSave,
        expense_subcategory_id: expenseSubcategoryIdToSave,
      });
    } catch (err) {
      if (err instanceof DomainError) {
        setAdjustmentError(err.message);
        if (hasAdvancedFieldError([isAdjustment])) setAdvancedOpen(true);
      }
      return;
    }
    setAdjustmentError(null);

    if (sharing) {
      onContinueShared?.({ spaceId: effectiveSpaceId, amount: centsToAmountInput(amountInCents) });
      return;
    }

    if (type !== 'TRANSFER') {
      try {
        validateMovementSelection({ type, isAdjustment, expenseCategoryId: expenseCategoryIdToSave, incomeSourceId });
      } catch (err) {
        if (err instanceof DomainError) setFormError(err.message);
        return;
      }
    }

    submitting.current = true;
    setIsSubmitting(true);

    try {
      const repo = new LocalMovementRepository();
      const recurrenceRuleId = movement?.recurrence_rule_id ?? activeLinks?.recurrence_rule_id;
      const recurrenceMonth = movement?.recurrence_month ?? activeLinks?.recurrence_month;

      await repo.save({
        id: movement?.id ?? '',
        user_id: userId,
        type,
        amount: amountInCents,
        ...currencyFields,
        date: when,
        description,
        distribution_category_id: distributionCategoryId,
        expense_category_id: expenseCategoryIdToSave,
        expense_subcategory_id: expenseSubcategoryIdToSave,
        income_source_id: !isAdjustment && type === 'INCOME' ? incomeSourceId || undefined : undefined,
        savings_goal_id: !isAdjustment && type === 'EXPENSE' && selectedBucket?.is_savings && savingsGoalId ? savingsGoalId : undefined,
        account_id: accountId || undefined,
        to_account_id: type === 'TRANSFER' ? movement?.to_account_id : undefined,
        is_recurring: type === 'TRANSFER' ? false : isRecurring,
        is_adjustment: type === 'TRANSFER' ? false : isAdjustment,
        ...(recurrenceRuleId ? { recurrence_rule_id: recurrenceRuleId } : {}),
        ...(recurrenceMonth ? { recurrence_month: recurrenceMonth } : {}),
      });

      if (andNew && !editing) {
        let feedback = 'Registro guardado';
        if (type === 'EXPENSE' && !isAdjustment) {
          try {
            const [cycleStart, cycleEnd] = calculateMonthlyCycle(when);
            const cycleMoves = await repo.getAllByCycle(userId, cycleStart, cycleEnd);
            const activeExpenses = cycleMoves.filter(m => !m.deleted_at && m.type === 'EXPENSE' && !m.is_adjustment);
            const cat = allExpenseCategories.find(c => c.id === expenseCategoryIdToSave);
            const bucket = distCategories.find(b => b.id === distributionCategoryId);
            const expectedIncome = incomeSources.reduce((sum, s) => sum + s.amount, 0);
            const bucketBudget = calculateBudgets(expectedIncome, distCategories).find(b => b.id === distributionCategoryId)?.budget ?? 0;
            const catSpent = activeExpenses
              .filter(m => m.expense_category_id === expenseCategoryIdToSave)
              .reduce((sum, m) => sum + effectiveBaseAmountCents(m), 0);
            const bucketSpent = activeExpenses
              .filter(m => m.distribution_category_id === distributionCategoryId)
              .reduce((sum, m) => sum + effectiveBaseAmountCents(m), 0);
            feedback = buildPostSaveInsight({
              savedAmountCents: currencyFields.base_amount_cents ?? amountInCents,
              type,
              category: cat,
              bucket,
              categorySpentCents: catSpent,
              bucketSpentCents: bucketSpent,
              bucketBudgetCents: bucketBudget,
            });
          } catch {
            // Keep default feedback if cycle insight read fails.
          }
        }
        resetForNext(feedback);
        onSavedAndNew?.();
      } else {
        onComplete();
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo guardar el movimiento.');
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void save(false);
  };

  const showTypeSwitch = !typeProp && type !== 'TRANSFER';
  const primaryLabel = editing ? 'Guardar' : sharing ? 'Continuar a gasto compartido' : 'Guardar registro';
  const usable = usableAccounts(accounts, accountId);
  const categoryError = Boolean(formError) && type === 'EXPENSE' && !isAdjustment && !expenseCategoryId;
  const categoryListIsLong = isLongCategoryList(allExpenseCategories.length);
  const typeBadge =
    type === 'EXPENSE' ? <Badge variant="negative">Gasto</Badge>
      : type === 'INCOME' ? <Badge variant="positive">Ingreso</Badge>
        : <Badge>Transferencia</Badge>;

  return (
    <div className="w-full">
      {editing && <h2 className="mb-4 font-heading text-headline-sm text-foreground">Editar movimiento</h2>}
      <form onSubmit={handleSubmit} data-testid="movement-form" className="space-y-4">
        {showTypeSwitch && (
          <Segmented
            ariaLabel="Tipo de movimiento"
            fullWidth
            value={type}
            onValueChange={value => setInternalType(value as MovementType)}
            options={TYPE_OPTIONS}
          />
        )}

        {!editing && type !== 'TRANSFER' && (
          <div className="space-y-2 rounded-2xl bg-surface-2/60 p-3" data-testid="natural-entry-bar">
            <label htmlFor="quick-natural-phrase" className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Sparkles className="size-3.5 text-success" aria-hidden="true" />
              Entrada rápida offline
            </label>
            <div className="flex items-center gap-2">
              <Input
                id="quick-natural-phrase"
                type="text"
                placeholder={type === 'INCOME' ? 'Ej. 150 trabajo extra yape' : 'Ej. 25 almuerzo yape'}
                value={quickPhrase}
                onChange={e => setQuickPhrase(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    applyNaturalPhrase(quickPhrase);
                  }
                }}
                className="min-w-0 flex-1 bg-card"
              />
              {voice.supported && (
                <Button
                  type="button"
                  variant={voice.listening ? 'destructive' : 'outline'}
                  size="icon"
                  aria-label={voice.listening ? 'Detener dictado por voz' : 'Dictar por voz'}
                  aria-pressed={voice.listening}
                  onClick={() => (voice.listening ? voice.stop() : voice.start())}
                >
                  {voice.listening ? <MicOff className="size-4" aria-hidden="true" /> : <Mic className="size-4" aria-hidden="true" />}
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!quickPhrase.trim()}
                onClick={() => applyNaturalPhrase(quickPhrase)}
              >
                Aplicar
              </Button>
            </div>
            {quickHint && <p role="status" className="text-xs text-muted-foreground">{quickHint}</p>}
            {voice.error && <p role="alert" className="text-xs text-destructive">{voice.error}</p>}
            <input
              ref={receiptInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Seleccionar captura o boleta"
              className="sr-only"
              onChange={e => {
                const file = e.target.files?.[0];
                if (file) void handleReceiptFile(file);
              }}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={receiptStatus === 'scanning'}
                onClick={() => receiptInputRef.current?.click()}
                className="min-h-11 px-2.5 text-xs text-muted-foreground hover:text-foreground"
              >
                {receiptStatus === 'scanning' ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Camera className="size-3.5" aria-hidden="true" />
                )}
                {receiptStatus === 'scanning'
                  ? `Leyendo captura${receiptProgress > 0 ? ` (${receiptProgress}%)` : '...'}`
                  : 'Leer captura / boleta'}
              </Button>
              {receiptPreviewUrl && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={clearReceipt}
                  className="min-h-11 px-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden="true" />
                  Quitar captura
                </Button>
              )}
            </div>
            {receiptPreviewUrl && (
              <div className="flex items-start gap-3 rounded-xl border border-border/60 bg-card p-2.5" data-testid="receipt-preview">
                <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-border/50">
                  {(!receiptImgLoaded || receiptStatus === 'scanning') && (
                    <Skeleton className="absolute inset-0 size-full rounded-lg" aria-hidden="true" />
                  )}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={receiptPreviewUrl}
                    alt="Vista previa del comprobante"
                    width={64}
                    height={80}
                    onLoad={() => setReceiptImgLoaded(true)}
                    className={cn(
                      'size-full object-cover transition-opacity duration-200',
                      receiptImgLoaded ? 'opacity-100' : 'opacity-0',
                    )}
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs font-medium text-foreground">Comprobante adjunto (solo en este dispositivo)</p>
                  {receiptMessage && (
                    <p
                      role={receiptStatus === 'error' ? 'alert' : 'status'}
                      className={cn('text-xs', receiptStatus === 'error' ? 'text-destructive' : 'text-muted-foreground')}
                    >
                      {receiptMessage}
                    </p>
                  )}
                </div>
              </div>
            )}
            {!receiptPreviewUrl && receiptMessage && (
              <p
                role={receiptStatus === 'error' ? 'alert' : 'status'}
                className={cn('text-xs', receiptStatus === 'error' ? 'text-destructive' : 'text-muted-foreground')}
              >
                {receiptMessage}
              </p>
            )}
          </div>
        )}

        <AmountHero
          value={amount}
          currency={activeCurrency}
          inputRef={amountRef}
          autoFocus={autoFocusAmount}
          badge={typeBadge}
          error={amountError}
          onChange={value => {
            setAmount(value);
            setSavedMessage('');
            if (amountError) setAmountError(null);
          }}
        />

        {activeCurrency === 'USD' && (
          <div className="space-y-2 rounded-2xl border border-border/70 bg-surface-2/60 p-3" data-testid="usd-conversion-preview">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground">
                {usdPreviewPenCents !== null
                  ? `Equivalente consolidado: ≈ ${formatMoney(usdPreviewPenCents)}`
                  : 'Cuenta en dólares (US$)'}
              </span>
              <div className="flex items-center gap-1.5">
                <label htmlFor="movement-exchange-rate" className="text-xs text-muted-foreground">
                  T.C. S/
                </label>
                <Input
                  id="movement-exchange-rate"
                  type="text"
                  inputMode="decimal"
                  aria-label="Tipo de cambio USD a PEN"
                  value={exchangeRateInput}
                  onChange={e => {
                    setExchangeRateInput(e.target.value.replace(/[^0-9.,]/g, ''));
                    if (exchangeRateError) setExchangeRateError(null);
                  }}
                  className="h-9 w-24 bg-card text-right text-xs tabular-nums"
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Este tipo de cambio se congela al guardar para no alterar meses anteriores.
            </p>
            {exchangeRateError && <p role="alert" className="text-xs text-destructive">{exchangeRateError}</p>}
          </div>
        )}

        {/* Essential fields */}
        <div className="space-y-4 rounded-2xl bg-card p-4 shadow-card">
          {dataLoaded && usable.length > 0 && (
            <div>
              <FieldLabel icon={Wallet} id={accountLabelId}>Cuenta de pago</FieldLabel>
              <AccountChips labelId={accountLabelId} name="payment-account" accounts={usable} value={accountId} onChange={setAccountId} />
            </div>
          )}

          {type === 'INCOME' && !isAdjustment && (
            <div>
              <FieldLabel htmlFor="income-source" hint="Opcional">Fuente de ingreso</FieldLabel>
              <Select
                value={incomeSourceId || NO_INCOME_SOURCE_VALUE}
                onValueChange={value => {
                  setIncomeSourceId(!value || value === NO_INCOME_SOURCE_VALUE ? '' : value);
                  setFormError(null);
                }}
              >
                <SelectTrigger id="income-source" className="w-full"><SelectValue placeholder="Sin fuente (ingreso puntual)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_INCOME_SOURCE_VALUE}>Sin fuente (ingreso puntual)</SelectItem>
                  {incomeSources.map(source => <SelectItem key={source.id} value={source.id}>{source.name}</SelectItem>)}
                </SelectContent>
              </Select>
              {dataLoaded && incomeSources.length === 0 && (
                <p className="mt-1 text-body-sm text-muted-foreground">
                  Puedes guardar ingresos puntuales sin fuente o configurar fuentes recurrentes en Ajustes.
                </p>
              )}
            </div>
          )}

          {type === 'EXPENSE' && !isAdjustment && (
            <div>
              <FieldLabel icon={PieChart} id={categoryLabelId}>Categoría y regla 50/30/20</FieldLabel>
              {dataLoaded ? (
                allExpenseCategories.length === 0 ? (
                  <p className="text-body-md text-muted-foreground">
                    Todavía no tienes categorías de gasto con subcategorías. Agrégalas desde Ajustes.
                  </p>
                ) : (
                  <div
                    role="radiogroup"
                    aria-labelledby={categoryLabelId}
                    className={cn('grid gap-2', categoryListIsLong && 'max-h-80 overflow-y-auto pr-1')}
                  >
                    {allExpenseCategories.map(category => {
                      const checked = category.id === expenseCategoryId;
                      const Icon = categoryIcon(category.name);
                      const bucket = distCategories.find(b => b.id === category.distribution_category_id);
                      return (
                        <div
                          key={category.id}
                          className={cn(
                            'rounded-2xl border transition-colors',
                            checked ? 'border-primary/40 bg-surface-2' : 'border-transparent bg-surface-2/40 hover:bg-surface-2'
                          )}
                        >
                          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl p-2.5 has-[:focus-visible]:shadow-focus">
                            <input
                              type="radio"
                              name="expense-category"
                              className="sr-only"
                              checked={checked}
                              onChange={() => handleSelectCategory(category)}
                            />
                            <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full', checked ? 'bg-primary/15 text-primary' : 'bg-card text-muted-foreground')}>
                              <Icon className="size-[18px]" aria-hidden="true" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-body-md font-medium text-foreground">{category.name}</span>
                              <span className="block truncate text-body-sm text-muted-foreground">{bucketLabel(bucket)}</span>
                            </span>
                            {checked && (
                              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground" aria-hidden="true">
                                <Check className="size-3.5" strokeWidth={3} />
                              </span>
                            )}
                          </label>
                          {checked && subcategories.length > 0 && (
                            <div className="border-t border-border/50 px-3 pt-2.5 pb-3" data-testid="inline-subcategories">
                              <div className="mb-2 flex items-center justify-between gap-2">
                                <span id={subcategoryLabelId} className="text-label-xs text-muted-foreground">Subcategoría</span>
                                <span className="text-label-xs text-muted-foreground">Opcional</span>
                              </div>
                              <div role="group" aria-labelledby={subcategoryLabelId} className="flex flex-wrap gap-1.5">
                                {subcategories.map(sub => {
                                  const selected = sub.id === expenseSubcategoryId;
                                  return (
                                    <button
                                      key={sub.id}
                                      type="button"
                                      aria-pressed={selected}
                                      onClick={() => setExpenseSubcategoryId(selected ? '' : sub.id)}
                                      className={cn(
                                        'min-h-11 rounded-full border px-3 text-body-sm outline-none transition-colors focus-visible:shadow-focus',
                                        selected
                                          ? 'border-primary/50 bg-primary/15 font-medium text-primary-ink shadow-sm'
                                          : 'border-border/60 bg-card text-muted-foreground hover:border-border hover:text-foreground'
                                      )}
                                    >
                                      {sub.name}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )
              ) : (
                <Skeleton className="h-16 w-full rounded-2xl" />
              )}
              {categoryError && <p role="alert" className="mt-1 text-body-md text-destructive">{formError}</p>}
            </div>
          )}

          <div>
            <FieldLabel icon={PencilLine} htmlFor="description" hint={isAdjustment ? 'Requerido' : 'Opcional'}>
              {isAdjustment ? 'Motivo del ajuste' : 'Concepto / descripción'}
            </FieldLabel>
            <Input
              type="text"
              id="description"
              aria-invalid={adjustmentError ? true : undefined}
              placeholder={isAdjustment ? 'Ej. Reembolso extraordinario' : type === 'INCOME' ? 'Ej. Regalo, trabajo extra...' : 'Ej. Almuerzo, taxi...'}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setSavedMessage('');
                if (adjustmentError) setAdjustmentError(null);
              }}
            />
            {adjustmentError && <p role="alert" className="mt-1 text-body-md text-destructive">{adjustmentError}</p>}
          </div>
        </div>

        {/* Advanced options collapsed by default */}
        <CollapsibleSection
          variant="inline"
          title={moreOptionsLabel}
          open={advancedOpen}
          onOpenChange={setAdvancedOpen}
          testId="movement-more-options"
        >
          <div className="space-y-4">
            <div>
              <FieldLabel icon={CalendarDays}>Fecha y hora</FieldLabel>
              <DateTimeRow date={date} time={time} onDateChange={(v) => { setDate(v); setDateError(null); }} onTimeChange={(v) => { setTime(v); setDateError(null); }} />
              {dateError && <p role="alert" className="mt-1 text-body-md text-destructive">{dateError}</p>}
            </div>

            {canShare && (
              <div className="rounded-2xl bg-card p-3">
                <div className="flex items-center gap-3">
                  <Users className="size-5 shrink-0 text-primary" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p id={shareLabelId} className="text-body-md font-medium text-foreground">¿Afecta al espacio compartido?</p>
                    <p id={shareHelpId} className="text-body-sm text-muted-foreground">Divide este registro con tu pareja o conviviente.</p>
                  </div>
                  <Switch
                    checked={shareOn}
                    onCheckedChange={setShareOn}
                    aria-labelledby={shareLabelId}
                    aria-describedby={shareHelpId}
                  />
                </div>
                {shareOn && sharedSpaces.length > 1 && (
                  <div className="mt-3">
                    <FieldLabel htmlFor="shared-space-select">Espacio compartido</FieldLabel>
                    <Select value={effectiveSpaceId} onValueChange={value => setShareSpaceId(value ?? '')}>
                      <SelectTrigger id="shared-space-select" className="w-full"><SelectValue placeholder="Seleccionar espacio" /></SelectTrigger>
                      <SelectContent>
                        {sharedSpaces.map(space => <SelectItem key={space.id} value={space.id}>{space.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            )}

            {showSavingsGoal && dataLoaded && (
              <div>
                <FieldLabel htmlFor="savingsGoal">Meta de ahorro (opcional)</FieldLabel>
                <Select value={savingsGoalId} onValueChange={(val) => setSavingsGoalId(val === 'unassigned' ? '' : val || '')}>
                  <SelectTrigger id="savingsGoal" className="w-full">
                    <SelectValue placeholder="— Sin asignar —" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned">— Sin asignar —</SelectItem>
                    {savingsGoals.map(g => (
                      <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="flex min-h-11 items-center gap-3">
              <input
                id="isRecurring"
                type="checkbox"
                className="size-4 rounded border-input accent-primary"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
              />
              <Label htmlFor="isRecurring" className="min-h-11 flex-1 cursor-pointer leading-snug">
                {type === 'INCOME' ? 'Es un ingreso fijo (recurrente cada mes)' : 'Es un gasto fijo (recurrente cada mes)'}
              </Label>
            </div>

            <div className="flex min-h-11 items-center gap-3">
              <input
                id="isAdjustment"
                type="checkbox"
                className="size-4 rounded border-input accent-primary"
                checked={isAdjustment}
                onChange={(e) => {
                  setIsAdjustment(e.target.checked);
                  setAdjustmentError(null);
                }}
              />
              <Label htmlFor="isAdjustment" className="min-h-11 flex-1 cursor-pointer leading-snug">
                Es un ajuste de balance
              </Label>
            </div>
          </div>
        </CollapsibleSection>

        {formError && !categoryError && (
          <p role="alert" className="text-body-md text-destructive">{formError}</p>
        )}

        <div className="sticky -bottom-4 z-10 -mx-4 -mb-4 space-y-1 border-t border-border/60 bg-popover px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <p role="status" aria-live="polite" className={cn('min-h-5 text-center text-body-md text-success', !savedMessage && 'sr-only')}>
            {savedMessage}
          </p>
          <div className={cn(editing && 'flex gap-3')}>
            {editing && (
              <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting} className="flex-1">
                Cancelar
              </Button>
            )}
            <Button type="submit" size="lg" disabled={isSubmitting} className={cn(editing ? 'flex-1' : 'w-full')}>
              {isSubmitting ? <Loader2 className="animate-spin" /> : !editing && <CheckCircle2 />}
              {primaryLabel}
            </Button>
          </div>
          {!editing && onSavedAndNew && !sharing && (
            <Button type="button" variant="ghost" disabled={isSubmitting} onClick={() => void save(true)} className="w-full text-muted-foreground">
              Guardar y registrar otro
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
