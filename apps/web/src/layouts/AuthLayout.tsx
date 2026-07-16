import { Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GraduationCap, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { Logo } from '@/components/Logo';

const HIGHLIGHTS = [
  { icon: Users, label: 'Unified people & role management' },
  { icon: ShieldCheck, label: 'Granular RBAC across every module' },
  { icon: Sparkles, label: 'AI insights woven through the workflow' },
];

/** Split auth layout: branded animated panel + form outlet. */
export function AuthLayout() {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-sidebar lg:flex lg:flex-col lg:justify-between lg:p-12">
        {/* Animated aurora gradients */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 -top-24 size-[28rem] rounded-full bg-indigo-600/40 blur-[100px] animate-aurora-slow" />
          <div className="absolute -bottom-32 right-0 size-[26rem] rounded-full bg-violet-600/30 blur-[100px] animate-aurora-fast" />
          <div className="absolute right-10 top-24 size-72 rounded-full bg-blue-500/20 blur-[90px] animate-aurora-slow" />
          <div className="absolute inset-0 bg-grid-slate bg-[size:36px_36px] opacity-[0.04]" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative"
        >
          <Logo onDark />
        </motion.div>

        <div className="relative">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/80"
          >
            <GraduationCap className="size-3.5" />
            Phase 1 · Foundation
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.18 }}
            className="max-w-md text-4xl font-semibold leading-tight tracking-tight text-white"
          >
            The operating system for modern schools.
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.26 }}
            className="mt-4 max-w-md text-base text-sidebar-foreground/70"
          >
            Academix unifies people, academics, and operations into one calm,
            fast, AI-native workspace.
          </motion.p>

          <ul className="mt-8 space-y-3">
            {HIGHLIGHTS.map((item, i) => (
              <motion.li
                key={item.label}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.34 + i * 0.08 }}
                className="flex items-center gap-3 text-sm text-white/85"
              >
                <span className="flex size-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-sidebar-accent">
                  <item.icon className="size-4" />
                </span>
                {item.label}
              </motion.li>
            ))}
          </ul>
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="relative text-xs text-sidebar-foreground/50"
        >
          © {new Date().getFullYear()} Academix. Premium School ERP.
        </motion.p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
