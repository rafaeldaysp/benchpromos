'use client'

import { gql, useMutation } from '@apollo/client'
import { useQuery } from '@apollo/experimental-nextjs-app-support/ssr'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import * as React from 'react'
import { useForm } from 'react-hook-form'
import { NumericFormat } from 'react-number-format'
import { toast } from 'sonner'
import { type z } from 'zod'

import { Icons } from '@/components/icons'
import { PriceInput } from '@/components/price-input'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useFormStore } from '@/hooks/use-form-store'
import { saleToTelegramMessage } from '@/lib/sale-to-telegram'
import { DiscordRolesSelector } from '@/components/discord-roles-selector'
import {
  DESTINATIONS,
  DestinationToggles,
  isDestinationAvailable,
  isDiscordSelected,
  sendToDestination,
  type Capability,
  type Destination,
} from '@/lib/telegram-destinations'
import { saleSchema } from '@/lib/validations/sale'
import { telegramMessageSchema } from '@/lib/validations/telegram'
import type { Cashback, Category, Coupon, Discount, Retailer } from '@/types'
import { couponFormatter } from '@/utils/formatter'
import { Checkbox } from '../ui/checkbox'
import { Label } from '../ui/label'
import { ScrollArea } from '../ui/scroll-area'
import { Switch } from '../ui/switch'
import { CashbackFormDialog } from './cashback-form'
import { CategoryFormDialog } from './category-form'
import { CouponFormDialog } from './coupon-form'
import { RetailerFormDialog } from './retailer-form'
import { DiscountSelector } from '../discount-selector'
import { DiscountFormDialog } from './discount-form'
import { useAuthHeaders } from '@/components/auth-token-provider'

const saleLabels = [
  'LANÇAMENTO',
  'BAIXOU',
  'PREÇÃO',
  'PARCELADO',
  'SORTEIO',
  'HISTÓRICO',
  'PREÇO HISTÓRICO',
  'PREÇO HISTÓRICO PARCELADO',
]

const CREATE_SALE = gql`
  mutation ($input: CreateSaleInput!) {
    createSale(createSaleInput: $input) {
      id
      slug
    }
  }
`

const UPDATE_SALE = gql`
  mutation ($input: UpdateSaleInput!) {
    updateSale(updateSaleInput: $input) {
      id
      slug
      discounts {
        id
        label
        discount
        retailerId
      }
    }
  }
`

const GET_DATA = gql`
  query GetSaleFormData {
    categories {
      id
      name
    }
    cashbacks {
      id
      provider
      value
      affiliatedUrl
      retailer {
        id
        name
      }
    }
    coupons {
      id
      code
      discount
      maximumDiscount
      retailer {
        id
        name
      }
    }
    discounts {
      id
      label
      discount
      retailerId
    }

    retailers {
      id
      name
    }
  }
`

type Inputs = z.infer<typeof saleSchema>

const defaultValues: Partial<Inputs> = {
  caption: '',
  coupon: '',
  couponId: 'none',
  cashbackId: 'none',
  imageUrl: '',
  review: '',
  tag: '',
  title: '',
  url: '',
  sponsored: false,
}

interface SaleFormProps {
  mode?: 'create' | 'update'
  productSlug?: string | null
  whatsappEnabled?: boolean
  discordEnabled?: boolean
  /** Show the channel-share section (dashboard only, not the storefront card). */
  enableShare?: boolean
  sale?: { id?: string } & Partial<Inputs> & {
      discounts?: Discount[]
    }
  /** Called after a successful save (e.g. to remount the form on a page). */
  onSuccess?: () => void
}

