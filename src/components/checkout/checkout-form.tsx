"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import type { Cart, PublicCustomer } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { EASE } from "@/lib/motion";
import { cn, uid } from "@/lib/utils";
import { useCart } from "@/components/providers/cart-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { submitCheckoutAction } from "@/server/actions/checkout";
import { Button, ButtonArrow } from "@/components/ui/button";
import { TextAreaField, TextField } from "@/components/ui/field";
import { Reveal } from "@/components/motion/reveal";

/**
 * Checkout.
 *
 * Guest by default — no account is required at any point. Three labelled
 * sections on one page rather than a multi-step flow: at this basket size,
 * paging the customer through three screens costs more than it clarifies.
 *
 * Duplicate submission is guarded twice: the button disables while in flight,
 * and an idempotency key generated once per mount means even a double-fire
 * resolves to a single order server-side.
 */
export function CheckoutForm({
  cart,
  customer,
  cardAvailable,
}: {
  cart: Cart;
  customer: PublicCustomer | null;
  cardAvailable: boolean;
}) {
  const { dict, L, locale, href } = useLocale();
  const router = useRouter();
  const { clear } = useCart();

  // Stable for the life of this form — the whole point is that a retry reuses it.
  const idempotencyKey = useRef(uid("chk")).current;

  const [values, setValues] = useState({
    firstName: customer?.firstName ?? "",
    lastName: customer?.lastName ?? "",
    email: customer?.email ?? "",
    phone: customer?.phone ?? "",
    company: "",
    street: "",
    city: "",
    postalCode: "",
    country: "Tunisie",
    notes: "",
  });

  const [paymentMethod, setPaymentMethod] = useState<"offline" | "card">("offline");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const set = (key: keyof typeof values) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => setValues((current) => ({ ...current, [key]: event.target.value }));

  const errorFor = (key: string) => {
    const code = errors[key];
    if (!code) return undefined;
    if (code === "required") return dict.errors.required;
    if (code.includes("email")) return dict.errors.invalidEmail;
    if (code.includes("phone")) return dict.errors.invalidPhone;
    return dict.errors.formInvalid;
  };

  const formError = useMemo(() => {
    const code = errors._form;
    if (!code) return null;
    if (code === "empty_cart") return dict.checkout.emptyTitle;
    if (code === "out_of_stock") return dict.errors.outOfStock;
    return dict.checkout.errorTitle;
  }, [errors._form, dict]);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setErrors({});

    const result = await submitCheckoutAction({
      ...values,
      paymentMethod,
      locale,
      idempotencyKey,
    });

    if (!result.ok) {
      setErrors(result.errors);
      setSubmitting(false);
      // Bring the first invalid field into view rather than leaving the
      // customer to hunt for the red text.
      requestAnimationFrame(() => {
        document
          .querySelector('[aria-invalid="true"]')
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return;
    }

    // A hosted payment page owns the next step from here.
    if (result.redirectUrl) {
      window.location.href = result.redirectUrl;
      return;
    }

    clear();
    router.push(
      `${href("/commande/succes")}?ref=${result.reference}&token=${result.token}`,
    );
  };

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-14 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
      <div>
        {formError ? (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            role="alert"
            className="mb-10 border-s-2 border-danger bg-canvas/60 px-5 py-4"
          >
            <p className="text-[0.9375rem] text-danger">{formError}</p>
            <p className="mt-1 text-[0.875rem] text-stone">{dict.checkout.errorBody}</p>
          </motion.div>
        ) : null}

        {/* --- Contact -------------------------------------------------- */}
        <Section index={0} step="01" title={dict.checkout.stepContact}>
          {!customer ? (
            <p className="mb-8 text-[0.875rem] text-mist">{dict.checkout.guestNote}</p>
          ) : null}

          <div className="grid gap-8 sm:grid-cols-2">
            <TextField
              label={dict.checkout.firstName}
              value={values.firstName}
              onChange={set("firstName")}
              error={errorFor("firstName")}
              autoComplete="given-name"
              required
            />
            <TextField
              label={dict.checkout.lastName}
              value={values.lastName}
              onChange={set("lastName")}
              error={errorFor("lastName")}
              autoComplete="family-name"
              required
            />
            <TextField
              label={dict.checkout.email}
              type="email"
              value={values.email}
              onChange={set("email")}
              error={errorFor("email")}
              autoComplete="email"
              className="numeral"
              required
            />
            <TextField
              label={dict.checkout.phone}
              type="tel"
              value={values.phone}
              onChange={set("phone")}
              error={errorFor("phone")}
              autoComplete="tel"
              className="numeral"
              required
            />
            <TextField
              label={dict.checkout.company}
              value={values.company}
              onChange={set("company")}
              autoComplete="organization"
              optional
              optionalLabel={dict.common.optional}
              wrapperClassName="sm:col-span-2"
            />
          </div>
        </Section>

        {/* --- Delivery -------------------------------------------------- */}
        <Section index={1} step="02" title={dict.checkout.stepDelivery}>
          <div className="grid gap-8 sm:grid-cols-2">
            <TextField
              label={dict.checkout.street}
              value={values.street}
              onChange={set("street")}
              error={errorFor("street")}
              placeholder={dict.checkout.streetPlaceholder}
              autoComplete="street-address"
              required
              wrapperClassName="sm:col-span-2"
            />
            <TextField
              label={dict.checkout.city}
              value={values.city}
              onChange={set("city")}
              error={errorFor("city")}
              autoComplete="address-level2"
              required
            />
            <TextField
              label={dict.checkout.postalCode}
              value={values.postalCode}
              onChange={set("postalCode")}
              error={errorFor("postalCode")}
              autoComplete="postal-code"
              className="numeral"
              required
            />
            <TextField
              label={dict.checkout.country}
              value={values.country}
              onChange={set("country")}
              error={errorFor("country")}
              autoComplete="country-name"
              required
              wrapperClassName="sm:col-span-2"
            />
            <TextAreaField
              label={dict.checkout.notes}
              rows={3}
              value={values.notes}
              onChange={set("notes")}
              placeholder={dict.checkout.notesPlaceholder}
              optional
              optionalLabel={dict.common.optional}
              wrapperClassName="sm:col-span-2"
            />
          </div>
        </Section>

        {/* --- Payment --------------------------------------------------- */}
        <Section index={2} step="03" title={dict.checkout.stepPayment} last>
          <div className="flex flex-col gap-3">
            <PaymentOption
              checked={paymentMethod === "offline"}
              onSelect={() => setPaymentMethod("offline")}
              title={dict.checkout.paymentOffline}
              body={dict.checkout.paymentOfflineBody}
            />

            {/* Card is offered only when a provider is actually configured —
                showing a card form that cannot take money is worse than not
                offering it. */}
            {cardAvailable ? (
              <PaymentOption
                checked={paymentMethod === "card"}
                onSelect={() => setPaymentMethod("card")}
                title={dict.checkout.paymentCard}
                body={dict.checkout.paymentCardBody}
              />
            ) : null}
          </div>
        </Section>
      </div>

      {/* --- Summary ------------------------------------------------------ */}
      <aside className="lg:sticky lg:top-32 lg:self-start">
        <div className="border border-line bg-shell p-8 lg:p-10">
          <h2 className="label-eyebrow text-mist">{dict.checkout.summary}</h2>

          <ul className="mt-7 flex flex-col gap-5 border-b border-line pb-7">
            {cart.lines.map((line) => (
              <li key={line.variantId} className="flex gap-4">
                <div className="relative aspect-4/5 w-16 shrink-0 overflow-hidden bg-canvas">
                  <Image src={line.image} alt="" fill sizes="64px" className="object-cover" />
                  <span className="numeral absolute end-0 top-0 flex size-5 items-center justify-center bg-ink text-[0.625rem] text-paper">
                    {line.quantity}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.9375rem] leading-snug text-ink">{L(line.name)}</p>
                  <p className="numeral mt-1 text-[0.75rem] text-mist">
                    {L(line.colorName)} · {L(line.sizeLabel)}
                  </p>
                </div>
                <p className="numeral text-[0.875rem] text-ink">
                  {formatPrice(line.lineTotal, locale)}
                </p>
              </li>
            ))}
          </ul>

          <dl className="mt-7 flex flex-col gap-4">
            <div className="flex items-baseline justify-between">
              <dt className="text-[0.9375rem] text-stone">{dict.cart.subtotal}</dt>
              <dd className="numeral text-[0.9375rem] text-ink">
                {formatPrice(cart.totals.subtotal, locale)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between">
              <dt className="text-[0.9375rem] text-stone">{dict.cart.shipping}</dt>
              <dd className="numeral text-[0.9375rem] text-ink">
                {cart.totals.shipping === 0
                  ? dict.cart.shippingFree
                  : formatPrice(cart.totals.shipping, locale)}
              </dd>
            </div>
          </dl>

          <div className="mt-7 flex items-baseline justify-between border-t border-line pt-6">
            <span className="label-meta text-ink">{dict.cart.total}</span>
            <span className="numeral font-display text-3xl text-ink">
              {formatPrice(cart.totals.total, locale)}
            </span>
          </div>

          <Button type="submit" size="lg" disabled={submitting} className="mt-8 w-full">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={submitting ? "busy" : "idle"}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="flex items-center gap-3"
              >
                {submitting ? (
                  <>
                    <Spinner />
                    {dict.checkout.processing}
                  </>
                ) : (
                  <>
                    {dict.checkout.placeOrder}
                    <ButtonArrow />
                  </>
                )}
              </motion.span>
            </AnimatePresence>
          </Button>

          <Button asChild variant="link" size="inline" className="mt-6 w-full justify-center">
            <Link href={href("/panier")}>{dict.checkout.backToCart}</Link>
          </Button>
        </div>
      </aside>
    </form>
  );
}

