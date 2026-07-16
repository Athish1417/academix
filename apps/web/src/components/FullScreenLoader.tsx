import { motion } from 'framer-motion';
import { Logo } from './Logo';

/** Brand splash shown during auth hydration and lazy route loading. */
export function FullScreenLoader({ label }: { label?: string }) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-5 bg-background">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
      >
        <Logo showWordmark={false} className="scale-125" />
      </motion.div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="size-2 animate-pulse rounded-full bg-primary" />
        {label ?? 'Loading Academix…'}
      </div>
    </div>
  );
}
