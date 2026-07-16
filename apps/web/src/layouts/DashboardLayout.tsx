import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { SidebarNav } from './SidebarNav';
import { Logo } from '@/components/Logo';
import { CommandPalette } from '@/components/CommandPalette';
import { TooltipProvider } from '@/components/ui/tooltip';
import { DrawerContent } from '@/components/ui/drawer';
import { useUiStore } from '@/store/ui.store';
import { pageTransition } from '@/animations/variants';

export function DashboardLayout() {
  const location = useLocation();
  const mobileNavOpen = useUiStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useUiStore((s) => s.setMobileNavOpen);

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex min-h-svh bg-background">
        <Sidebar />

        <div className="flex min-w-0 flex-1 flex-col">
          <Navbar />
          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto w-full max-w-7xl">
              <AnimatePresence mode="wait">
                <motion.div
                  key={location.pathname}
                  variants={pageTransition}
                  initial="hidden"
                  animate="show"
                  exit="exit"
                >
                  <Outlet />
                </motion.div>
              </AnimatePresence>
            </div>
          </main>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      <DialogPrimitive.Root open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <DrawerContent
          side="left"
          aria-describedby={undefined}
          className="bg-sidebar text-sidebar-foreground"
        >
          <DialogPrimitive.Title className="sr-only">
            Navigation menu
          </DialogPrimitive.Title>
          <div className="flex h-16 items-center border-b border-sidebar-border px-4">
            <Logo onDark />
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-4 no-scrollbar">
            <SidebarNav onNavigate={() => setMobileNavOpen(false)} />
          </div>
        </DrawerContent>
      </DialogPrimitive.Root>

      <CommandPalette />
    </TooltipProvider>
  );
}
