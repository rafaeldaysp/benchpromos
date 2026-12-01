'use client'

import { gql, useMutation, useQuery } from '@apollo/client'
import { GripVertical } from 'lucide-react'
import { useState } from 'react'

import { AwardsCategoryForm } from '@/components/forms/create-awards.form'
import { AwardsForm } from '@/components/forms/awards-form'
import { Icons } from '@/components/icons'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Sortable,
  SortableContent,
  SortableItem,
  SortableItemHandle,
} from '@/components/ui/sortable'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useFormStore } from '@/hooks/use-form-store'
import { cn } from '@/lib/utils'
import {
  type Awards,
  type AwardsCategory,
  type AwardsCategoryOption,
  type Product,
} from '@/types'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { useAuthHeaders } from '@/components/auth-token-provider'

const DELETE_AWARDS_CATEGORY = gql`
  mutation DeleteAwardsCategory($id: ID!) {
    removeAwardsCategory(id: $id) {
      id
    }
  }
`

const DELETE_AWARDS = gql`
  mutation DeleteAwards($id: ID!) {
    removeAwards(id: $id) {
      id
    }
  }
`

const REORDER_AWARDS_CATEGORIES = gql`
  mutation ReorderAwardsCategories($awardsId: ID!, $categoryIds: [ID!]!) {
    reorderAwardsCategories(awardsId: $awardsId, categoryIds: $categoryIds) {
      id
    }
  }
`

const GET_ALL_AWARDS = gql`
  query GetAllAwards {
    allAwards {
      id
      year
      isActive
      showResults
      createdAt
      updatedAt
      categories {
        id
        title
        shortTitle
        icon
        expiredAt
        description
        awardsId
        options {
          id
          title
          brand
          subtitle
          badge
          product {
            id
            imageUrl
            name
          }
          _count {
            votes
          }
        }
      }
    }
  }
`