/* ==========================================================================
   Pieces
   ========================================================================== */

function Section({
  index,
  step,
  title,
  children,
  last,
}: {
  index: number;
  step: string;
  title: string;
  children: React.ReactNode;
  last?: boolean;
}) {
  return (
    <Reveal index={index} as="section" className={cn(!last && "mb-14 lg:mb-20")}>
      <div className="mb-8 flex items-baseline gap-5 border-b border-line pb-4">
        <span className="numeral font-display text-[1.75rem] leading-none text-line-strong">
          {step}
        </span>
        <h2 className="label-eyebrow text-ink">{title}</h2>
      </div>
      {children}
    </Reveal>
  );
}

function PaymentOption({
  checked,
  onSelect,
  title,
  body,
}: {
  checked: boolean;
  onSelect: () => void;
  title: string;
  body: string;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={checked}
      className={cn(
        "flex gap-4 border p-5 text-start transition-colors duration-300",
        checked ? "border-ink bg-canvas/40" : "border-line hover:border-line-strong",
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full border transition-colors",
          checked ? "border-ink" : "border-line-strong",
        )}
      >
        <motion.span
          initial={false}
          animate={{ scale: checked ? 1 : 0 }}
          transition={{ duration: 0.22, ease: EASE.outQuint }}
          className="size-2.5 rounded-full bg-ink"
        />
      </span>
      <span>
        <span className="block text-[1rem] text-ink">{title}</span>
        <span className="mt-1.5 block text-[0.875rem] leading-relaxed text-stone">{body}</span>
      </span>
    </button>
  );
}

function Spinner() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
      <motion.circle
        cx="7.5"
        cy="7.5"
        r="6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeDasharray="28"
        strokeDashoffset="14"
        animate={{ rotate: 360 }}
        transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
        style={{ transformOrigin: "center" }}
      />
    </svg>
  );
}
