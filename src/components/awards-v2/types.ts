import type {
  Awards,
  AwardsCategory,
  AwardsCategoryOption,
  Product,
} from '@/types'

export type Vote = {
  categoryId: string
  optionId: string
}

export type EnhancedOption = AwardsCategoryOption & { product: Product }

export type EnhancedCategory = AwardsCategory & { options: EnhancedOption[] }

export type EnhancedAwards = Awards & { categories: EnhancedCategory[] }

export function optionName(option: EnhancedOption) {
  return option.title || option.product.name
}

export function findVotedOption(
  category: EnhancedCategory,
  votes: Vote[],
): EnhancedOption | undefined {
  const optionId = votes.find((v) => v.categoryId === category.id)?.optionId
  return optionId ? category.options.find((o) => o.id === optionId) : undefined
}

export function categoryNumber(index: number) {
  return String(index + 1).padStart(2, '0')
}
