import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { adjustUserCreditsThunk } from '@/features/users/usersApi'
import {
  Sparkles,
  FileText,
  CalendarRange,
  Plus,
  Minus,
  Equal,
  ArrowRight,
  Loader2,
  CheckCircle2,
} from 'lucide-react'
import { toast } from 'sonner'

const ADD_DEDUCT_PRESETS = [1, 2, 5, 10]
const SET_PRESETS = [0, 1, 2, 5, 10]

const CREDIT_TYPE_CONFIG = {
  questions: {
    id: 'questions',
    label: 'Question Credits',
    shortLabel: 'Questions',
    singular: 'Question Credit',
    subtitle: 'AI Chat Consultations',
    dbField: 'credit_balance',
    icon: Sparkles,
    iconColor: 'text-primary',
    activeCard: 'border-primary bg-primary/10 ring-1 ring-primary/30 shadow-xs',
    previewBox: 'border-primary/30 bg-primary/5',
    previewBadge: 'bg-primary/20 text-primary',
    placeholder:
      'e.g. Compensation for chat disconnect, promotional question grant',
  },
  reports: {
    id: 'reports',
    label: 'Report Credits',
    shortLabel: 'Reports',
    singular: 'Report Credit',
    subtitle: 'Kundli & Deep Reports',
    dbField: 'report_credits',
    icon: FileText,
    iconColor: 'text-sky-500',
    activeCard:
      'border-sky-500 bg-sky-500/10 ring-1 ring-sky-500/30 shadow-xs',
    previewBox: 'border-sky-500/30 bg-sky-500/5',
    previewBadge: 'bg-sky-500/20 text-sky-600 dark:text-sky-400',
    placeholder:
      'e.g. Manual Kundli report pack grant, support credit adjustment',
  },
  yearly_forecast: {
    id: 'yearly_forecast',
    label: 'Yearly Forecast Credits',
    shortLabel: 'Yearly Forecast',
    singular: 'Yearly Forecast Credit',
    subtitle: 'Personalized 1-Year Forecast',
    dbField: 'yearly_forecast_credits',
    icon: CalendarRange,
    iconColor: 'text-amber-500',
    activeCard:
      'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/30 shadow-xs',
    previewBox: 'border-amber-500/30 bg-amber-500/5',
    previewBadge: 'bg-amber-500/20 text-amber-600 dark:text-amber-400',
    placeholder:
      'e.g. Promotional yearly forecast grant, support compensation',
  },
}

const CREDIT_TYPE_LIST = [
  CREDIT_TYPE_CONFIG.questions,
  CREDIT_TYPE_CONFIG.reports,
  CREDIT_TYPE_CONFIG.yearly_forecast,
]

