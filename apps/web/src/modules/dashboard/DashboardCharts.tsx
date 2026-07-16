import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useThemeColors } from '@/hooks/useThemeColors';

const ENROLLMENT = [
  { month: 'Dec', students: 980 },
  { month: 'Jan', students: 1040 },
  { month: 'Feb', students: 1075 },
  { month: 'Mar', students: 1120 },
  { month: 'Apr', students: 1150 },
  { month: 'May', students: 1210 },
  { month: 'Jun', students: 1248 },
  { month: 'Jul', students: 1284 },
];

const ATTENDANCE = [
  { day: 'Mon', present: 1180, absent: 104 },
  { day: 'Tue', present: 1205, absent: 79 },
  { day: 'Wed', present: 1150, absent: 134 },
  { day: 'Thu', present: 1220, absent: 64 },
  { day: 'Fri', present: 1090, absent: 194 },
];

const AXIS_TICK = { fontSize: 12 } as const;

function ChartTooltipStyle(border: string) {
  return {
    borderRadius: 12,
    border: `1px solid ${border}`,
    background: 'hsl(var(--popover))',
    color: 'hsl(var(--popover-foreground))',
    fontSize: 12,
    boxShadow: '0 12px 32px -8px rgb(0 0 0 / 0.2)',
  } as const;
}

export function EnrollmentChart() {
  const c = useThemeColors();
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={ENROLLMENT} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="enrollFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c.primary} stopOpacity={0.35} />
            <stop offset="100%" stopColor={c.primary} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="4 4" stroke={c.border} vertical={false} />
        <XAxis
          dataKey="month"
          stroke={c['muted-foreground']}
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          stroke={c['muted-foreground']}
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          width={48}
        />
        <Tooltip
          contentStyle={ChartTooltipStyle(c.border)}
          cursor={{ stroke: c.primary, strokeWidth: 1, strokeDasharray: '4 4' }}
        />
        <Area
          type="monotone"
          dataKey="students"
          stroke={c.primary}
          strokeWidth={2.5}
          fill="url(#enrollFill)"
          dot={false}
          activeDot={{ r: 5, strokeWidth: 0 }}
          animationDuration={900}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function AttendanceChart() {
  const c = useThemeColors();
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={ATTENDANCE} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="4 4" stroke={c.border} vertical={false} />
        <XAxis
          dataKey="day"
          stroke={c['muted-foreground']}
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          stroke={c['muted-foreground']}
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          width={48}
        />
        <Tooltip
          contentStyle={ChartTooltipStyle(c.border)}
          cursor={{ fill: c.border, opacity: 0.3 }}
        />
        <Legend
          wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
          iconType="circle"
        />
        <Bar
          dataKey="present"
          name="Present"
          fill={c.success}
          radius={[6, 6, 0, 0]}
          maxBarSize={26}
          animationDuration={800}
        />
        <Bar
          dataKey="absent"
          name="Absent"
          fill={c.warning}
          radius={[6, 6, 0, 0]}
          maxBarSize={26}
          animationDuration={800}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
