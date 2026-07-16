import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import { NAV_SECTIONS, type NavItem } from '@/constants/nav';
import { usePermissions } from '@/hooks/usePermissions';
import { SimpleTooltip } from '@/components/ui/tooltip';
import { cn } from '@/utils/cn';

/**
 * Shared nav renderer for both the desktop rail and mobile drawer.
 */
export function SidebarNav({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const { has } = usePermissions();

  return (
    <nav className="flex flex-col gap-6">
      {NAV_SECTIONS.map((section) => {
        const visible = section.items.filter(
          (item) => item.comingSoon || !item.permission || has(item.permission),
        );
        if (visible.length === 0) return null;

        return (
          <div key={section.title}>
            {!collapsed && (
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">
                {section.title}
              </p>
            )}
            <ul className="space-y-1">
              {visible.map((item) => (
                <li key={item.to}>
                  <NavItemLink
                    item={item}
                    collapsed={collapsed}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function NavItemLink({
  item,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;

  if (item.comingSoon) {
    const body = (
      <div
        className={cn(
          'flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/40',
          collapsed && 'justify-center px-0',
        )}
      >
        <Icon className="size-[18px] shrink-0" />
        {!collapsed && (
          <>
            <span className="truncate">{item.label}</span>
            <Lock className="ml-auto size-3.5 opacity-70" />
          </>
        )}
      </div>
    );
    return collapsed ? (
      <SimpleTooltip label={`${item.label} · Phase 2`} side="right">
        {body}
      </SimpleTooltip>
    ) : (
      <SimpleTooltip label="Coming in Phase 2" side="right">
        {body}
      </SimpleTooltip>
    );
  }

  const link = (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
          collapsed && 'justify-center px-0',
          isActive
            ? 'bg-sidebar-accent/15 text-white'
            : 'text-sidebar-foreground hover:bg-white/5 hover:text-white',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="sidebar-active"
              className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-sidebar-accent"
              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            />
          )}
          <Icon className="size-[18px] shrink-0" />
          {!collapsed && <span className="truncate">{item.label}</span>}
        </>
      )}
    </NavLink>
  );

  return collapsed ? (
    <SimpleTooltip label={item.label} side="right">
      {link}
    </SimpleTooltip>
  ) : (
    link
  );
}
