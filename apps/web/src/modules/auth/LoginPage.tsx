import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AtSign, Eye, EyeOff, Lock, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { toast } from '@/components/ui/toaster';
import { useLogin } from './useLogin';
import { getErrorMessage } from '@/utils/guards';
import { PATHS } from '@/routes/paths';
import { cn } from '@/utils/cn';

const schema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

type FormValues = z.infer<typeof schema>;

export function LoginPage() {
  const login = useLogin();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: 'super_admin@academix.dev',
      password: '',
    },
  });

  const onSubmit = handleSubmit((values) => {
    login.mutate(values, {
      onSuccess: (user) => {
        toast.success(`Welcome back, ${user.full_name.split(' ')[0]}`);
        const from = params.get('from');
        navigate(from ? decodeURIComponent(from) : PATHS.dashboard, {
          replace: true,
        });
      },
      onError: (err) => {
        toast.error('Sign in failed', {
          description: getErrorMessage(err, 'Invalid email or password.'),
        });
      },
    });
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="mb-8 flex items-center justify-between">
        <Logo className="lg:hidden" />
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Sign in to Academix
        </h1>
        <p className="text-sm text-muted-foreground">
          Welcome back. Enter your credentials to access the console.
        </p>
      </div>

      <form onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@school.edu"
            leftIcon={<AtSign />}
            invalid={!!errors.email}
            {...register('email')}
          />
          {errors.email && (
            <p className="text-xs font-medium text-destructive">
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <button
              type="button"
              className="text-xs font-medium text-primary hover:underline"
              onClick={() =>
                toast.info('Contact your administrator to reset your password.')
              }
            >
              Forgot password?
            </button>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              leftIcon={<Lock />}
              invalid={!!errors.password}
              className="pr-10"
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="text-xs font-medium text-destructive">
              {errors.password.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="gradient"
          size="lg"
          className="w-full"
          loading={login.isPending}
        >
          {!login.isPending && <LogIn className="size-4" />}
          Sign in
        </Button>
      </form>

      {/* Dev seed hint */}
      <div
        className={cn(
          'mt-6 rounded-xl border border-dashed border-border bg-muted/40 p-3.5 text-xs',
        )}
      >
        <p className="font-medium text-foreground">Dev seed login</p>
        <p className="mt-1 text-muted-foreground">
          <span className="font-mono">super_admin@academix.dev</span> ·{' '}
          <span className="font-mono">Academix@123</span>
        </p>
      </div>
    </motion.div>
  );
}
