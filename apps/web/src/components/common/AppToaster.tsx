import { Toaster } from 'sonner'
import { useUiStore } from '../../stores/uiStore'

export const AppToaster = () => {
  const theme = useUiStore((state) => state.theme)

  return (
    <Toaster
      theme={theme}
      position="bottom-right"
      richColors
      closeButton
      toastOptions={{
        classNames: {
          toast:
            'border border-border bg-surface-card text-accent shadow-lg',
          title: 'text-accent',
          description: 'text-accent-muted',
          closeButton: 'border-border bg-surface-card text-accent',
        },
      }}
    />
  )
}
