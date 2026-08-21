"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { Address } from "@/lib/types";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/locale-provider";
import {
  addAddressAction,
  deleteAddressAction,
  setDefaultAddressAction,
} from "@/server/actions/account";
import { Button, ButtonArrow } from "@/components/ui/button";
import { CheckboxField, TextField } from "@/components/ui/field";

/**
 * Address book.
 *
 * Optimistic on delete and default-switching — the list is short and the
 * operations are cheap, so waiting on a round trip to move a "default" marker
 * would be the slowest part of the interaction.
 */
export function AddressBook({ initial }: { initial: Address[] }) {
  const { dict } = useLocale();

  const [addresses, setAddresses] = useState(initial);
  const [adding, setAdding] = useState(initial.length === 0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const [values, setValues] = useState({
    label: "",
    street: "",
    city: "",
    postalCode: "",
    country: "Tunisie",
    isDefault: false,
  });

  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((current) => ({
      ...current,
      [key]: key === "isDefault" ? e.target.checked : e.target.value,
    }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setErrors({});

    const result = await addAddressAction(values);
    setBusy(false);

    if (result.ok) {
      setAddresses(result.addresses);
      setAdding(false);
      setValues({
        label: "",
        street: "",
        city: "",
        postalCode: "",
        country: "Tunisie",
        isDefault: false,
      });
    } else {
      setErrors(result.errors);
    }
  };

  const remove = async (id: string) => {
    setAddresses((current) => current.filter((a) => a.id !== id));
    const result = await deleteAddressAction(id);
    if (result.ok) setAddresses(result.addresses);
  };

  const makeDefault = async (id: string) => {
    setAddresses((current) =>
      current.map((a) => ({ ...a, isDefault: a.id === id })),
    );
    const result = await setDefaultAddressAction(id);
    if (result.ok) setAddresses(result.addresses);
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-between gap-6">
        <h2 className="label-eyebrow text-mist">{dict.account.addressesTitle}</h2>
        {!adding ? (
          <Button variant="link" size="inline" onClick={() => setAdding(true)}>
            {dict.account.addAddress}
            <ButtonArrow />
          </Button>
        ) : null}
      </div>

      {/* --- List --------------------------------------------------------- */}
      {addresses.length ? (
        <ul className="grid gap-4 sm:grid-cols-2">
          <AnimatePresence initial={false}>
            {addresses.map((address) => (
              <motion.li
                key={address.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.34, ease: EASE.outQuint }}
                className={cn(
                  "flex flex-col border p-6 transition-colors duration-300",
                  address.isDefault ? "border-ink" : "border-line",
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <p className="label-meta text-ink">{address.label}</p>
                  {address.isDefault ? (
                    <span className="label-meta text-brass">{dict.account.defaultAddress}</span>
                  ) : null}
                </div>

                <address className="mt-4 flex flex-1 flex-col gap-0.5 text-[0.9375rem] not-italic leading-relaxed text-stone">
                  <span>{address.street}</span>
                  <span className="numeral">
                    {address.postalCode} {address.city}
                  </span>
                  <span>{address.country}</span>
                </address>

                <div className="mt-6 flex items-center gap-5">
                  {!address.isDefault ? (
                    <button
                      type="button"
                      onClick={() => makeDefault(address.id)}
                      className="text-[0.8125rem] text-stone underline underline-offset-4 transition-colors hover:text-ink"
                    >
                      {dict.account.setDefault}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => remove(address.id)}
                    className="text-[0.8125rem] text-mist underline underline-offset-4 transition-colors hover:text-danger"
                  >
                    {dict.common.remove}
                  </button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      ) : !adding ? (
        <div className="flex flex-col items-center border border-line py-16 text-center">
          <p className="font-display text-heading text-ink">{dict.account.addressesEmpty}</p>
          <p className="prose-editorial mt-3 text-center">{dict.account.addressesEmptyBody}</p>
          <Button className="mt-8" onClick={() => setAdding(true)}>
            {dict.account.addAddress}
          </Button>
        </div>
      ) : null}

      {/* --- Form --------------------------------------------------------- */}
      <AnimatePresence>
        {adding ? (
          <motion.form
            onSubmit={submit}
            noValidate
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.42, ease: EASE.outQuint }}
            className="overflow-hidden"
          >
            <div className="mt-10 border-t border-line pt-10">
              <div className="grid max-w-2xl gap-8 sm:grid-cols-2">
                <TextField
                  label={dict.account.addressLabel}
                  value={values.label}
                  onChange={set("label")}
                  error={errors.label ? dict.errors.required : undefined}
                  placeholder={dict.account.addressLabelPlaceholder}
                  required
                  wrapperClassName="sm:col-span-2"
                />
                <TextField
                  label={dict.checkout.street}
                  value={values.street}
                  onChange={set("street")}
                  error={errors.street ? dict.errors.required : undefined}
                  autoComplete="street-address"
                  required
                  wrapperClassName="sm:col-span-2"
                />
                <TextField
                  label={dict.checkout.city}
                  value={values.city}
                  onChange={set("city")}
                  error={errors.city ? dict.errors.required : undefined}
                  autoComplete="address-level2"
                  required
                />
                <TextField
                  label={dict.checkout.postalCode}
                  value={values.postalCode}
                  onChange={set("postalCode")}
                  error={errors.postalCode ? dict.errors.required : undefined}
                  autoComplete="postal-code"
                  className="numeral"
                  required
                />
                <TextField
                  label={dict.checkout.country}
                  value={values.country}
                  onChange={set("country")}
                  autoComplete="country-name"
                  required
                  wrapperClassName="sm:col-span-2"
                />
              </div>

              <div className="mt-7">
                <CheckboxField
                  checked={values.isDefault}
                  onChange={set("isDefault")}
                  label={dict.account.setDefault}
                />
              </div>

              <div className="mt-9 flex items-center gap-6">
                <Button type="submit" disabled={busy}>
                  {busy ? dict.common.loading : dict.common.save}
                </Button>
                {addresses.length ? (
                  <Button
                    type="button"
                    variant="link"
                    size="inline"
                    onClick={() => setAdding(false)}
                  >
                    {dict.common.cancel}
                  </Button>
                ) : null}
              </div>
            </div>
          </motion.form>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
