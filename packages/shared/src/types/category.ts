export type CategoryResponse = {
  id: string
  slug: string
  label: string
  isDefault: boolean
  sourceCount: number
  articleCount: number
  savedCount: number
  favoriteCount: number
  createdAt: string
}

export type CreateCategoryRequest = {
  label: string
}

export type UpdateCategoryRequest = {
  label: string
}
