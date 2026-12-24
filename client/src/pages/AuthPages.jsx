import { Link, useLocation } from 'react-router-dom';
import { Button } from '../components/ui/Button.jsx';
import { FormError } from '../components/ui/Dialog.jsx';
import { PasswordField, TextField } from '../components/ui/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useForm } from '../hooks/useForm.js';

function AuthForm({ title, form, submitLabel, alternative, children }) {
  return (
    <>
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      <form onSubmit={form.handleSubmit} className="mt-6 space-y-4">
        {form.formError && <FormError message={form.formError} />}
        {children}
        <Button type="submit" busy={form.submitting} className="w-full">
          {submitLabel}
        </Button>
      </form>
      <p className="mt-6 text-sm text-muted">{alternative}</p>
    </>
  );
}

function SwitchLink({ to, children }) {
  const { state } = useLocation();
  return (
    <Link to={to} state={state} className="font-medium text-accent hover:underline">
      {children}
    </Link>
  );
}

export function LoginPage() {
  const { logIn } = useAuth();
  const form = useForm({ email: '', password: '' }, logIn);
  return (
    <AuthForm
      title="Sign in"
      form={form}
      submitLabel="Sign in"
      alternative={
        <>
          New to CloudOps?{' '}
          <SwitchLink to="/register">Create an account</SwitchLink>
        </>
      }
    >
      <TextField label="Email" type="email" autoComplete="email" required {...form.field('email')} />
      <PasswordField label="Password" autoComplete="current-password" required {...form.field('password')} />
    </AuthForm>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const form = useForm({ name: '', email: '', password: '' }, register);
  return (
    <AuthForm
      title="Create an account"
      form={form}
      submitLabel="Create account"
      alternative={
        <>
          Already have an account?{' '}
          <SwitchLink to="/login">Sign in</SwitchLink>
        </>
      }
    >
      <TextField label="Name" autoComplete="name" required maxLength={80} {...form.field('name')} />
      <TextField label="Email" type="email" autoComplete="email" required {...form.field('email')} />
      <PasswordField label="Password" autoComplete="new-password" required minLength={8} hint="At least 8 characters" {...form.field('password')} />
    </AuthForm>
  );
}
