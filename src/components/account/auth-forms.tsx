"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useState } from "react";
import { EASE } from "@/lib/motion";
import { useLocale } from "@/components/providers/locale-provider";
import {
  loginAction,
  registerAction,
  requestPasswordResetAction,
} from "@/server/actions/auth";
import { Button, ButtonArrow } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";

/**
 * Authentication forms.
 *
 * Sign-in is genuinely optional throughout the site, so these pages always keep
 * the guest route visible rather than presenting an account as a toll gate.
 * Server errors are surfaced as dictionary keys and translated here, so no
 * English ever leaks into the interface.
 */

function useErrorText() {
  const { dict } = useLocale();

  return (code?: string) => {
    if (!code) return undefined;
    switch (code) {
      case "required":
        return dict.errors.required;
      case "bad_credentials":
        return dict.errors.badCredentials;
      case "email_taken":
        return dict.errors.emailTaken;
      case "password_too_short":
        return dict.errors.passwordTooShort;
      case "unauthorized":
        return dict.errors.unauthorized;
      default:
        if (code.includes("email")) return dict.errors.invalidEmail;
        if (code.includes("phone")) return dict.errors.invalidPhone;
        return dict.errors.formInvalid;
    }
  };
}

function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <motion.p
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE.outQuint }}
      role="alert"
      className="mb-7 border-s-2 border-danger bg-canvas/60 px-5 py-3.5 text-[0.9375rem] text-danger"
    >
      {message}
    </motion.p>
  );
}

/* ==========================================================================
   Login
   ========================================================================== */

export function LoginForm() {
  const { dict, href } = useLocale();
  const router = useRouter();
  const text = useErrorText();

  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setErrors({});

    const result = await loginAction(values);

    if (result.ok) {
      router.push(href("/compte"));
      router.refresh();
      return;
    }

    setErrors(result.errors);
    setBusy(false);
  };

  return (
    <form onSubmit={submit} noValidate className="max-w-md">
      <FormError message={text(errors._form)} />

      <div className="flex flex-col gap-8">
        <TextField
          label={dict.account.email}
          type="email"
          value={values.email}
          onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
          error={text(errors.email)}
          autoComplete="email"
          className="numeral"
          required
        />
        <TextField
          label={dict.account.password}
          type="password"
          value={values.password}
          onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))}
          error={text(errors.password)}
          autoComplete="current-password"
          required
        />
      </div>

      <Button type="submit" size="lg" disabled={busy} className="mt-10 w-full">
        {busy ? dict.common.loading : dict.account.loginCta}
        <ButtonArrow />
      </Button>

      <div className="mt-8 flex flex-col gap-3 text-[0.875rem] text-stone">
        <Link
          href={href("/compte/mot-de-passe")}
          className="underline underline-offset-4 transition-colors hover:text-ink"
        >
          {dict.account.forgotPassword}
        </Link>
        <p>
          {dict.account.loginNoAccount}{" "}
          <Link
            href={href("/compte/inscription")}
            className="text-ink underline underline-offset-4 transition-opacity hover:opacity-60"
          >
            {dict.account.register}
          </Link>
        </p>
        <p className="mt-2 border-t border-line pt-5 text-mist">
          {dict.checkout.guestNote}{" "}
          <Link
            href={href("/panier")}
            className="text-ink underline underline-offset-4 transition-opacity hover:opacity-60"
          >
            {dict.account.loginGuest}
          </Link>
        </p>
      </div>
    </form>
  );
}

/* ==========================================================================
   Register
   ========================================================================== */

export function RegisterForm() {
  const { dict, href } = useLocale();
  const router = useRouter();
  const text = useErrorText();

  const [values, setValues] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((current) => ({ ...current, [key]: e.target.value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setErrors({});

    const result = await registerAction(values);

    if (result.ok) {
      router.push(href("/compte"));
      router.refresh();
      return;
    }

    setErrors(result.errors);
    setBusy(false);
  };

  return (
    <form onSubmit={submit} noValidate className="max-w-xl">
      <FormError message={text(errors._form)} />

      <div className="grid gap-8 sm:grid-cols-2">
        <TextField
          label={dict.account.firstName}
          value={values.firstName}
          onChange={set("firstName")}
          error={text(errors.firstName)}
          autoComplete="given-name"
          required
        />
        <TextField
          label={dict.account.lastName}
          value={values.lastName}
          onChange={set("lastName")}
          error={text(errors.lastName)}
          autoComplete="family-name"
          required
        />
        <TextField
          label={dict.account.email}
          type="email"
          value={values.email}
          onChange={set("email")}
          error={text(errors.email)}
          autoComplete="email"
          className="numeral"
          required
          wrapperClassName="sm:col-span-2"
        />
        <TextField
          label={dict.account.phone}
          type="tel"
          value={values.phone}
          onChange={set("phone")}
          error={text(errors.phone)}
          autoComplete="tel"
          className="numeral"
          optional
          optionalLabel={dict.common.optional}
          wrapperClassName="sm:col-span-2"
        />
        <TextField
          label={dict.account.password}
          type="password"
          value={values.password}
          onChange={set("password")}
          error={text(errors.password)}
          hint={dict.account.passwordHint}
          autoComplete="new-password"
          required
          wrapperClassName="sm:col-span-2"
        />
      </div>

      <Button type="submit" size="lg" disabled={busy} className="mt-10">
        {busy ? dict.common.loading : dict.account.registerCta}
        <ButtonArrow />
      </Button>

      <p className="mt-8 text-[0.875rem] text-stone">
        {dict.account.registerHasAccount}{" "}
        <Link
          href={href("/compte/connexion")}
          className="text-ink underline underline-offset-4 transition-opacity hover:opacity-60"
        >
          {dict.account.login}
        </Link>
      </p>
    </form>
  );
}

/* ==========================================================================
   Password reset request
   ========================================================================== */

export function ResetRequestForm() {
  const { dict, href } = useLocale();
  const text = useErrorText();

  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    const result = await requestPasswordResetAction({ email });
    setBusy(false);

    if (result.ok) setSent(true);
    else setErrors(result.errors ?? {});
  };

  if (sent) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE.outQuint }}
        className="max-w-md"
      >
        <p className="border-s-2 border-sage bg-canvas/50 px-5 py-4 text-[0.9375rem] text-stone">
          {dict.account.resetSent}
        </p>
        <Button asChild variant="link" size="inline" className="mt-8">
          <Link href={href("/compte/connexion")}>{dict.account.login}</Link>
        </Button>
      </motion.div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-md">
      <TextField
        label={dict.account.email}
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={text(errors.email)}
        autoComplete="email"
        className="numeral"
        required
      />

      <Button type="submit" size="lg" disabled={busy} className="mt-10 w-full">
        {busy ? dict.common.loading : dict.account.resetCta}
        <ButtonArrow />
      </Button>

      <Button asChild variant="link" size="inline" className="mt-8">
        <Link href={href("/compte/connexion")}>{dict.common.back}</Link>
      </Button>
    </form>
  );
}
