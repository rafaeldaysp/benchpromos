import type { TelegramMessageInput } from '@/lib/validations/telegram'
import { priceCalculator } from '@/utils/price-calculator'

export interface SaleToTelegramInput {
  id: string
  slug: string
  title: string
  /** The sale's raw retailer/affiliate link, used as the post URL. */
  url: string
  imageUrl: string
  price: number
  totalInstallmentPrice?: number
  installments?: number
  caption?: string
  label?: string
  review?: string
  /** Structured coupon code, or the legacy free-text coupon. */
  couponCode?: string
  /** Discount string of the selected coupon, e.g. "10%" or "100". */
  couponDiscount?: string
  /** Optional cap on the coupon discount, in cents. */
  couponMaximumDiscount?: number | null
  monospaceCoupon?: boolean
  cashback?: { value: number; provider: string; affiliatedUrl: string }
  /** Selected discounts, e.g. [{ discount: "10%", label: "Moedas" }]. */
  discounts: { discount: string; label?: string }[]
}

export function saleToTelegramMessage(
  input: SaleToTelegramInput,
): TelegramMessageInput {
  const cashbackPercent = input.cashback?.value
  const discountValues = input.discounts.map((discount) => discount.discount)
  const coupon = input.couponDiscount
    ? {
        discount: input.couponDiscount,
        maximumDiscount: input.couponMaximumDiscount,
      }
    : undefined
  const effectivePrice = priceCalculator(
    input.price,
    coupon,
    cashbackPercent,
    discountValues,
  )
  const effectiveInstallmentPrice = input.totalInstallmentPrice
    ? priceCalculator(
        input.totalInstallmentPrice,
        coupon,
        cashbackPercent,
        discountValues,
      )
    : undefined

  const priceCondition = input.couponCode
    ? `Com Cupom${input.cashback ? ' e Cashback' : ''}`
    : 'À Vista'

  return {
    imageUrl: input.imageUrl,
    title: input.title,
    price: effectivePrice,
    // Posts link straight to the retailer (the sale's raw/affiliate URL). To
    // link to the site's sale page again, import siteConfig and use:
    // `${siteConfig.url}/promocao/${input.slug}/${input.id}`
    url: input.url,
    coupon: input.couponCode || undefined,
    couponDiscount: undefined,
    applyCouponDiscount: false,
    maxCouponDiscount: undefined,
    monospaceCoupon: input.monospaceCoupon ?? true,
    priceCondition,
    highlight: input.label && input.label !== 'none' ? input.label : undefined,
    callout: undefined,
    caption: input.caption || undefined,
    note: undefined,
    totalInstallmentPrice: effectiveInstallmentPrice,
    installments: input.installments,
    // `#anúncio` is unconditional and unrelated to the sale's sponsored flag.
    sponsored: true,
    review: input.review || undefined,
    cashback: input.cashback,
    discounts: input.discounts,
  }
}
