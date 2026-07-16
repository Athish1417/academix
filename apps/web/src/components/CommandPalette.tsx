import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LogOut,
  Moon,
  Search,
  Sun,
  Monitor,
  CornerDownLeft,
} from 'lucide-react';
import { useUiStore } from '@/store/ui.store';
import { usePermissions } from '@/hooks/usePermissions';
import { useAuth } from '@/hooks/useAuth';
import { NAV_SECTIONS } from '@/constants/nav';
import { cn } from '@/utils/cn';

export function CommandPalette() {
  const open = useUiStore((s) => s.commandOpen);
  const setOpen = useUiStore((s) => s.setCommandOpen);
  const toggle = useUiStore((s) => s.toggleCommand);
  const setTheme = useUiStore((s) => s.setTheme);
  const navigate = useNavigate();
  const { has } = usePermissions();
  const { logout } = useAuth();

  // Global ⌘K / Ctrl+K shortcut.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        toggle();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [toggle]);

  const run = (fn: () => void) => {
    setOpen(false);
    // Defer to let the dialog close animation start cleanly.
    requestAnimationFrame(fn);
  };

  const navItems = NAV_SECTIONS.flatMap((section) =>
    section.items
      .filter((item) => !item.comingSoon && (!item.permission || has(item.permission)))
      .map((item) => ({ ...item, section: section.title })),
  );

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="fixed inset-0 z-[60] bg-slate-950/50 backdrop-blur-[3px]"
              />
            </DialogPrimitive.Overlay>
            <DialogPrimitive.Content
              asChild
              forceMount
              aria-label="Command palette"
              aria-describedby={undefined}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.97, y: -8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, y: -4 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="fixed left-1/2 top-[18vh] z-[61] w-[92vw] max-w-xl -translate-x-1/2"
              >
                <DialogPrimitive.Title className="sr-only">
                  Command palette
                </DialogPrimitive.Title>
                <Command
                  loop
                  className="glass overflow-hidden rounded-2xl border border-border shadow-xl"
                >
                  <div className="flex items-center gap-2.5 border-b border-border px-4">
                    <Search className="size-4 shrink-0 text-muted-foreground" />
                    <Command.Input
                      autoFocus
                      placeholder="Search pages, actions…"
                      className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                    />
                    <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:block">
                      ESC
                    </kbd>
                  </div>

                  <Command.List className="max-h-[52vh] overflow-y-auto p-2">
                    <Command.Empty className="py-8 text-center text-sm text-muted-foreground">
                      No results found.
                    </Command.Empty>

                    <Command.Group
                      heading="Navigation"
                      className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-muted-foreground"
                    >
                      {navItems.map((item) => (
                        <Item
                          key={item.to}
                          onSelect={() => run(() => navigate(item.to))}
                        >
                          <item.icon className="size-4 text-muted-foreground" />
                          {item.label}
                          <span className="ml-auto text-xs text-muted-foreground">
                            {item.section}
                          </span>
                        </Item>
                      ))}
                    </Command.Group>

                    <Command.Group
                      heading="Theme"
                      className="mt-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-muted-foreground"
                    >
                      <Item onSelect={() => run(() => setTheme('light'))}>
                        <Sun className="size-4 text-muted-foreground" />
                        Light theme
                      </Item>
                      <Item onSelect={() => run(() => setTheme('dark'))}>
                        <Moon className="size-4 text-muted-foreground" />
                        Dark theme
                      </Item>
                      <Item onSelect={() => run(() => setTheme('system'))}>
                        <Monitor className="size-4 text-muted-foreground" />
                        System theme
                      </Item>
                    </Command.Group>

                    <Command.Group
                      heading="Account"
                      className="mt-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-muted-foreground"
                    >
                      <Item onSelect={() => run(() => void logout())}>
                        <LogOut className="size-4 text-muted-foreground" />
                        Sign out
                      </Item>
                    </Command.Group>
                  </Command.List>

                  <div className="flex items-center justify-between border-t border-border px-3 py-2 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <CornerDownLeft className="size-3" /> to select
                    </span>
                    <span>Academix Command</span>
                  </div>
                </Command>
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}

function Item({
  children,
  onSelect,
  className,
}: {
  children: React.ReactNode;
  onSelect: () => void;
  className?: string;
}) {
  return (
    <Command.Item
      onSelect={onSelect}
      className={cn(
        'flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none transition-colors',
        'data-[selected=true]:bg-primary data-[selected=true]:text-primary-foreground data-[selected=true]:[&_svg]:text-primary-foreground',
        className,
      )}
    >
      {children}
    </Command.Item>
  );
}