export function SaleForm({
  mode = 'create',
  productSlug,
  whatsappEnabled = false,
  discordEnabled = false,
  enableShare = false,
  sale,
  onSuccess,
}: SaleFormProps) {
  const authHeaders = useAuthHeaders()
  const form = useForm<Inputs>({
    resolver: zodResolver(saleSchema),
    defaultValues: {
      ...defaultValues,
      ...sale,
    },
  })
  const { setOpenDialog } = useFormStore()
  const router = useRouter()

  const { data, loading: isSaleFormDataLoading } = useQuery<{
    categories: Omit<Category, 'subcategories'>[]
    cashbacks: (Pick<
      Cashback,
      'id' | 'provider' | 'value' | 'affiliatedUrl'
    > & {
      retailer: Retailer
    })[]
    coupons: (Pick<Coupon, 'id' | 'code' | 'discount' | 'maximumDiscount'> & {
      retailer: Retailer
    })[]
    discounts: Discount[]
    retailers: { id: string; name: string }[]
  }>(GET_DATA, {
    fetchPolicy: 'network-only',
    context: {
      headers: {
        ...authHeaders,
      },
    },
  })

  const [createDealSwitch, setCreateDealSwitch] = React.useState(false)
  const [selectedDiscounts, setSelectedDiscounts] = React.useState<Discount[]>(
    sale?.discounts ?? [],
  )

  const shareCapabilities: Record<Capability, boolean> = {
    whatsapp: whatsappEnabled,
    discord: discordEnabled,
  }
  const [shareDestinations, setShareDestinations] = React.useState<
    Record<Destination, boolean>
  >({
    // On create, Tecnologia and WhatsApp (like the post page) are on by
    // default; on edit (a manual retry) every channel starts off so nothing
    // re-shares unless explicitly enabled.
    'telegram-general': false,
    'telegram-tech': mode === 'create',
    whatsapp: mode === 'create' && whatsappEnabled,
    'discord-gerais': false,
    'discord-promocoes': false,
  })
  const [shareDiscordRoles, setShareDiscordRoles] = React.useState<string[]>([])
  const [shareMonospaceCoupon, setShareMonospaceCoupon] = React.useState(true)
  const shareMonospaceCouponId = React.useId()
  const isShareTelegramSelected =
    shareDestinations['telegram-general'] || shareDestinations['telegram-tech']

  function handleDiscountChange(discountIds: string[]) {
    form.setValue('discountIds', discountIds)
  }

  const categoryItems = React.useMemo(() => {
    const categoryItems = data?.categories.map((category) => ({
      label: category.name,
      value: category.id,
    }))

    return categoryItems
  }, [data])

  const selectedRetailerId = form.watch('retailerId')

  function getCouponsByRetailerId() {
    return data?.coupons
      .filter(
        (coupon) =>
          !selectedRetailerId || selectedRetailerId == coupon.retailer.id,
      )
      .map((coupon) => ({
        label: `${coupon.code} • ${couponFormatter(coupon.discount)} • ${
          coupon.retailer.name
        }`,
        value: coupon.id,
      }))
  }

  function getCashbacksByRetailerId() {
    return data?.cashbacks
      .filter(
        (cashback) =>
          !selectedRetailerId || selectedRetailerId == cashback.retailer.id,
      )
      .map((cashback) => ({
        label: `${cashback.provider} • ${cashback.value}% • ${cashback.retailer.name}`,
        value: cashback.id,
      }))
  }

  function getDiscountsByRetailerId() {
    return (
      data?.discounts.filter(
        (discount) =>
          !selectedRetailerId || selectedRetailerId == discount.retailerId,
      ) ?? []
    )
  }

  const retailerItems = React.useMemo(() => {
    const retailerItems = data?.retailers.map((retailer) => ({
      label: retailer.name,
      value: retailer.id,
    }))

    return retailerItems
  }, [data])

  function onRetailerChange(_retailerId: string) {
    form.setValue('discountIds', [])
    form.setValue('couponId', 'none')
    form.setValue('cashbackId', 'none')
    setSelectedDiscounts([])
  }

  function getSelectedDestinations() {
    return (Object.keys(DESTINATIONS) as Destination[]).filter(
      (destination) =>
        shareDestinations[destination] &&
        isDestinationAvailable(destination, shareCapabilities),
    )
  }

  /**
   * Builds the share payload from the live form values. The post links to the
   * raw sale URL; `id`/`slug` are currently unused (kept for switching back to
   * the site sale page), so passing placeholders yields a payload that
   * validates identically to the real one — which is what lets us pre-flight
   * it before the sale exists.
   */
  function buildShareMessage(sale: { id: string; slug: string }) {
    // Read synchronously before the caller runs form.reset().
    const values = form.getValues()
    const selectedCoupon = data?.coupons.find(
      (coupon) => coupon.id === values.couponId,
    )
    const selectedCashback = data?.cashbacks.find(
      (cashback) => cashback.id === values.cashbackId,
    )

    return saleToTelegramMessage({
      id: sale.id,
      slug: sale.slug,
      title: values.title,
      url: values.url,
      imageUrl: values.imageUrl,
      price: values.price,
      totalInstallmentPrice: values.totalInstallmentPrice,
      installments: values.installments,
      caption: values.caption,
      label: values.label,
      review: values.review,
      couponCode: selectedCoupon?.code || values.coupon || undefined,
      couponDiscount: selectedCoupon?.discount,
      couponMaximumDiscount: selectedCoupon?.maximumDiscount,
      monospaceCoupon: isShareTelegramSelected && shareMonospaceCoupon,
      cashback: selectedCashback
        ? {
            value: selectedCashback.value,
            provider: selectedCashback.provider,
            affiliatedUrl: selectedCashback.affiliatedUrl,
          }
        : undefined,
      discounts: selectedDiscounts.map((discount) => ({
        discount: discount.discount,
        label: discount.label,
      })),
    })
  }

  /**
   * Rejects a share payload the endpoints would 400 on, *before* the sale is
   * created. Without this a rejected share leaves a saved sale with no post,
   * and re-submitting the form to retry creates a duplicate sale.
   */
  function getShareValidationError() {
    if (!enableShare || getSelectedDestinations().length === 0) return null

    const parsed = telegramMessageSchema.safeParse(
      buildShareMessage({ id: 'preflight', slug: 'preflight' }),
    )

    if (parsed.success) return null

    const invalidFields = Object.keys(parsed.error.flatten().fieldErrors)

    return `Não é possível publicar nos canais: revise ${invalidFields.join(
      ', ',
    )}.`
  }

  async function shareCreatedSale(createdSale: { id: string; slug: string }) {
    const selected = getSelectedDestinations()

    if (selected.length === 0) return

    const message = buildShareMessage(createdSale)

    const results = await Promise.all(
      selected.map(async (destination) => {
        try {
          return {
            ok: true as const,
            message: await sendToDestination(destination, message, {
              discordRoles: shareDiscordRoles,
              // Sale posts use the tech WhatsApp chats. Only for WhatsApp:
              // extraBody overrides the destination payload, and the Telegram
              // destinations carry their own `target`.
              ...(destination === 'whatsapp' ? { target: 'tech' } : {}),
            }),
          }
        } catch (error) {
          return {
            ok: false as const,
            message:
              error instanceof Error
                ? error.message
                : `Não foi possível enviar para ${DESTINATIONS[destination].label}.`,
          }
        }
      }),
    )

    for (const result of results) {
      if (result.ok) toast.success(result.message)
      else toast.error(result.message)
    }

    // The sale is already saved at this point. Say so explicitly, so a failed
    // post isn't retried by creating the sale a second time.
    if (results.some((result) => !result.ok)) {
      toast.message(
        'A promoção já está salva. Para tentar publicar de novo, edite-a — não cadastre outra.',
      )
    }
  }

  const [mutateSale, { loading: isLoading }] = useMutation(
    mode === 'create' ? CREATE_SALE : UPDATE_SALE,
    {
      context: {
        headers: {
          ...authHeaders,
        },
      },
      refetchQueries: ['GetDashboardSales', 'GetSales'],
      onError(error, _clientOptions) {
        toast.error(error.message)
      },
      onCompleted(mutationData, _clientOptions) {
        // Works for both create and update (edit is a manual retry surface).
        // Fire-and-forget before form.reset() so it captures the live values.
        const savedSale = mutationData?.createSale ?? mutationData?.updateSale

        if (enableShare && savedSale) {
          void shareCreatedSale(savedSale)
        }

        form.reset()

        setOpenDialog(
          mode === 'create' ? 'saleCreateForm' : `saleUpdateForm.${sale?.id}`,
          false,
        )

        toast.success(
          mode === 'create'
            ? 'Promoção cadastrada com sucesso.'
            : 'Promoção atualizada com sucesso.',
        )

        router.refresh()
        onSuccess?.()
      },
    },
  )

  async function onSubmit({ label, cashbackId, couponId, ...data }: Inputs) {
    const shareValidationError = getShareValidationError()

    if (shareValidationError) {
      toast.error(shareValidationError)

      return
    }

    await mutateSale({
      variables: {
        input: {
          id: sale?.id,
          productSlug,
          label: label === 'none' ? null : label,
          cashbackId: cashbackId === 'none' ? null : cashbackId,
          couponId: couponId === 'none' ? null : couponId,
          discountIds: selectedDiscounts.map((discount) => discount.id),
          createDeal: createDealSwitch,
          ...data,
        },
      },
    })
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Título</FormLabel>
              <FormControl>
                <Input
                  placeholder="Dell G15 5530 I5 13450HX..."
                  aria-invalid={!!form.formState.errors.title}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="tag"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tag (opcional)</FormLabel>
              <FormControl>
                <Input
                  placeholder="HOT"
                  aria-invalid={!!form.formState.errors.tag}
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Uma palavra que aparecerá antes do título no card da promoção
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="imageUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Imagem</FormLabel>
              <FormControl>
                <Input
                  placeholder="https://media.discordapp.net/attachments/**/*.png"
                  aria-invalid={!!form.formState.errors.title}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="categoryId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Categoria</FormLabel>
              <div className="flex gap-2">
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  disabled={isSaleFormDataLoading}
                >
                  <FormControl>
                    <SelectTrigger>
                      {isSaleFormDataLoading && (
                        <Icons.Spinner
                          className="mr-2 size-4 animate-spin"
                          aria-hidden="true"
                        />
                      )}
                      <SelectValue placeholder="Selecione uma categoria" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <ScrollArea className="h-80">
                      {categoryItems?.map((categoryItem) => (
                        <SelectItem
                          key={categoryItem.value}
                          value={categoryItem.value}
                        >
                          {categoryItem.label}
                        </SelectItem>
                      ))}
                    </ScrollArea>
                  </SelectContent>
                </Select>
                <CategoryFormDialog />
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="price"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Preço à Vista</FormLabel>
              <FormControl>
                <PriceInput
                  placeholder="4.447,00"
                  value={field.value ? field.value / 100 : undefined}
                  onValueChange={({ floatValue }) =>
                    field.onChange(~~((floatValue ?? 0) * 100))
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="url"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Link</FormLabel>
              <FormControl>
                <Input
                  placeholder="https://tidd.ly/<id>"
                  aria-invalid={!!form.formState.errors.url}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="retailerId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Varejista</FormLabel>
              <div className="flex gap-2">
                <Select
                  onValueChange={(e) => {
                    field.onChange(e)
                    onRetailerChange(e)
                  }}
                  defaultValue={field.value}
                  disabled={isSaleFormDataLoading}
                >
                  <FormControl>
                    <SelectTrigger>
                      {isSaleFormDataLoading && (
                        <Icons.Spinner
                          className="mr-2 size-4 animate-spin"
                          aria-hidden="true"
                        />
                      )}
                      <SelectValue placeholder="Selecione um varejista" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <ScrollArea className="h-80">
                      {retailerItems?.map((retailerItem) => (
                        <SelectItem
                          key={retailerItem.value}
                          value={retailerItem.value}
                        >
                          {retailerItem.label}
                        </SelectItem>
                      ))}
                    </ScrollArea>
                  </SelectContent>
                </Select>
                <RetailerFormDialog />
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="totalInstallmentPrice"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Preço Total Parcelado (opcional)</FormLabel>
              <FormControl>
                <PriceInput
                  placeholder="4.447,00"
                  value={field.value ? field.value / 100 : undefined}
                  onValueChange={({ floatValue }) =>
                    field.onChange(~~((floatValue ?? 0) * 100))
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="installments"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Quantidade de Parcelas (opcional)</FormLabel>
              <FormControl>
                <NumericFormat
                  customInput={Input}
                  displayType="input"
                  placeholder="12"
                  decimalScale={0}
                  value={field.value ? field.value : undefined}
                  onValueChange={({ floatValue }) =>
                    field.onChange(floatValue ?? 0)
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="caption"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Legenda (opcional)</FormLabel>
              <FormControl>
                <Input
                  aria-invalid={!!form.formState.errors.caption}
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Preencha com as especifições do produto ou uma informação
                essencial sobre a promoção.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="label"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Destaque (opcional)</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um destaque" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="none">Nenhum</SelectItem>
                  {saleLabels.map((label) => (
                    <SelectItem key={label} value={label}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="coupon"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="flex text-warning">
                <Icons.AlertCircle className="mr-2 size-3" /> Cupom (antigo)
              </FormLabel>
              <FormControl>
                <Input
                  placeholder="NÃO USE ESSE CAMPO"
                  aria-invalid={!!form.formState.errors.coupon}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="couponId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Cupom (opcional)</FormLabel>
              <div className="flex gap-2">
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  disabled={
                    !form.getValues('retailerId') || isSaleFormDataLoading
                  }
                >
                  <FormControl>
                    <SelectTrigger>
                      {isSaleFormDataLoading && (
                        <Icons.Spinner
                          className="mr-2 size-4 animate-spin"
                          aria-hidden="true"
                        />
                      )}
                      <SelectValue placeholder="Selecione um cupom" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <ScrollArea className="h-80">
                      <SelectItem value="none">Nenhum</SelectItem>
                      {getCouponsByRetailerId()?.map((couponItem) => (
                        <SelectItem
                          key={couponItem.value}
                          value={couponItem.value}
                        >
                          {couponItem.label}
                        </SelectItem>
                      ))}
                    </ScrollArea>
                  </SelectContent>
                </Select>
                <CouponFormDialog />
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="cashbackId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Cashback (opcional)</FormLabel>
              <div className="flex gap-2">
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  disabled={
                    !form.getValues('retailerId') || isSaleFormDataLoading
                  }
                >
                  <FormControl>
                    <SelectTrigger>
                      {isSaleFormDataLoading && (
                        <Icons.Spinner
                          className="mr-2 size-4 animate-spin"
                          aria-hidden="true"
                        />
                      )}
                      <SelectValue placeholder="Selecione um cashback" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <ScrollArea className="h-80">
                      <SelectItem value="none">Nenhum</SelectItem>
                      {getCashbacksByRetailerId()?.map((cashbackItem) => (
                        <SelectItem
                          key={cashbackItem.value}
                          value={cashbackItem.value}
                        >
                          {cashbackItem.label}
                        </SelectItem>
                      ))}
                    </ScrollArea>
                  </SelectContent>
                </Select>
                <CashbackFormDialog />
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="discountIds"
          render={() => (
            <FormItem>
              <FormLabel>Descontos</FormLabel>
              <div className="flex w-full gap-2">
                <FormControl className="w-full">
                  <DiscountSelector
                    discounts={getDiscountsByRetailerId()}
                    onSelectionChange={handleDiscountChange}
                    disabled={
                      !form.getValues('retailerId') || isSaleFormDataLoading
                    }
                    selectedDiscounts={selectedDiscounts}
                    setSelectedDiscounts={setSelectedDiscounts}
                  />
                </FormControl>
                <DiscountFormDialog />
              </div>
              <FormDescription>
                Selecione todos os descontos que se aplicam a este produto.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="sponsored"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start justify-between space-x-3 space-y-0">
              <FormLabel>Patrocinado</FormLabel>
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="review"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Comentários (opcional)</FormLabel>
              <FormControl>
                <Textarea rows={4} {...field} />
              </FormControl>
              <FormDescription>
                Adicione comentários extras sobre a promoção, cupom, cashback
                etc.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        {productSlug && (
          <div className="flex w-full items-center justify-between gap-x-2 sm:w-fit">
            <Switch id="createDeal" onCheckedChange={setCreateDealSwitch} />
            <Label className="w-max text-sm" htmlFor="createDeal">
              Criar oferta para o produto
            </Label>
          </div>
        )}

        {enableShare && (
          <div className="space-y-2 rounded-md border border-input p-3">
            <Label className="text-sm">Compartilhar nos canais</Label>
            <DestinationToggles
              destinations={shareDestinations}
              capabilities={shareCapabilities}
              onToggle={(destination, checked) =>
                setShareDestinations((current) => ({
                  ...current,
                  [destination]: checked,
                }))
              }
            />
            {isDiscordSelected(shareDestinations) && (
              <DiscordRolesSelector
                value={shareDiscordRoles}
                onChange={setShareDiscordRoles}
              />
            )}
            {isShareTelegramSelected && (
              <div className="flex h-9 items-center justify-between rounded-md border border-input px-3 shadow-sm">
                <Label
                  htmlFor={shareMonospaceCouponId}
                  className="text-sm font-normal text-muted-foreground"
                >
                  Cupom copiável no Telegram
                </Label>
                <Checkbox
                  id={shareMonospaceCouponId}
                  checked={shareMonospaceCoupon}
                  onCheckedChange={(checked) =>
                    setShareMonospaceCoupon(checked === true)
                  }
                />
              </div>
            )}
          </div>
        )}

        <Button type="submit" disabled={isLoading}>
          {isLoading && (
            <Icons.Spinner
              className="mr-2 size-4 animate-spin"
              aria-hidden="true"
            />
          )}
          {mode === 'create' ? 'Cadastrar' : 'Atualizar'}
        </Button>
      </form>
    </Form>
  )
}
