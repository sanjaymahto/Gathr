import { toast } from 'sonner'
import { ApiClientError } from '../api/client'

export const getErrorMessage = (error: unknown, fallback = 'Something went wrong'): string => {
  if (error instanceof ApiClientError) return error.message
  if (error instanceof Error && error.message) return error.message
  return fallback
}

export const showApiErrorToast = (error: unknown, fallback?: string) => {
  toast.error(getErrorMessage(error, fallback))
}
