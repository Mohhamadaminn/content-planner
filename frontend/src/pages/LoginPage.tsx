import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { describeError } from "../api/errors";
import { useAuth } from "../auth/useAuth";
import { TextField } from "../components/TextField";
import { AuthLayout } from "./AuthLayout";

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await login(email.trim(), password);
      // PublicOnly redirects to the home page once the user is authenticated.
    } catch (caught) {
      setError(describeError(caught, "login"));
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="ورود" subtitle="برای ادامه وارد حسابت شو.">
      <form onSubmit={handleSubmit} className="form" noValidate>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <TextField
          label="ایمیل"
          type="email"
          name="email"
          autoComplete="email"
          ltr
          required
          maxLength={254}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <TextField
          label="رمز عبور"
          type="password"
          name="password"
          autoComplete="current-password"
          ltr
          required
          maxLength={128}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit" className="button button-primary" disabled={submitting || !email || !password}>
          {submitting ? "در حال ورود…" : "ورود"}
        </button>
      </form>
      <p className="auth-switch">
        حساب نداری؟ <Link to="/register">ثبت‌نام</Link>
      </p>
    </AuthLayout>
  );
}