function AdjustCreditsForm({ user, initialCreditType = 'questions', onClose }) {
  const dispatch = useDispatch()
  const { adjustingCredits } = useSelector((state) => state.users)

  const [creditType, setCreditType] = useState(
    CREDIT_TYPE_CONFIG[initialCreditType] ? initialCreditType : 'questions'
  )
  const [action, setAction] = useState('add') // 'add' | 'deduct' | 'set'
  const [amount, setAmount] = useState('1')
  const [reason, setReason] = useState('')

  const config = CREDIT_TYPE_CONFIG[creditType] || CREDIT_TYPE_CONFIG.questions
  const ActiveIcon = config.icon

  const balances = {
    questions: Number(user.credit_balance ?? 0),
    reports: Number(user.report_credits ?? 0),
    yearly_forecast: Number(user.yearly_forecast_credits ?? 0),
  }

  const currentVal = balances[creditType] ?? 0
  const rawParsed = parseInt(amount, 10)
  const minAllowed = action === 'set' ? 0 : 1
  const parsedAmount = isNaN(rawParsed) ? 0 : Math.max(0, rawParsed)

  let calculatedNewVal = currentVal
  if (action === 'add') {
    calculatedNewVal = currentVal + parsedAmount
  } else if (action === 'deduct') {
    calculatedNewVal = Math.max(0, currentVal - parsedAmount)
  } else if (action === 'set') {
    calculatedNewVal = parsedAmount
  }

  const handleActionChange = (nextAction) => {
    setAction(nextAction)
    if (nextAction === 'set') {
      setAmount(String(currentVal))
    } else if (parsedAmount < 1) {
      setAmount('1')
    }
  }

  const handleCreditTypeChange = (nextType) => {
    setCreditType(nextType)
    if (action === 'set') {
      setAmount(String(balances[nextType] ?? 0))
    }
  }

  const getAmountLabel = () => {
    if (action === 'add') return `${config.label} to Add (+)`
    if (action === 'deduct') return `${config.label} to Deduct (-)`
    return `New ${config.label} Balance (=)`
  }

  const getSubmitButtonLabel = () => {
    const unit = parsedAmount === 1 ? config.singular : config.label
    if (action === 'add') return `Add ${parsedAmount} ${unit}`
    if (action === 'deduct') return `Deduct ${parsedAmount} ${unit}`
    return `Set ${config.label} to ${parsedAmount}`
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (isNaN(rawParsed) || rawParsed < minAllowed) {
      toast.error(
        action === 'set'
          ? `${config.label} balance must be 0 or greater.`
          : `Please enter at least 1 ${config.singular.toLowerCase()} to ${action}.`
      )
      return
    }

    try {
      await dispatch(
        adjustUserCreditsThunk({
          id: user.id,
          credit_type: creditType,
          action,
          amount: parsedAmount,
          reason: reason.trim() || undefined,
        })
      ).unwrap()

      toast.success(
        `${config.label} updated from ${currentVal} to ${calculatedNewVal} for ${user.email}.`
      )
      onClose()
    } catch (err) {
      toast.error(err || `Failed to adjust ${config.label.toLowerCase()}.`)
    }
  }

  const presets = action === 'set' ? SET_PRESETS : ADD_DEDUCT_PRESETS
  const unchangedSummary = CREDIT_TYPE_LIST.filter((c) => c.id !== creditType)
    .map((c) => `${c.shortLabel} (${balances[c.id]})`)
    .join(' and ')

  return (
    <form onSubmit={handleSubmit}>
      {/* Fixed Header */}
      <DialogHeader className="border-b border-border/60 bg-muted/20 px-5 py-3.5 pr-14">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <DialogTitle className="text-base font-semibold tracking-tight text-foreground flex items-center gap-2">
              <ActiveIcon className={`size-4 ${config.iconColor}`} />
              <span>Manage {config.label}</span>
            </DialogTitle>
            <DialogDescription className="mt-0.5 text-xs text-muted-foreground">
              Adjust <strong>Questions</strong>, <strong>Reports</strong>, or{' '}
              <strong>Yearly Forecast</strong> credits for this customer.
            </DialogDescription>
          </div>
          <Badge variant="outline" className="border-border text-xs font-mono">
            {user.email}
          </Badge>
        </div>
      </DialogHeader>

      {/* Scrollable Body */}
      <div className="max-h-[calc(92vh-7.5rem)] space-y-3.5 overflow-y-auto px-5 py-4 [scrollbar-width:thin]">
        {/* Step 1: Interactive Credit Type & Current Balance Cards */}
        <div className="space-y-1.5">
          <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            1. Choose Credit Type to Adjust
          </Label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {CREDIT_TYPE_LIST.map((item) => {
              const Icon = item.icon
              const isSelected = creditType === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleCreditTypeChange(item.id)}
                  className={`group relative flex flex-col items-start rounded-xl border p-3 text-left outline-none transition-all ${
                    isSelected
                      ? item.activeCard
                      : 'border-border/70 bg-card hover:bg-muted/40'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground truncate">
                      <Icon className={`size-3.5 shrink-0 ${item.iconColor}`} />
                      <span className="truncate">{item.shortLabel}</span>
                    </span>
                    {isSelected && (
                      <CheckCircle2
                        className={`size-3.5 shrink-0 ${item.iconColor}`}
                      />
                    )}
                  </div>
                  <span className="mt-0.5 text-[10px] text-muted-foreground truncate w-full">
                    {item.subtitle}
                  </span>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="font-mono text-lg font-bold text-foreground">
                      {balances[item.id]}
                    </span>
                    <span className="font-mono text-[9px] text-muted-foreground truncate">
                      {item.dbField}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Step 2: Action Selector */}
        <div className="space-y-1.5">
          <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            2. Select Adjustment Action
          </Label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleActionChange('add')}
              className={`flex items-center justify-center gap-1.5 rounded-xl border p-2 text-xs font-medium outline-none transition-all ${
                action === 'add'
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold ring-1 ring-emerald-500/30'
                  : 'border-border/70 bg-card text-muted-foreground hover:bg-muted/40'
              }`}
            >
              <Plus className="size-3.5" />
              <span>Add (+)</span>
            </button>

            <button
              type="button"
              onClick={() => handleActionChange('deduct')}
              className={`flex items-center justify-center gap-1.5 rounded-xl border p-2 text-xs font-medium outline-none transition-all ${
                action === 'deduct'
                  ? 'border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400 font-semibold ring-1 ring-rose-500/30'
                  : 'border-border/70 bg-card text-muted-foreground hover:bg-muted/40'
              }`}
            >
              <Minus className="size-3.5" />
              <span>Deduct (-)</span>
            </button>

            <button
              type="button"
              onClick={() => handleActionChange('set')}
              className={`flex items-center justify-center gap-1.5 rounded-xl border p-2 text-xs font-medium outline-none transition-all ${
                action === 'set'
                  ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold ring-1 ring-blue-500/30'
                  : 'border-border/70 bg-card text-muted-foreground hover:bg-muted/40'
              }`}
            >
              <Equal className="size-3.5" />
              <span>Set Exact (=)</span>
            </button>
          </div>
        </div>

        {/* Step 3: Amount Input & Quick Presets */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="credit-amount" className="text-xs font-semibold">
              {getAmountLabel()}
            </Label>
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-muted-foreground mr-1">
                Quick:
              </span>
              {presets.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmount(String(val))}
                  className={`rounded-md border px-2 py-0.5 font-mono text-[11px] outline-none transition-colors ${
                    parsedAmount === val
                      ? 'border-primary bg-primary/15 text-primary font-bold'
                      : 'border-border/60 bg-muted/30 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {action === 'add'
                    ? `+${val}`
                    : action === 'deduct'
                    ? `-${val}`
                    : val}
                </button>
              ))}
            </div>
          </div>
          <Input
            id="credit-amount"
            type="number"
            min={minAllowed}
            step="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            disabled={adjustingCredits}
            autoFocus
            className="text-sm font-mono font-semibold"
          />
        </div>

        {/* Reason Input */}
        <div className="space-y-1.5">
          <Label htmlFor="credit-reason" className="text-xs font-semibold">
            Reason / Internal Audit Note (Optional)
          </Label>
          <Input
            id="credit-reason"
            type="text"
            placeholder={config.placeholder}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={adjustingCredits}
            className="text-xs"
          />
        </div>

        {/* Explicit Live Calculation Preview Banner */}
        <div className={`rounded-xl border p-3 text-xs space-y-1 ${config.previewBox}`}>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-semibold text-foreground flex items-center gap-1.5">
              <ActiveIcon className={`size-3.5 ${config.iconColor}`} />
              <span>{config.label} Preview</span>
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {config.dbField}
              </code>
            </span>

            <div className="flex items-center gap-2 font-mono">
              <span className="text-muted-foreground">{currentVal}</span>
              <span className="font-bold text-foreground">
                {action === 'add'
                  ? `+${parsedAmount}`
                  : action === 'deduct'
                  ? `-${parsedAmount}`
                  : '→'}
              </span>
              <ArrowRight className="size-3 text-muted-foreground" />
              <span className={`rounded-md px-2 py-0.5 text-sm font-bold ${config.previewBadge}`}>
                {calculatedNewVal}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground">
            {unchangedSummary} will remain unchanged.
          </p>
        </div>
      </div>

      {/* Fixed Footer */}
      <div className="flex items-center justify-end gap-2 border-t border-border/60 bg-muted/20 px-5 py-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onClose}
          disabled={adjustingCredits}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={adjustingCredits || rawParsed < minAllowed || isNaN(rawParsed)}
          className="gap-1.5"
        >
          {adjustingCredits ? (
            <>
              <Loader2 className="size-3.5 animate-spin" />
              <span>Updating {config.shortLabel}...</span>
            </>
          ) : (
            <>
              <ActiveIcon className="size-3.5" />
              <span>{getSubmitButtonLabel()}</span>
            </>
          )}
        </Button>
      </div>
    </form>
  )
}

export function AdjustCreditsModal({
  open,
  onOpenChange,
  user,
  initialCreditType = 'questions',
}) {
  if (!user) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full max-w-xl sm:max-w-xl gap-0 overflow-hidden p-0 sm:rounded-2xl">
        {open && (
          <AdjustCreditsForm
            key={`${user.id}-${initialCreditType}`}
            user={user}
            initialCreditType={initialCreditType}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
