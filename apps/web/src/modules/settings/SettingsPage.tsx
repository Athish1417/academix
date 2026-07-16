import { Monitor, Moon, Sun, Building2, UserRound, Palette } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { UserAvatar } from '@/components/ui/avatar';
import { useUiStore, type Theme } from '@/store/ui.store';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/utils/cn';

const THEMES: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

export function SettingsPage() {
  const { user } = useAuth();
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Personalize your workspace and review your account."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Appearance */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="size-4 text-primary" />
              Appearance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Label className="text-muted-foreground">Theme</Label>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {THEMES.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => setTheme(value)}
                  className={cn(
                    'flex flex-col items-start gap-3 rounded-xl border p-4 text-left transition-all',
                    theme === value
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-border hover:border-primary/40',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-9 items-center justify-center rounded-lg',
                      theme === value
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary text-foreground',
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-xs text-muted-foreground">
                      {value === 'system' ? 'Match your device' : `Always ${label.toLowerCase()}`}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Profile */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserRound className="size-4 text-primary" />
              Your account
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <UserAvatar
                name={user?.full_name ?? 'User'}
                src={user?.avatar_url}
                className="size-12"
              />
              <div className="min-w-0">
                <p className="truncate font-medium">{user?.full_name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {user?.email}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {user?.is_super_admin && <Badge variant="info">Super admin</Badge>}
              {user?.roles.map((r) => (
                <Badge key={r.id} variant="outline">
                  {r.label}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Institution (read-only placeholder) */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="size-4 text-primary" />
              Institution
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="inst-name">Name</Label>
              <Input id="inst-name" defaultValue="Academix Demo School" disabled />
            </div>
            <div className="space-y-2">
              <Label htmlFor="inst-tz">Timezone</Label>
              <Input id="inst-tz" defaultValue="UTC" disabled />
            </div>
            <p className="text-xs text-muted-foreground sm:col-span-2">
              Institution management arrives in a later phase. These fields are
              read-only for now.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
