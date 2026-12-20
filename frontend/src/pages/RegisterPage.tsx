import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { describeError, fieldErrors, type FieldErrors } from "../api/errors";
import { useAuth } from "../auth/useAuth";
import { TextField } from "../components/TextField";
import { AuthLayout } from "./AuthLayout";

export default function RegisterPage() {
  const { register } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [instagram, setInstagram] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrors({});
    setFormError(null);
    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        instagram_username: instagram.trim(),
      });
      // PublicOnly redirects to the home page once the user is authenticated.
    } catch (caught) {
      const fields = fieldErrors(caught);
      setErrors(fields);
      if (Object.keys(fields).length === 0) setFormError(describeError(caught, "register"));
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="ثبت‌نام" subtitle="در چند ثانیه حساب بساز.">
      <form onSubmit={handleSubmit} className="form" noValidate>
        {formError && (
          <p role="alert" className="form-error">
            {formError}
          </p>
        )}
        <TextField
          label="نام و نام خانوادگی"
          name="full_name"
          autoComplete="name"
          required
          maxLength={150}
          value={fullName}
          error={errors.full_name}
          onChange={(e) => setFullName(e.target.value)}
        />
        <TextField
          label="ایمیل"
          type="email"
          name="email"
          autoComplete="email"
          ltr
          required
          maxLength={254}
          value={email}
          error={errors.email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <TextField
          label="نام کاربری اینستاگرام (اختیاری)"
          name="instagram_username"
          autoComplete="off"
          ltr
          maxLength={30}
          value={instagram}
          error={errors.instagram_username}
          onChange={(e) => setInstagram(e.target.value)}
        />
        <TextField
          label="رمز عبور"
          type="password"
          name="password"
          autoComplete="new-password"
          ltr
          required
          maxLength={128}
          value={password}
          error={errors.password}
          hint="حداقل ۸ کاراکتر"
          onChange={(e) => setPassword(e.target.value)}
        />
        <button
          type="submit"
          className="button button-primary"
          disabled={submitting || !fullName || !email || !password}
        >
          {submitting ? "در حال ساخت حساب…" : "ثبت‌نام"}
        </button>
      </form>
      <p className="auth-switch">
        قبلا ثبت‌نام کرده‌ای؟ <Link to="/login">ورود</Link>
      </p>
    </AuthLayout>
  );
}
