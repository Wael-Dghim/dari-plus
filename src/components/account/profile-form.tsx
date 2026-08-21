"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { PublicCustomer } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { EASE } from "@/lib/motion";
import { useLocale } from "@/components/providers/locale-provider";
import { updateProfileAction } from "@/server/actions/auth";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";

export function ProfileForm({ customer }: { customer: PublicCustomer }) {
  const { dict, locale } = useLocale();

  const [values, setValues] = useState({
    firstName: customer.firstName,
    lastName: customer.lastName,
    phone: customer.phone ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setSaved(false);
    setValues((current) => ({ ...current, [key]: e.target.value }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setErrors({});

    const result = await updateProfileAction(values);
    setBusy(false);

    if (result.ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3500);
    } else {
      setErrors(result.errors);
    }
  };

  return (
    <div className="grid gap-14 lg:grid-cols-[1fr_1fr] lg:gap-20">
      <form onSubmit={submit} noValidate>
        <h2 className="label-eyebrow mb-8 text-mist">{dict.account.profileTitle}</h2>

        <div className="grid gap-8 sm:grid-cols-2">
          <TextField
            label={dict.account.firstName}
            value={values.firstName}
            onChange={set("firstName")}
            error={errors.firstName ? dict.errors.required : undefined}
            autoComplete="given-name"
            required
          />
          <TextField
            label={dict.account.lastName}
            value={values.lastName}
            onChange={set("lastName")}
            error={errors.lastName ? dict.errors.required : undefined}
            autoComplete="family-name"
            required
          />
          <TextField
            label={dict.account.phone}
            type="tel"
            value={values.phone}
            onChange={set("phone")}
            error={errors.phone ? dict.errors.invalidPhone : undefined}
            autoComplete="tel"
            className="numeral"
            optional
            optionalLabel={dict.common.optional}
            wrapperClassName="sm:col-span-2"
          />
        </div>

        <div className="mt-10 flex items-center gap-6">
          <Button type="submit" disabled={busy}>
            {busy ? dict.common.loading : dict.common.save}
          </Button>

          <AnimatePresence>
            {saved ? (
              <motion.p
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.32, ease: EASE.outQuint }}
                role="status"
                className="text-[0.875rem] text-sage"
              >
                {dict.account.profileSaved}
              </motion.p>
            ) : null}
          </AnimatePresence>
        </div>
      </form>

      {/* Read-only identity — email changes need verification, which isn't
          built, so the field is shown rather than offered as editable. */}
      <div>
        <h2 className="label-eyebrow mb-8 text-mist">{dict.account.email}</h2>
        <dl className="border-t border-line">
          <div className="flex items-baseline justify-between gap-4 border-b border-line py-4">
            <dt className="text-[0.9375rem] text-stone">{dict.account.email}</dt>
            <dd className="numeral text-[0.9375rem] text-ink">{customer.email}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-b border-line py-4">
            <dt className="text-[0.9375rem] text-stone">{dict.common.date}</dt>
            <dd className="numeral text-[0.9375rem] text-ink">
              {formatDate(customer.createdAt, locale)}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
