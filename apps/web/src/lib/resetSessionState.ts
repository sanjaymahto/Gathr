import { queryClient } from './queryClient'
import { useUiStore } from '../stores/uiStore'

/** Clears user-scoped client state when switching or ending a session. */
export const resetSessionState = () => {
  queryClient.clear()
  useUiStore.getState().resetSessionUi()
}
