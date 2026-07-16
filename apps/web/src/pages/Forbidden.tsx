import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Compass, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/Logo';
import { PATHS } from '@/routes/paths';

export function Forbidden() {
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-background px-6 text-center">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/3 size-[30rem] -translate-x-1/2 rounded-full bg-warning/10 blur-[120px]" />
        <div className="absolute inset-0 bg-grid-slate bg-[size:40px_40px] opacity-[0.15] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative"
      >
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-2xl border border-border bg-card text-warning shadow-sm">
          <ShieldAlert className="size-8" />
        </div>
        <p className="text-6xl font-bold tracking-tight text-foreground">403</p>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">
          Access denied
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          You don't have permission to view this page. Contact your
          administrator if you believe this is a mistake.
        </p>
        <div className="mt-8 flex items-center justify-center">
          <Button variant="gradient" asChild>
            <Link to={PATHS.dashboard}>
              <Compass className="size-4" />
              Back to dashboard
            </Link>
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
