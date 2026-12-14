import { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import {
  createCreditPackThunk,
  updateCreditPackThunk,
} from '@/features/creditPacks/creditPacksApi'
import { clearCreditPacksError } from '@/features/creditPacks/creditPacksSlice'
import { fetchCouponsThunk } from '@/features/coupons/couponsApi'
import { PACK_TYPES, getPackTypeMeta } from '@/lib/constants'
import {
  Package,
  Sparkles,
  FileText,
  CalendarRange,
  Loader2,
  AlertCircle,
  Coins,
  Shield,
  ArrowUpDown,
  Tag,
  Percent,
} from 'lucide-react'
import { toast } from 'sonner'

const DEFAULT_PRICES_BY_TYPE = {
  questions: {
    INR: { basePrice: '1399' },
    USD: { basePrice: '14.99' },
  },
  report_pack: {
    INR: { basePrice: '2999' },
    USD: { basePrice: '29.99' },
  },
  yearly_forecast: {
    INR: { basePrice: '799' },
    USD: { basePrice: '9.99' },
  },
}

const CURRENCIES = [
  { code: 'INR', label: 'Indian Rupee', symbol: '₹', step: '1', min: '1' },
  { code: 'USD', label: 'US Dollar', symbol: '$', step: '0.01', min: '0.01' },
]

const TIERS = [
  { id: 'silver', label: 'Silver' },
  { id: 'gold', label: 'Gold' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'custom', label: 'Custom' },
]

const PACK_TYPE_ICONS = {
  questions: Sparkles,
  report_pack: FileText,
  yearly_forecast: CalendarRange,
}

function parsePrices(prices) {
  if (!prices) return {}
  if (typeof prices === 'object') return prices
  if (typeof prices === 'string') {
    try {
      return JSON.parse(prices)
    } catch {
      return {}
    }
  }
  return {}
}

function buildDerivedCode(packType, packName, creditCount) {
  const meta = getPackTypeMeta(packType)
  const slug = (packName || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  if (!slug) return ''
  const countPart = creditCount ? `_${creditCount}` : ''
  return `${meta.codePrefix}${slug}${countPart}`
}

export function CreditPackModal({
  open,
  onOpenChange,
  packToEdit = null,
  defaultPackType = 'questions',
}) {
  const dispatch = useDispatch()
  const { isSubmitting, error } = useSelector((state) => state.creditPacks)
  const { coupons } = useSelector((state) => state.coupons)

  const isEdit = Boolean(packToEdit)
  const initialType =
    packToEdit?.pack_type ||
    (defaultPackType && defaultPackType !== 'all'
      ? defaultPackType
      : 'questions')

  const [packType, setPackType] = useState(initialType)
  const [name, setName] = useState(packToEdit?.name || '')
  const [code, setCode] = useState(packToEdit?.code || '')
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(isEdit)
  const [title, setTitle] = useState(packToEdit?.title || '')
  const [tier, setTier] = useState(
    packToEdit?.tier?.toLowerCase() ||
      (initialType === 'questions' ? 'silver' : 'custom')
  )
  const [credits, setCredits] = useState(
    packToEdit?.credits !== undefined
      ? String(packToEdit.credits)
      : initialType === 'questions'
      ? '5'
      : '1'
  )
  const [sortOrder, setSortOrder] = useState(
    packToEdit?.sort_order !== undefined ? String(packToEdit.sort_order) : '1'
  )
  const [isActive, setIsActive] = useState(packToEdit?.is_active !== false)
  const [defaultCouponId, setDefaultCouponId] = useState(
    packToEdit?.default_coupon_id || ''
  )

  // Multi-Currency Base Prices: { INR: { basePrice: '' }, USD: { basePrice: '' } }
  const [prices, setPrices] = useState(() => {
    if (packToEdit) {
      const parsed = parsePrices(packToEdit.prices)
      return {
        INR: {
          basePrice:
            parsed.INR?.basePrice !== undefined
              ? String(parsed.INR.basePrice)
              : '',
        },
        USD: {
          basePrice:
            parsed.USD?.basePrice !== undefined
              ? String(parsed.USD.basePrice)
              : '',
        },
      }
    }
    return (
      DEFAULT_PRICES_BY_TYPE[initialType] || DEFAULT_PRICES_BY_TYPE.questions
    )
  })

  const [validationError, setValidationError] = useState('')

  useEffect(() => {
    if (open && coupons.length === 0) {
      dispatch(fetchCouponsThunk({ is_active: 'true' }))
    }
  }, [open, coupons.length, dispatch])

  const typeMeta = getPackTypeMeta(packType)

  const handlePackTypeChange = (nextType) => {
    setPackType(nextType)
    if (!isEdit) {
      if (!codeManuallyEdited && name.trim()) {
        setCode(buildDerivedCode(nextType, name, credits))
      }
      if (!name.trim()) {
        setPrices(
          DEFAULT_PRICES_BY_TYPE[nextType] || DEFAULT_PRICES_BY_TYPE.questions
        )
        setCredits(nextType === 'questions' ? '5' : '1')
        setTier(nextType === 'questions' ? 'silver' : 'custom')
      }
    }
  }

  const handlePriceChange = (currCode, value) => {
    setPrices((prev) => ({
      ...prev,
      [currCode]: {
        basePrice: value,
      },
    }))
  }

  const handleClose = () => {
    if (isSubmitting) return
    setValidationError('')
    dispatch(clearCreditPacksError())
    onOpenChange(false)
  }

  const selectedCoupon = coupons.find((c) => c.id === defaultCouponId)

  const livePreview = (() => {
    if (!selectedCoupon) return null
    const val = Number(selectedCoupon.discount_value) || 0
    const inrBase = parseFloat(prices.INR?.basePrice) || 0
    const usdBase = parseFloat(prices.USD?.basePrice) || 0

    let inrDiscount = 0
    let usdDiscount = 0

    if (selectedCoupon.discount_type === 'percentage') {
      inrDiscount = Math.round(inrBase * (val / 100) * 100) / 100
      usdDiscount = Math.round(usdBase * (val / 100) * 100) / 100
    } else if (selectedCoupon.discount_type === 'flat') {
      inrDiscount = Math.min(inrBase, val)
      if (usdBase > 0 && inrBase > 0) {
        const ratio = Math.min(1, val / inrBase)
        usdDiscount = Math.round(usdBase * ratio * 100) / 100
      } else {
        usdDiscount = Math.min(usdBase, val)
      }
    }

    return {
      couponCode: selectedCoupon.code,
      discountLabel:
        selectedCoupon.discount_type === 'percentage'
          ? `${val}% OFF`
          : `₹${val} OFF`,
      INR: {
        basePrice: inrBase,
        discountAmount: inrDiscount,
        effectivePrice: Math.max(
          0,
          Math.round((inrBase - inrDiscount) * 100) / 100
        ),
      },
      USD: {
        basePrice: usdBase,
        discountAmount: usdDiscount,
        effectivePrice: Math.max(
          0,
          Math.round((usdBase - usdDiscount) * 100) / 100
        ),
      },
    }
  })()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setValidationError('')

    const cleanName = name.trim()
    if (!cleanName) {
      setValidationError('Pack name is required.')
      return
    }

    const numCredits = parseInt(credits, 10)
    if (isNaN(numCredits) || numCredits <= 0) {
      setValidationError('Credits must be a positive integer greater than 0.')
      return
    }

    const formattedPrices = {}
    for (const curr of CURRENCIES) {
      const base = parseFloat(prices[curr.code]?.basePrice)

      if (isNaN(base) || base <= 0) {
        setValidationError(`Base price for ${curr.code} must be greater than 0.`)
        return
      }

      formattedPrices[curr.code] = {
        basePrice: base,
      }
    }

    const creditUnit =
      numCredits === 1 ? typeMeta.creditSingular : typeMeta.creditLabel

    const payload = {
      pack_type: packType,
      name: cleanName,
      credits: numCredits,
      tier,
      sort_order: parseInt(sortOrder, 10) || 1,
      is_active: isActive,
      prices: formattedPrices,
      default_coupon_id: defaultCouponId || null,
      title: title.trim() || `${cleanName} (${numCredits} ${creditUnit})`,
    }

    if (code.trim()) {
      payload.code = code.trim().toLowerCase().replace(/\s+/g, '_')
    }

    let result
    if (isEdit) {
      result = await dispatch(
        updateCreditPackThunk({ id: packToEdit.id, packData: payload })
      )
      if (updateCreditPackThunk.fulfilled.match(result)) {
        toast.success(`Credit pack "${cleanName}" updated successfully!`)
        handleClose()
      } else {
        toast.error(result.payload || 'Failed to update credit pack.')
      }
    } else {
      result = await dispatch(createCreditPackThunk(payload))
      if (createCreditPackThunk.fulfilled.match(result)) {
        toast.success(`Credit pack "${cleanName}" created successfully!`)
        handleClose()
      } else {
        toast.error(result.payload || 'Failed to create credit pack.')
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl w-full max-h-[92vh] overflow-y-auto p-0 gap-0 border-border/60 shadow-2xl bg-card">
        {/* Header */}
        <div className="p-6 border-b border-border/40 bg-muted/20">
          <DialogHeader className="gap-1.5">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-semibold border border-primary/20">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold tracking-tight text-foreground">
                  {isEdit ? 'Edit Credit Pack' : 'Create Credit Pack'}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Configure pack category, credit allocation, base pricing, and auto-applied offer coupon.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {(validationError || error) && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{validationError || error}</span>
            </div>
          )}

          {/* Pack Type Selector */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Pack Category *
            </Label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {PACK_TYPES.map((pt) => {
                const Icon = PACK_TYPE_ICONS[pt.id] || Package
                const isSelected = packType === pt.id
                return (
                  <button
                    type="button"
                    key={pt.id}
                    onClick={() => handlePackTypeChange(pt.id)}
                    className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all ${
                      isSelected
                        ? 'border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary'
                        : 'border-border/60 bg-background/50 hover:bg-muted/40 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Icon className="w-4 h-4" />
                      {isSelected && (
                        <span className="w-2 h-2 rounded-full bg-primary" />
                      )}
                    </div>
                    <span className="text-xs font-semibold text-foreground">
                      {pt.label}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Grants {pt.creditLabel}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Basic Info: Name, Credits, Tier, Sort Order */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="pack-name"
                  className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Pack Name *
                </Label>
                <Input
                  id="pack-name"
                  value={name}
                  onChange={(e) => {
                    const nextName = e.target.value
                    setName(nextName)
                    if (!isEdit && !codeManuallyEdited) {
                      setCode(buildDerivedCode(packType, nextName, credits))
                    }
                  }}
                  placeholder={
                    packType === 'questions'
                      ? 'e.g. Gold'
                      : packType === 'report_pack'
                      ? 'e.g. Artha Sutram Bundle'
                      : 'e.g. Yearly Forecast'
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="pack-credits"
                  className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5"
                >
                  <Coins className="w-3.5 h-3.5 text-primary" />
                  {typeMeta.creditLabel} Granted *
                </Label>
                <Input
                  id="pack-credits"
                  type="number"
                  min="1"
                  step="1"
                  value={credits}
                  onChange={(e) => {
                    const nextCredits = e.target.value
                    setCredits(nextCredits)
                    if (!isEdit && !codeManuallyEdited && name.trim()) {
                      setCode(buildDerivedCode(packType, name, nextCredits))
                    }
                  }}
                  placeholder="e.g. 5"
                  className="font-mono font-semibold"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Tier Selection */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-primary" />
                  Tier Access *
                </Label>
                <div className="grid grid-cols-4 gap-1.5">
                  {TIERS.map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => setTier(t.id)}
                      className={`py-2 px-1 text-center rounded-lg text-xs font-medium border transition-all ${
                        tier === t.id
                          ? 'border-primary bg-primary/10 text-primary font-semibold ring-1 ring-primary'
                          : 'border-border/60 hover:bg-muted/40 text-muted-foreground'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sort Order */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="sort-order"
                  className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 text-primary" />
                  Display Sort Order
                </Label>
                <Input
                  id="sort-order"
                  type="number"
                  min="0"
                  step="1"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  placeholder="1"
                  className="font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="pack-code"
                  className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Pack Code (Identifier)
                </Label>
                <Input
                  id="pack-code"
                  value={code}
                  onChange={(e) => {
                    setCodeManuallyEdited(true)
                    setCode(e.target.value)
                  }}
                  placeholder={
                    packType === 'questions'
                      ? 'e.g. pack_gold_12'
                      : packType === 'report_pack'
                      ? 'e.g. report_pack_2'
                      : 'e.g. yearly_forecast_1'
                  }
                  className="font-mono text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="pack-title"
                  className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Custom Display Title
                </Label>
                <Input
                  id="pack-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    packType === 'questions'
                      ? 'e.g. Gold Question Pack (12 Questions)'
                      : packType === 'report_pack'
                      ? 'e.g. Deep Report Bundle (2 Reports)'
                      : 'e.g. Personalized Yearly Forecast (1 Year)'
                  }
                />
              </div>
            </div>
          </div>

          {/* Multi-Currency Pricing Matrix (Base Price) */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-primary" />
                Multi-Currency Base Price *
              </Label>
              <span className="text-[11px] text-muted-foreground">
                Common base catalogue price for INR and USD
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CURRENCIES.map((curr) => {
                const baseVal = prices[curr.code]?.basePrice || ''

                return (
                  <div
                    key={curr.code}
                    className="p-3.5 rounded-xl border border-border/60 bg-muted/15 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-xs bg-background border border-border/60 px-2 py-0.5 rounded">
                          {curr.code} ({curr.symbol})
                        </span>
                        <span className="text-[11px] text-muted-foreground font-medium">
                          {curr.label}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] text-primary uppercase font-semibold">
                        Base Price *
                      </span>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-primary text-xs font-mono font-bold">
                          {curr.symbol}
                        </span>
                        <Input
                          type="number"
                          step={curr.step}
                          min={curr.min}
                          value={baseVal}
                          onChange={(e) =>
                            handlePriceChange(curr.code, e.target.value)
                          }
                          placeholder="0"
                          className="pl-6 font-mono text-xs h-9 font-semibold border-border/70 focus:border-primary"
                          required
                        />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Auto-Applied Default Coupon & Live Offer Telemetry */}
          <div className="rounded-xl border border-border/60 bg-muted/20 p-4 space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="pack-default-coupon"
                  className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5"
                >
                  <Percent className="size-3.5 text-primary" />
                  Auto-Applied Offer Coupon
                </Label>
                <span className="text-[11px] text-muted-foreground">
                  Optional discount applied at checkout
                </span>
              </div>

              <select
                id="pack-default-coupon"
                value={defaultCouponId}
                onChange={(e) => setDefaultCouponId(e.target.value)}
                className="w-full text-xs rounded-xl bg-background border border-border/70 px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">
                  None (Standard Price — No Auto-Applied Coupon)
                </option>
                {coupons
                  .filter((c) => c.is_active)
                  .map((c) => {
                    const discountText =
                      c.discount_type === 'percentage'
                        ? `${Number(c.discount_value)}% OFF`
                        : `₹${Number(c.discount_value).toFixed(2)} OFF`
                    return (
                      <option key={c.id} value={c.id}>
                        {c.code} — {discountText} (
                        {c.description || 'Promotional offer'})
                      </option>
                    )
                  })}
              </select>
            </div>

            {livePreview ? (
              <div className="p-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant="outline"
                      className="border-emerald-500/40 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 text-[10px] font-mono font-semibold"
                    >
                      {livePreview.couponCode}
                    </Badge>
                    <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      Auto-Applied ({livePreview.discountLabel})
                    </span>
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    Live Checkout Preview
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                  <div className="p-2 rounded-md bg-background/60 border border-border/50">
                    <span className="text-[10px] text-muted-foreground uppercase font-semibold block">
                      India (INR)
                    </span>
                    <div className="flex items-baseline gap-1.5 mt-0.5 font-mono">
                      <span className="font-bold text-foreground text-sm">
                        ₹{livePreview.INR.effectivePrice.toLocaleString('en-IN')}
                      </span>
                      {livePreview.INR.discountAmount > 0 && (
                        <span className="text-muted-foreground line-through text-[11px]">
                          ₹{livePreview.INR.basePrice.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                    {livePreview.INR.discountAmount > 0 && (
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                        Save ₹
                        {livePreview.INR.discountAmount.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>

                  <div className="p-2 rounded-md bg-background/60 border border-border/50">
                    <span className="text-[10px] text-muted-foreground uppercase font-semibold block">
                      Global (USD)
                    </span>
                    <div className="flex items-baseline gap-1.5 mt-0.5 font-mono">
                      <span className="font-bold text-foreground text-sm">
                        ${livePreview.USD.effectivePrice.toFixed(2)}
                      </span>
                      {livePreview.USD.discountAmount > 0 && (
                        <span className="text-muted-foreground line-through text-[11px]">
                          ${livePreview.USD.basePrice.toFixed(2)}
                        </span>
                      )}
                    </div>
                    {livePreview.USD.discountAmount > 0 && (
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                        Save ${livePreview.USD.discountAmount.toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground italic">
                No offer coupon linked. Customers will purchase this pack at the full base price.
              </p>
            )}
          </div>

          {/* Active Status Toggle */}
          <div className="flex items-center justify-between p-3.5 rounded-xl border border-border/60 bg-muted/20">
            <div className="space-y-0.5">
              <Label className="text-sm font-semibold text-foreground">
                Active &amp; Available for Purchase
              </Label>
              <p className="text-xs text-muted-foreground">
                If enabled, users can select and buy this pack in storefront checkout.
              </p>
            </div>
            <Switch
              checked={isActive}
              onCheckedChange={setIsActive}
              className="data-[state=checked]:bg-emerald-500"
            />
          </div>

          {/* Modal Footer Buttons */}
          <DialogFooter className="pt-3 border-t border-border/40 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="gap-2 font-medium"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {isEdit ? 'Save Changes' : 'Create Pack'}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
