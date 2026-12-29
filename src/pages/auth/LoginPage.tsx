import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useLogin } from '@/hooks/useAuth';
import { ApiClientError } from '@/lib/api-error';
import { normalizeEthiopianPhone } from '@/utils/phone';

const loginSchema = z.object({
  phone: z
    .string()
    .trim()
    .refine((value) => normalizeEthiopianPhone(value) !== null, 'Enter a valid phone number'),
  password: z.string().min(8, 'Enter at least 8 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

// Text comes from the error code, never from the server message (docs/06-frontend-ui.md 6.6).
// TODO: move to the English and Amharic string table when it exists (NFR-54).
function messageFor(error: unknown): string {
  if (!(error instanceof ApiClientError)) return 'Something went wrong. Try again.';
  switch (error.errorCode) {
    case 'INVALID_CREDENTIALS':
      return 'Wrong phone number or password.';
    case 'ACCOUNT_LOCKED':
      return 'Account locked. Try again later.';
    case 'ACCOUNT_SUSPENDED':
      return 'This account is suspended. Contact support.';
    case 'RATE_LIMITED':
      return 'Too many tries. Wait a few minutes.';
    case 'NETWORK_ERROR':
      return 'No internet connection. Check your connection and try again.';
    case 'TIMEOUT':
      return 'The request took too long. Try again.';
    default:
      return error.requestId
        ? `Something went wrong on our side. Try again. Reference: ${error.requestId}.`
        : 'Something went wrong. Try again.';
  }
}

export default function LoginPage() {
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const result = await login.mutateAsync({
        phone: normalizeEthiopianPhone(values.phone) ?? values.phone,
        password: values.password,
      });
      if ('mfaRequired' in result) {
        // TODO: the TOTP step (FR-033, docs/06-frontend-ui.md 6.4.4) is not built yet.
        setError('root', { message: 'Two-step verification is required. It is not built yet.' });
      }
    } catch (error) {
      setError('root', { message: messageFor(error) });
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        <h1 className="text-lg font-semibold mb-4 text-foreground">Sign in</h1>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-1">
            <label htmlFor="phone" className="text-sm font-medium text-foreground">
              Phone number
            </label>
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="09XXXXXXXX"
              aria-invalid={errors.phone ? true : undefined}
              aria-describedby={errors.phone ? 'phone-error' : undefined}
              className="w-full rounded-md border border-input px-3 py-2 text-sm bg-background"
              {...register('phone')}
            />
            {errors.phone && (
              <p id="phone-error" className="text-destructive text-xs">
                {errors.phone.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="password" className="text-sm font-medium text-foreground">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? 'password-error' : undefined}
              className="w-full rounded-md border border-input px-3 py-2 text-sm bg-background"
              {...register('password')}
            />
            {errors.password && (
              <p id="password-error" className="text-destructive text-xs">
                {errors.password.message}
              </p>
            )}
          </div>

          {errors.root && (
            <p role="alert" className="text-destructive text-sm">
              {errors.root.message}
            </p>
          )}

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
