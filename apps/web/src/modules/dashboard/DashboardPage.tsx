import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  CalendarCheck,
  DollarSign,
  GraduationCap,
  Plus,
  Settings,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { StatCard } from '@/components/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { UserAvatar } from '@/components/ui/avatar';
import { EnrollmentChart, AttendanceChart } from './DashboardCharts';
import { useUsers } from '@/modules/users/hooks';
import { useAuth } from '@/hooks/useAuth';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/constants/roles';
import { PATHS } from '@/routes/paths';
import { formatCurrency, formatRelativeTime } from '@/utils/format';
import { staggerContainer, staggerItem, slideUp } from '@/animations/variants';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

/** Clearly-labeled sample activity — real audit feed lands in a later phase. */
const DEMO_ACTIVITY = [
  { name: 'Ava Thompson', action: 'enrolled in Grade 9-B', at: '-0.02' },
  { name: 'Marcus Reed', action: 'submitted the term timetable', at: '-0.9' },
  { name: 'Priya Nair', action: 'updated the fee structure', at: '-3.5' },
  { name: 'Diego Santos', action: 'marked attendance for Class 7-A', at: '-8' },
  { name: 'Chloe Kim', action: 'added 3 new library titles', at: '-26' },
];

export function DashboardPage() {
  const { user } = useAuth();
  const { has } = usePermissions();

  // Real datum: total users from the list meta.
  const usersQuery = useUsers({ page: 1, page_size: 1 });
  const totalUsers = usersQuery.data?.meta.total ?? 0;
  const loadingUsers = usersQuery.isLoading;

  const firstName = user?.full_name.split(' ')[0] ?? 'there';

  const activity = useMemo(
    () =>
      DEMO_ACTIVITY.map((a) => ({
        ...a,
        timestamp: new Date(
          Date.now() + parseFloat(a.at) * 3_600_000,
        ).toISOString(),
      })),
    [],
  );

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <motion.div variants={slideUp} initial="hidden" animate="show">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
              {greeting()}, {firstName}
            </h1>
            <span className="text-2xl">👋</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Here's what's happening across Academix Demo School today.
          </p>
        </div>
      </motion.div>

      {/* Stat cards */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="show"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Total Users"
          value={totalUsers}
          icon={Users}
          accent="indigo"
          delta={8}
          hint="vs last month"
          loading={loadingUsers}
        />
        <StatCard
          label="Students"
          value={1284}
          icon={GraduationCap}
          accent="green"
          delta={4}
          hint="vs last term"
          demo
        />
        <StatCard
          label="Attendance"
          value={94}
          icon={CalendarCheck}
          accent="blue"
          format={(n) => `${Math.round(n)}%`}
          delta={2}
          hint="this week"
          demo
        />
        <StatCard
          label="Revenue"
          value={486000}
          icon={DollarSign}
          accent="orange"
          format={(n) => formatCurrency(n)}
          delta={-3}
          hint="vs last month"
          demo
        />
      </motion.div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <motion.div
          variants={slideUp}
          initial="hidden"
          animate="show"
          className="lg:col-span-2"
        >
          <Card className="h-full">
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Enrollment trend</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  New admissions over the last 8 months
                </p>
              </div>
              <Badge variant="outline">Demo</Badge>
            </CardHeader>
            <CardContent>
              <EnrollmentChart />
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={slideUp} initial="hidden" animate="show">
          <Card className="h-full">
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Weekly attendance</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  Present vs absent
                </p>
              </div>
              <Badge variant="outline">Demo</Badge>
            </CardHeader>
            <CardContent>
              <AttendanceChart />
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Activity + side rail */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Recent activity */}
        <motion.div
          variants={slideUp}
          initial="hidden"
          animate="show"
          className="lg:col-span-2"
        >
          <Card className="h-full">
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="flex items-center gap-2">
                <Activity className="size-4 text-primary" />
                Recent activity
              </CardTitle>
              <Badge variant="outline">Demo</Badge>
            </CardHeader>
            <CardContent className="space-y-1">
              {activity.map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * i }}
                  className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/50"
                >
                  <UserAvatar name={item.name} className="size-9" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">
                      <span className="font-medium">{item.name}</span>{' '}
                      <span className="text-muted-foreground">
                        {item.action}
                      </span>
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatRelativeTime(item.timestamp)}
                  </span>
                </motion.div>
              ))}
            </CardContent>
          </Card>
        </motion.div>

        {/* Quick actions + AI insight */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="show"
          className="space-y-4"
        >
          <motion.div variants={staggerItem}>
            <Card>
              <CardHeader>
                <CardTitle>Quick actions</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2">
                {has(PERMISSIONS.userCreate) && (
                  <QuickAction
                    to={PATHS.users}
                    icon={UserPlus}
                    label="Add a user"
                    description="Invite a team member"
                  />
                )}
                {has(PERMISSIONS.roleRead) && (
                  <QuickAction
                    to={PATHS.roles}
                    icon={ShieldCheck}
                    label="Manage roles"
                    description="Configure access"
                  />
                )}
                {has(PERMISSIONS.settingRead) && (
                  <QuickAction
                    to={PATHS.settings}
                    icon={Settings}
                    label="Settings"
                    description="Institution preferences"
                  />
                )}
                {!has(PERMISSIONS.userCreate) &&
                  !has(PERMISSIONS.roleRead) &&
                  !has(PERMISSIONS.settingRead) && (
                    <p className="px-1 py-2 text-sm text-muted-foreground">
                      No quick actions available for your role.
                    </p>
                  )}
              </CardContent>
            </Card>
          </motion.div>

          {/* AI insight */}
          <motion.div variants={staggerItem}>
            <Card className="relative overflow-hidden border-primary/20">
              <div className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-primary/20 blur-3xl" />
              <CardContent className="relative p-5">
                <div className="flex items-center gap-2">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                    <Sparkles className="size-4" />
                  </div>
                  <span className="text-sm font-semibold">AI Insight</span>
                  <Badge variant="default" className="ml-auto">
                    Preview
                  </Badge>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">
                  Attendance in{' '}
                  <span className="font-medium text-foreground">Grade 7-A</span>{' '}
                  is trending 6% below average. Consider a check-in with the
                  class teacher.
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-3 px-2 text-primary"
                  disabled
                >
                  Explore insights
                  <ArrowRight className="size-3.5" />
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

function QuickAction({
  to,
  icon: Icon,
  label,
  description,
}: {
  to: string;
  icon: typeof Plus;
  label: string;
  description: string;
}) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-3 rounded-xl border border-border p-3 transition-all hover:border-primary/40 hover:bg-muted/40"
    >
      <div className="flex size-9 items-center justify-center rounded-lg bg-secondary text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
        <Icon className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="truncate text-xs text-muted-foreground">{description}</p>
      </div>
      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
    </Link>
  );
}
