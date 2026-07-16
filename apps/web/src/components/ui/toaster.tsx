import { Toaster as SonnerToaster, toast } from 'sonner';
import { useUiStore } from '@/store/ui.store';

/**
 * Themed Sonner toaster host. Placed once near the app root.
 */
export function Toaster() {
  const theme = useUiStore((s) => s.theme);
  return (
    <SonnerToaster
      theme={theme}
      position="bottom-right"
      richColors
      closeButton
      toastOptions={{
        classNames: {
          toast:
            'group rounded-xl border border-border bg-popover text-popover-foreground shadow-lg',
          description: 'text-muted-foreground',
          actionButton: 'bg-primary text-primary-foreground',
        },
      }}
    />
  );
}

export { toast };