export function AwardsDashboardMain() {
  const authHeaders = useAuthHeaders()
  const { openDialogs, setOpenDialog } = useFormStore()
  const router = useRouter()
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set(),
  )
  const [refetchingCategory, setRefetchingCategory] = useState<string | null>(
    null,
  )

  const { data, loading, refetch } = useQuery<{
    allAwards: (Awards & {
      categories: (AwardsCategory & {
        options: (AwardsCategoryOption & {
          product: Product
        })[]
      })[]
    })[]
  }>(GET_ALL_AWARDS, {
    fetchPolicy: 'cache-and-network',
    context: {
      headers: {
        ...authHeaders,
      },
    },
  })

  const allAwards = data?.allAwards || []

  const handleRefresh = async () => {
    try {
      await refetch()
      toast.success('Dados atualizados com sucesso.')
    } catch (error) {
      toast.error('Erro ao atualizar dados.')
    }
  }

  const handleToggleCategoryResults = async (categoryId: string) => {
    const isExpanded = expandedCategories.has(categoryId)

    if (isExpanded) {
      // Just collapse
      setExpandedCategories((prev) => {
        const newSet = new Set(prev)
        newSet.delete(categoryId)
        return newSet
      })
    } else {
      // Expand and refetch
      setRefetchingCategory(categoryId)
      try {
        await refetch()
        setExpandedCategories((prev) => new Set(prev).add(categoryId))
        toast.success('Dados atualizados com sucesso.')
      } catch (error) {
        toast.error('Erro ao atualizar dados.')
      } finally {
        setRefetchingCategory(null)
      }
    }
  }

  const [deleteAwardsCategory] = useMutation(DELETE_AWARDS_CATEGORY, {
    context: {
      headers: {
        ...authHeaders,
      },
    },
    onError(error, _clientOptions) {
      toast.error(error.message)
    },
    onCompleted(_data, _clientOptions) {
      toast.success('Categoria de prêmios deletada com sucesso.')
      router.refresh()
    },
    refetchQueries: ['GetAllAwards'],
  })

  const [deleteAwards] = useMutation(DELETE_AWARDS, {
    context: {
      headers: {
        ...authHeaders,
      },
    },
    onError(error, _clientOptions) {
      toast.error(error.message)
    },
    onCompleted(_data, _clientOptions) {
      toast.success('Prêmios deletado com sucesso.')
      router.refresh()
    },
    refetchQueries: ['GetAllAwards'],
  })

  // Order dragged in but not yet confirmed by the API, per edition. Rendering
  // from it keeps the list where it was dropped while the save is in flight.
  const [pendingOrder, setPendingOrder] = useState<Record<string, string[]>>({})

  const [reorderAwardsCategories, { loading: isReordering }] = useMutation(
    REORDER_AWARDS_CATEGORIES,
    {
      context: {
        headers: {
          ...authHeaders,
        },
      },
      refetchQueries: ['GetAllAwards'],
      awaitRefetchQueries: true,
    },
  )

  const handleReorder = async (awardsId: string, categoryIds: string[]) => {
    setPendingOrder((prev) => ({ ...prev, [awardsId]: categoryIds }))
    try {
      await reorderAwardsCategories({ variables: { awardsId, categoryIds } })
      toast.success('Ordem das categorias salva.')
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Não foi possível salvar a nova ordem.',
      )
    } finally {
      // Either the refetch now carries the saved order, or the save failed and
      // the list goes back to the order the API has.
      setPendingOrder((prev) => {
        const next = { ...prev }
        delete next[awardsId]
        return next
      })
    }
  }

  const sortedAwards = [...allAwards].sort((a, b) => b.year - a.year)

  if (loading && !data) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-10 w-40" />
        <div className="space-y-8">
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-48" />
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Skeleton className="h-4 w-32" />
                <div className="space-y-4">
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Sheet
          open={openDialogs['awardsCreateForm']}
          onOpenChange={(open) => setOpenDialog('awardsCreateForm', open)}
        >
          <SheetTrigger asChild>
            <Button variant="outline">Criar Prêmios</Button>
          </SheetTrigger>
          <SheetContent
            className="w-full space-y-4 overflow-auto sm:max-w-xl"
            side="left"
          >
            <SheetHeader>
              <SheetTitle>CRIAR PRÊMIOS</SheetTitle>
            </SheetHeader>
            <AwardsForm />
          </SheetContent>
        </Sheet>

        <Button
          variant="outline"
          size="icon"
          onClick={handleRefresh}
          disabled={loading}
        >
          <Icons.Spinner className={cn('size-4', loading && 'animate-spin')} />
        </Button>
      </div>

      {sortedAwards.length > 0 ? (
        <div className="space-y-8">
          {sortedAwards.map((awards) => (
            <Card key={awards.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CardTitle>Prêmios {awards.year}</CardTitle>
                    {awards.isActive && <Badge variant="default">Ativo</Badge>}
                    {awards.showResults && (
                      <Badge variant="secondary">Mostrando Resultados</Badge>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Sheet
                      open={openDialogs[`awardsUpdateForm.${awards.id}`]}
                      onOpenChange={(open) =>
                        setOpenDialog(`awardsUpdateForm.${awards.id}`, open)
                      }
                    >
                      <SheetTrigger asChild>
                        <Button variant="outline" size="sm">
                          <Icons.Edit className="size-4 sm:mr-2" />
                          <span className="hidden sm:inline">Editar</span>
                        </Button>
                      </SheetTrigger>
                      <SheetContent
                        className="w-full space-y-4 overflow-auto sm:max-w-xl"
                        side="left"
                      >
                        <SheetHeader>
                          <SheetTitle>EDITAR PRÊMIOS {awards.year}</SheetTitle>
                        </SheetHeader>
                        <AwardsForm mode="update" awards={awards} />
                      </SheetContent>
                    </Sheet>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm">
                          <Icons.Trash className="size-4 sm:mr-2" />
                          <span className="hidden sm:inline">Deletar</span>
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Essa ação não pode ser desfeita. Isso irá deletar
                            permanentemente os prêmios de {awards.year} e todas
                            as suas categorias.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() =>
                              deleteAwards({ variables: { id: awards.id } })
                            }
                          >
                            Continuar
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </CardHeader>

              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                      {awards.categories.length} categoria(s)
                    </p>
                    <Sheet
                      open={
                        openDialogs[`awardsCategoryCreateForm.${awards.id}`]
                      }
                      onOpenChange={(open) =>
                        setOpenDialog(
                          `awardsCategoryCreateForm.${awards.id}`,
                          open,
                        )
                      }
                    >
                      <SheetTrigger asChild>
                        <Button variant="outline" size="sm">
                          Adicionar Categoria
                        </Button>
                      </SheetTrigger>
                      <SheetContent
                        className="w-full space-y-4 overflow-auto sm:max-w-xl"
                        side="left"
                      >
                        <SheetHeader>
                          <SheetTitle>ADICIONAR CATEGORIA</SheetTitle>
                        </SheetHeader>
                        <AwardsCategoryForm awardsId={awards.id} />
                      </SheetContent>
                    </Sheet>
                  </div>

                  {awards.categories.length > 0 ? (
                    <Sortable
                      value={orderedCategories(
                        awards.categories,
                        pendingOrder[awards.id],
                      )}
                      getItemValue={(category) => category.id}
                      onValueChange={(categories) =>
                        handleReorder(
                          awards.id,
                          categories.map((category) => category.id),
                        )
                      }
                    >
                      <SortableContent className="space-y-4">
                        {orderedCategories(
                          awards.categories,
                          pendingOrder[awards.id],
                        ).map((category, position) => {
                          const totalVotes = category.options.reduce(
                            (sum, option) => sum + (option._count?.votes || 0),
                            0,
                          )

                          const isExpanded = expandedCategories.has(category.id)
                          const isRefetching =
                            refetchingCategory === category.id

                          return (
                            <SortableItem
                              key={category.id}
                              value={category.id}
                              className="space-y-3 rounded-lg border bg-card p-4 data-[dragging]:relative data-[dragging]:z-10 data-[dragging]:shadow-lg"
                            >
                              <div className="flex w-full flex-col-reverse items-start justify-between gap-y-2 sm:flex-row">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <SortableItemHandle
                                      disabled={isReordering}
                                      aria-label={`Mover ${category.title}`}
                                      title="Arraste para reordenar"
                                      className="-my-2 -ml-2 flex size-10 shrink-0 touch-none items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                                    >
                                      <GripVertical
                                        className="size-4"
                                        aria-hidden
                                      />
                                    </SortableItemHandle>
                                    <span className="w-6 text-xs font-semibold tabular-nums text-muted-foreground">
                                      {String(position + 1).padStart(2, '0')}
                                    </span>
                                    {category.icon && (
                                      <span className="text-lg">
                                        {category.icon}
                                      </span>
                                    )}
                                    <p className="text-sm font-semibold">
                                      {category.title}
                                    </p>
                                  </div>
                                  {category.shortTitle && (
                                    <p className="text-xs text-muted-foreground">
                                      {category.shortTitle}
                                    </p>
                                  )}
                                  <p className="text-xs text-muted-foreground">
                                    Total de votos: {totalVotes}
                                  </p>
                                </div>

                                <div className="flex gap-2">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() =>
                                      handleToggleCategoryResults(category.id)
                                    }
                                    disabled={isRefetching}
                                    title={
                                      isExpanded
                                        ? 'Ocultar resultados'
                                        : 'Mostrar resultados'
                                    }
                                  >
                                    {isRefetching ? (
                                      <Icons.Spinner className="size-4 animate-spin" />
                                    ) : isExpanded ? (
                                      <Icons.EyeOff className="size-4" />
                                    ) : (
                                      <Icons.Eye className="size-4" />
                                    )}
                                  </Button>

                                  <Sheet
                                    open={
                                      openDialogs[
                                        `awardsCategoryUpdateForm.${category.id}`
                                      ]
                                    }
                                    onOpenChange={(open) =>
                                      setOpenDialog(
                                        `awardsCategoryUpdateForm.${category.id}`,
                                        open,
                                      )
                                    }
                                  >
                                    <SheetTrigger asChild>
                                      <Button variant="ghost" size="icon">
                                        <Icons.Edit className="size-4" />
                                      </Button>
                                    </SheetTrigger>
                                    <SheetContent
                                      className="w-full space-y-4 overflow-auto sm:max-w-xl"
                                      side="left"
                                    >
                                      <SheetHeader>
                                        <SheetTitle>
                                          EDITAR CATEGORIA
                                        </SheetTitle>
                                      </SheetHeader>
                                      <AwardsCategoryForm
                                        mode="update"
                                        awardsCategory={
                                          category as AwardsCategory & {
                                            options: (AwardsCategoryOption & {
                                              product: Product
                                            })[]
                                          }
                                        }
                                        awardsId={awards.id}
                                      />
                                    </SheetContent>
                                  </Sheet>

                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="text-destructive hover:text-destructive"
                                      >
                                        <Icons.Trash className="size-4" />
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>
                                          Você tem certeza?
                                        </AlertDialogTitle>
                                        <AlertDialogDescription>
                                          Essa ação não pode ser desfeita.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>
                                          Cancelar
                                        </AlertDialogCancel>
                                        <AlertDialogAction
                                          onClick={() =>
                                            deleteAwardsCategory({
                                              variables: { id: category.id },
                                            })
                                          }
                                        >
                                          Continuar
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </div>
                              </div>

                              {isExpanded && category.options.length > 0 && (
                                <div className="space-y-2 pt-2">
                                  {Array.from(category.options)
                                    .sort(
                                      (a, b) =>
                                        (b._count?.votes || 0) -
                                        (a._count?.votes || 0),
                                    )
                                    .map((option) => {
                                      const votes = option._count?.votes || 0
                                      const percentage =
                                        totalVotes > 0
                                          ? (votes / totalVotes) * 100
                                          : 0

                                      return (
                                        <div
                                          key={option.id}
                                          className="space-y-1"
                                        >
                                          <div className="flex items-center justify-between text-xs">
                                            <span className="font-medium">
                                              {option.brand && (
                                                <span className="text-muted-foreground">
                                                  {option.brand}{' '}
                                                </span>
                                              )}
                                              {option.title ||
                                                option.product.name}
                                              {option.badge && (
                                                <Badge
                                                  variant="secondary"
                                                  className="ml-2 text-[10px]"
                                                >
                                                  {option.badge}
                                                </Badge>
                                              )}
                                            </span>
                                            <span className="font-semibold">
                                              {percentage.toFixed(1)}% ({votes})
                                            </span>
                                          </div>
                                          <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                                            <div
                                              className="h-full bg-primary transition-all duration-300"
                                              style={{
                                                width: `${percentage}%`,
                                              }}
                                            />
                                          </div>
                                          {option.subtitle && (
                                            <p className="text-[10px] text-muted-foreground">
                                              {option.subtitle}
                                            </p>
                                          )}
                                        </div>
                                      )
                                    })}
                                </div>
                              )}
                            </SortableItem>
                          )
                        })}
                      </SortableContent>
                    </Sortable>
                  ) : (
                    <div className="flex justify-center py-8">
                      <p className="text-sm text-muted-foreground">
                        Nenhuma categoria encontrada.
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="flex justify-center py-8">
          <p className="text-muted-foreground">Nenhum prêmio encontrado.</p>
        </div>
      )}
    </div>
  )
}

/** The edition's categories in the pending dragged order, if there is one. */
function orderedCategories<T extends { id: string }>(
  categories: T[],
  pending: string[] | undefined,
) {
  if (!pending) return categories
  const byId = new Map(categories.map((category) => [category.id, category]))
  const ordered = pending.flatMap((id) => {
    const category = byId.get(id)
    return category ? [category] : []
  })
  // A category that appeared meanwhile (another admin) stays visible at the end.
  return [
    ...ordered,
    ...categories.filter((category) => !pending.includes(category.id)),
  ]
}
