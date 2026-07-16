import { motion } from 'framer-motion';
import { PanelLeftClose, PanelLeftOpen, Sparkles } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { SidebarNav } from './SidebarNav';
import { SimpleTooltip } from '@/components/ui/tooltip';
import { useUiStore } from '@/store/ui.store';
import { springSidebar } from '@/animations/variants';
import { cn } from '@/utils/cn';

/** Desktop collapsible sidebar rail. Hidden below `lg`. */
export function Sidebar() {
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggle = useUiStore((s) => s.toggleSidebar);

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 76 : 264 }}
      transition={springSidebar}
      className="sticky top-0 hidden h-svh shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex"
    >
      <div
        className={cn(
          'flex h-16 items-center border-b border-sidebar-border px-4',
          collapsed && 'justify-center px-0',
        )}
      >
        {collapsed ? (
          <Logo showWordmark={false} />
        ) : (
          <Logo onDark className="pl-1" />
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5 no-scrollbar">
        <SidebarNav collapsed={collapsed} />
      </div>

      {/* AI upsell / footer */}
      <div className="border-t border-sidebar-border p-3">
        {!collapsed && (
          <div className="mb-3 rounded-xl border border-sidebar-border bg-white/5 p-3">
            <div className="flex items-center gap-2 text-white">
              <Sparkles className="size-4 text-sidebar-accent" />
              <span className="text-sm font-medium">AI Insights</span>
            </div>
            <p className="mt-1 text-xs text-sidebar-foreground/60">
              Predictive analytics arrive in Phase 6.
            </p>
          </div>
        )}
        <SimpleTooltip
          label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          side="right"
        >
          <button
            type="button"
            onClick={toggle}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-sidebar-foreground transition-colors hover:bg-white/5 hover:text-white',
              collapsed && 'justify-center px-0',
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-[18px]" />
            ) : (
              <>
                <PanelLeftClose className="size-[18px]" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </SimpleTooltip>
      </div>
    </motion.aside>
  );
}
