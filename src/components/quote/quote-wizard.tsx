"use client";

import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useMemo, useRef, useState } from "react";
import type {
  Category,
  Color,
  DimensionUnit,
  Material,
  ProductCard as ProductCardData,
  QuoteAttachment,
} from "@/lib/types";
import { EASE, stepSlide } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/locale-provider";
import { submitQuoteAction } from "@/server/actions/quote";
import { Button, ButtonArrow } from "@/components/ui/button";
import {
  CheckboxField,
  SelectField,
  TextAreaField,
  TextField,
} from "@/components/ui/field";

/**
 * Bespoke quote wizard.
 *
 * Eight steps, one question per screen, so the request reads as a consultation
 * rather than a long form. State lives in one object; only step 7 (contact) is
 * genuinely required, which is why the earlier steps can all be skipped
 * forward — a customer who only knows "a walnut table, roughly two metres"
 * should still be able to reach us.
 *
 * Step transitions slide along the reading direction: forward is rightwards in
 * French and leftwards in Arabic, driven by `flow` from the locale context.
 */

const TOTAL_STEPS = 8;
const MAX_FILES = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

interface QuoteState {
  productId: string | null;
  categoryId: string | null;
  width: string;
  height: string;
  depth: string;
  unit: DimensionUnit;
  colorId: string | null;
  customColor: string;
  materialId: string | null;
  quantity: number;
  message: string;
  attachments: QuoteAttachment[];
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  company: string;
  city: string;
  consent: boolean;
}

export function QuoteWizard({
  products,
  categories,
  colors,
  materials,
  preselectedProductSlug,
}: {
  products: ProductCardData[];
  categories: Category[];
  colors: Color[];
  materials: Material[];
  preselectedProductSlug?: string;
}) {
  const { dict, L, t, href, flow, locale } = useLocale();

  const preselected = preselectedProductSlug
    ? products.find((p) => p.slug === preselectedProductSlug)
    : undefined;

  const [step, setStep] = useState(preselected ? 1 : 0);
  const [direction, setDirection] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [reference, setReference] = useState<string | null>(null);

  const [state, setState] = useState<QuoteState>({
    productId: preselected?.id ?? null,
    categoryId: preselected?.category.id ?? null,
    width: "",
    height: "",
    depth: "",
    unit: "cm",
    colorId: null,
    customColor: "",
    materialId: null,
    quantity: 1,
    message: "",
    attachments: [],
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    company: "",
    city: "",
    consent: false,
  });

  const patch = useCallback(
    (next: Partial<QuoteState>) => setState((current) => ({ ...current, ...next })),
    [],
  );

  const go = useCallback((delta: number) => {
    setDirection(delta);
    setStep((current) => Math.max(0, Math.min(TOTAL_STEPS - 1, current + delta)));
    // Scrolling to the wizard's own top keeps long steps from opening mid-form.
    requestAnimationFrame(() => {
      document.getElementById("quote-wizard")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }, []);

  /* --- Submission --------------------------------------------------------- */

  const submit = async () => {
    setSubmitting(true);
    setErrors({});

    const toNumber = (value: string) => {
      const parsed = Number.parseFloat(value.replace(",", "."));
      return Number.isFinite(parsed) ? parsed : null;
    };

    const result = await submitQuoteAction({
      productId: state.productId,
      categoryId: state.categoryId,
      width: toNumber(state.width),
      height: toNumber(state.height),
      depth: toNumber(state.depth),
      unit: state.unit,
      colorId: state.colorId,
      customColor: state.customColor || null,
      materialId: state.materialId,
      finish: null,
      quantity: state.quantity,
      message: state.message,
      attachments: state.attachments,
      customerName: state.customerName,
      customerEmail: state.customerEmail,
      customerPhone: state.customerPhone,
      company: state.company || null,
      city: state.city || null,
      locale,
    });

    setSubmitting(false);

    if (result.ok) {
      setReference(result.reference);
      requestAnimationFrame(() =>
        document.getElementById("quote-wizard")?.scrollIntoView({ behavior: "smooth" }),
      );
    } else {
      setErrors(result.errors);
      // Validation failures are all on the contact step; take them back to it.
      if (Object.keys(result.errors).some((k) => k.startsWith("customer"))) {
        setDirection(-1);
        setStep(6);
      }
    }
  };

  /* --- Contact validation gate -------------------------------------------- */

  const contactValid =
    state.customerName.trim().length >= 2 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.customerEmail) &&
    state.customerPhone.trim().length >= 6 &&
    state.consent;

  const stepLabels = [
    dict.quote.step1,
    dict.quote.step2,
    dict.quote.step3,
    dict.quote.step4,
    dict.quote.step5,
    dict.quote.step6,
    dict.quote.step7,
    dict.quote.step8,
  ];

  if (reference) {
    return <QuoteSuccess reference={reference} />;
  }

  return (
    <div id="quote-wizard" className="scroll-mt-28">
      <ProgressRail step={step} total={TOTAL_STEPS} labels={stepLabels} onJump={(i) => {
        setDirection(i > step ? 1 : -1);
        setStep(i);
      }} />

      <div className="relative mt-12 min-h-[26rem] lg:mt-16">
        <AnimatePresence mode="wait" custom={direction * flow}>
          <motion.div
            key={step}
            custom={direction * flow}
            variants={stepSlide}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            {step === 0 ? (
              <StepProduct
                products={products}
                categories={categories}
                state={state}
                patch={patch}
              />
            ) : null}
            {step === 1 ? <StepDimensions state={state} patch={patch} /> : null}
            {step === 2 ? (
              <StepFinish colors={colors} materials={materials} state={state} patch={patch} />
            ) : null}
            {step === 3 ? <StepQuantity state={state} patch={patch} /> : null}
            {step === 4 ? <StepProject state={state} patch={patch} /> : null}
            {step === 5 ? <StepReferences state={state} patch={patch} /> : null}
            {step === 6 ? (
              <StepContact state={state} patch={patch} errors={errors} />
            ) : null}
            {step === 7 ? (
              <StepReview
                state={state}
                products={products}
                categories={categories}
                colors={colors}
                materials={materials}
                onEdit={(target) => {
                  setDirection(-1);
                  setStep(target);
                }}
                error={errors._form}
              />
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* --- Navigation ---------------------------------------------------- */}
      <div className="mt-14 flex items-center justify-between gap-6 border-t border-line pt-8">
        <Button
          variant="link"
          size="inline"
          onClick={() => go(-1)}
          disabled={step === 0}
          className={cn(step === 0 && "invisible")}
        >
          {dict.common.previous}
        </Button>

        <p className="numeral label-meta text-mist">
          {t(dict.quote.stepOf, { current: step + 1, total: TOTAL_STEPS })}
        </p>

        {step < TOTAL_STEPS - 1 ? (
          <Button
            onClick={() => go(1)}
            disabled={step === 6 && !contactValid}
            size="md"
          >
            {step === 5 && !state.attachments.length
              ? dict.quote.referencesSkip
              : dict.common.next}
            <ButtonArrow />
          </Button>
        ) : (
          <Button onClick={submit} disabled={submitting || !contactValid} size="lg">
            {submitting ? dict.quote.submitting : dict.quote.submit}
            <ButtonArrow />
          </Button>
        )}
      </div>
    </div>
  );
}

/* ==========================================================================
   Progress
   ========================================================================== */

function ProgressRail({
  step,
  total,
  labels,
  onJump,
}: {
  step: number;
  total: number;
  labels: string[];
  onJump: (index: number) => void;
}) {
  const { dict } = useLocale();

  return (
    <div>
      {/* Desktop: a labelled index with a rule that fills as you advance. */}
      <ol
        className="hidden gap-1 lg:grid"
        style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
        aria-label={dict.a11y.progress}
      >
        {labels.map((label, i) => (
          <li key={label}>
            <button
              type="button"
              onClick={() => onJump(i)}
              // Only visited steps are navigable; jumping ahead would skip
              // the context each step builds on.
              disabled={i > step}
              aria-current={i === step ? "step" : undefined}
              className="group/step w-full text-start disabled:cursor-default"
            >
              <span className="relative block h-px w-full bg-line">
                <motion.span
                  className="absolute inset-y-0 start-0 bg-ink"
                  initial={false}
                  animate={{ scaleX: i <= step ? 1 : 0 }}
                  transition={{ duration: 0.5, ease: EASE.outQuint, delay: i * 0.02 }}
                  style={{ width: "100%", transformOrigin: "inherit" }}
                />
              </span>
              <span
                className={cn(
                  "label-meta mt-3 block transition-colors duration-300",
                  i === step ? "text-ink" : i < step ? "text-stone" : "text-mist/60",
                )}
              >
                {label}
              </span>
            </button>
          </li>
        ))}
      </ol>

      {/* Mobile: one bar and the current label. */}
      <div className="lg:hidden">
        <div className="h-px w-full bg-line">
          <motion.div
            className="h-px origin-left bg-ink rtl:origin-right"
            initial={false}
            animate={{ scaleX: (step + 1) / total }}
            transition={{ duration: 0.5, ease: EASE.outQuint }}
          />
        </div>
        <p className="label-meta mt-3 text-ink">{labels[step]}</p>
      </div>
    </div>
  );
}

/* ==========================================================================
   Steps
   ========================================================================== */

function StepShell({
  title,
  body,
  children,
}: {
  title: string;
  body?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h2 className="font-display max-w-[18ch] text-title text-ink">{title}</h2>
      {body ? <p className="prose-editorial mt-4">{body}</p> : null}
      <div className="mt-10">{children}</div>
    </div>
  );
}

function StepProduct({
  products,
  categories,
  state,
  patch,
}: {
  products: ProductCardData[];
  categories: Category[];
  state: QuoteState;
  patch: (next: Partial<QuoteState>) => void;
}) {
  const { dict, L } = useLocale();

  return (
    <StepShell title={dict.quote.productTitle} body={dict.quote.productBody}>
      <p className="label-eyebrow mb-4 text-mist">{dict.quote.productFromCatalog}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {products.map((product) => {
          const active = state.productId === product.id;
          return (
            <button
              key={product.id}
              type="button"
              onClick={() =>
                patch({
                  productId: active ? null : product.id,
                  categoryId: active ? null : product.category.id,
                })
              }
              aria-pressed={active}
              className={cn(
                "group/p relative overflow-hidden border text-start transition-colors duration-300",
                active ? "border-ink" : "border-line hover:border-line-strong",
              )}
            >
              <span className="relative block aspect-4/3 bg-canvas">
                <Image
                  src={product.image}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 20vw, 45vw"
                  className={cn(
                    "object-cover transition-transform duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                    "group-hover/p:scale-105",
                  )}
                />
              </span>
              <span className="block px-3 py-3">
                <span className="block text-[0.875rem] text-ink">{L(product.name)}</span>
                <span className="mt-0.5 block text-[0.75rem] text-mist">
                  {L(product.category.name)}
                </span>
              </span>
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={{ scaleX: active ? 1 : 0 }}
                transition={{ duration: 0.36, ease: EASE.outQuint }}
                className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-ink rtl:origin-right"
              />
            </button>
          );
        })}
      </div>

      <p className="label-eyebrow mb-4 mt-12 text-mist">{dict.quote.productFromCategory}</p>
      <div className="flex flex-wrap gap-2.5">
        {categories.map((category) => {
          const active = state.categoryId === category.id && !state.productId;
          return (
            <button
              key={category.id}
              type="button"
              onClick={() =>
                patch({
                  categoryId: active ? null : category.id,
                  productId: null,
                })
              }
              aria-pressed={active}
              className={cn(
                "border px-4 py-2.5 text-[0.875rem] transition-colors duration-200",
                active
                  ? "border-ink bg-ink text-paper"
                  : "border-line-strong text-stone hover:border-ink hover:text-ink",
              )}
            >
              {L(category.name)}
            </button>
          );
        })}
      </div>
    </StepShell>
  );
}

function StepDimensions({
  state,
  patch,
}: {
  state: QuoteState;
  patch: (next: Partial<QuoteState>) => void;
}) {
  const { dict } = useLocale();

  return (
    <StepShell title={dict.quote.dimensionsTitle} body={dict.quote.dimensionsBody}>
      <div className="grid max-w-2xl gap-8 sm:grid-cols-2">
        <TextField
          label={dict.quote.width}
          inputMode="decimal"
          value={state.width}
          onChange={(e) => patch({ width: e.target.value })}
          className="numeral"
          placeholder="120"
          optional
          optionalLabel={dict.common.optional}
        />
        <TextField
          label={dict.quote.height}
          inputMode="decimal"
          value={state.height}
          onChange={(e) => patch({ height: e.target.value })}
          className="numeral"
          placeholder="75"
          optional
          optionalLabel={dict.common.optional}
        />
        <TextField
          label={dict.quote.depth}
          inputMode="decimal"
          value={state.depth}
          onChange={(e) => patch({ depth: e.target.value })}
          className="numeral"
          placeholder="45"
          optional
          optionalLabel={dict.common.optional}
        />
        <SelectField
          label={dict.quote.unit}
          value={state.unit}
          onChange={(e) => patch({ unit: e.target.value as DimensionUnit })}
        >
          <option value="cm">{dict.quote.unitCm}</option>
          <option value="mm">{dict.quote.unitMm}</option>
          <option value="m">{dict.quote.unitM}</option>
        </SelectField>
      </div>

      <p className="mt-8 text-[0.875rem] text-mist">{dict.quote.dimensionsHint}</p>
    </StepShell>
  );
}

function StepFinish({
  colors,
  materials,
  state,
  patch,
}: {
  colors: Color[];
  materials: Material[];
  state: QuoteState;
  patch: (next: Partial<QuoteState>) => void;
}) {
  const { dict, L } = useLocale();

  return (
    <StepShell title={dict.quote.finishTitle} body={dict.quote.finishBody}>
      <p className="label-eyebrow mb-5 text-mist">{dict.quote.finishStandard}</p>
      <div className="flex flex-wrap gap-4">
        {colors.map((color) => {
          const active = state.colorId === color.id;
          return (
            <button
              key={color.id}
              type="button"
              onClick={() => patch({ colorId: active ? null : color.id })}
              aria-pressed={active}
              className="group/c flex flex-col items-center gap-2"
            >
              <span className="relative block size-14">
                <span
                  className="absolute inset-0 rounded-full border border-line-strong bg-cover bg-center"
                  style={{
                    backgroundColor: color.hex,
                    backgroundImage: color.image ? `url(${color.image})` : undefined,
                  }}
                />
                <motion.span
                  initial={false}
                  animate={{ scale: active ? 1 : 0.7, opacity: active ? 1 : 0 }}
                  transition={{ duration: 0.24, ease: EASE.outQuint }}
                  className="absolute -inset-1.5 rounded-full border border-ink"
                />
              </span>
              <span
                className={cn(
                  "text-[0.75rem] transition-colors",
                  active ? "text-ink" : "text-mist",
                )}
              >
                {L(color.name)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-12 max-w-md">
        <SelectField
          label={dict.quote.materialLabel}
          value={state.materialId ?? ""}
          onChange={(e) => patch({ materialId: e.target.value || null })}
          optional
          optionalLabel={dict.common.optional}
        >
          <option value="">—</option>
          {materials.map((material) => (
            <option key={material.id} value={material.id}>
              {L(material.name)}
            </option>
          ))}
        </SelectField>
      </div>

      <div className="mt-10 max-w-xl">
        <TextAreaField
          label={dict.quote.finishCustom}
          rows={3}
          value={state.customColor}
          onChange={(e) => patch({ customColor: e.target.value })}
          placeholder={dict.quote.finishCustomPlaceholder}
          optional
          optionalLabel={dict.common.optional}
        />
      </div>
    </StepShell>
  );
}

function StepQuantity({
  state,
  patch,
}: {
  state: QuoteState;
  patch: (next: Partial<QuoteState>) => void;
}) {
  const { dict } = useLocale();
  const presets = [1, 2, 4, 6, 10];

  return (
    <StepShell title={dict.quote.quantityTitle} body={dict.quote.quantityBody}>
      <div className="flex flex-wrap items-end gap-3">
        {presets.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => patch({ quantity: preset })}
            aria-pressed={state.quantity === preset}
            className={cn(
              "numeral flex size-16 items-center justify-center border text-[1.25rem]",
              "transition-colors duration-200",
              state.quantity === preset
                ? "border-ink bg-ink text-paper"
                : "border-line-strong text-stone hover:border-ink hover:text-ink",
            )}
          >
            {preset}
          </button>
        ))}

        <div className="w-32">
          <TextField
            label={dict.common.quantity}
            inputMode="numeric"
            value={String(state.quantity)}
            onChange={(e) => {
              const parsed = Number.parseInt(e.target.value.replace(/\D/g, ""), 10);
              patch({ quantity: Number.isFinite(parsed) ? Math.min(parsed, 999) : 1 });
            }}
            className="numeral"
          />
        </div>
      </div>
    </StepShell>
  );
}

function StepProject({
  state,
  patch,
}: {
  state: QuoteState;
  patch: (next: Partial<QuoteState>) => void;
}) {
  const { dict } = useLocale();

  return (
    <StepShell title={dict.quote.projectTitle} body={dict.quote.projectBody}>
      <div className="max-w-2xl">
        <TextAreaField
          label={dict.quote.step5}
          rows={8}
          value={state.message}
          onChange={(e) => patch({ message: e.target.value })}
          placeholder={dict.quote.projectPlaceholder}
        />
      </div>
    </StepShell>
  );
}

function StepReferences({
  state,
  patch,
}: {
  state: QuoteState;
  patch: (next: Partial<QuoteState>) => void;
}) {
  const { dict, t } = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const ingest = async (files: FileList | null) => {
    if (!files?.length) return;
    setFileError(null);

    const accepted: QuoteAttachment[] = [];

    for (const file of Array.from(files)) {
      if (state.attachments.length + accepted.length >= MAX_FILES) {
        setFileError(dict.quote.referencesTooMany);
        break;
      }
      if (!ACCEPTED.includes(file.type)) {
        setFileError(t(dict.quote.referencesBadType, { name: file.name }));
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        setFileError(t(dict.quote.referencesTooLarge, { name: file.name }));
        continue;
      }

      // Read as a data URL: the local datasource stores the payload inline, and
      // the Supabase path swaps this for an upload without changing the shape.
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });

      accepted.push({ name: file.name, size: file.size, type: file.type, url });
    }

    if (accepted.length) {
      patch({ attachments: [...state.attachments, ...accepted].slice(0, MAX_FILES) });
    }
  };

  return (
    <StepShell title={dict.quote.referencesTitle} body={dict.quote.referencesBody}>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void ingest(e.dataTransfer.files);
        }}
        className={cn(
          "flex max-w-2xl flex-col items-center justify-center border border-dashed px-8 py-14",
          "transition-colors duration-300",
          dragging ? "border-ink bg-canvas/60" : "border-line-strong",
        )}
      >
        <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true" className="text-line-strong">
          <path d="M17 24V8m0 0-6 6m6-6 6 6" stroke="currentColor" strokeWidth="1.1" />
          <path d="M5 22v4a2 2 0 0 0 2 2h20a2 2 0 0 0 2-2v-4" stroke="currentColor" strokeWidth="1.1" />
        </svg>

        <p className="mt-5 text-[0.9375rem] text-stone">
          {dict.quote.referencesDrop}{" "}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="text-ink underline underline-offset-4 transition-opacity hover:opacity-60"
          >
            {dict.quote.referencesBrowse}
          </button>
        </p>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED.join(",")}
          onChange={(e) => void ingest(e.target.files)}
          className="sr-only"
          aria-label={dict.quote.referencesTitle}
        />
      </div>

      {fileError ? (
        <p role="alert" className="mt-4 text-[0.875rem] text-danger">
          {fileError}
        </p>
      ) : null}

      <ul className="mt-6 flex flex-wrap gap-4">
        <AnimatePresence initial={false}>
          {state.attachments.map((file) => (
            <motion.li
              key={file.name + file.size}
              layout
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.28, ease: EASE.outQuint }}
              className="relative"
            >
              <div className="size-24 overflow-hidden border border-line bg-canvas">
                {file.type.startsWith("image/") ? (
                  // Data URL preview — next/image would need a loader for these.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={file.url} alt={file.name} className="size-full object-cover" />
                ) : (
                  <span className="flex size-full items-center justify-center text-[0.6875rem] text-mist">
                    PDF
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  patch({
                    attachments: state.attachments.filter((f) => f.name !== file.name),
                  })
                }
                aria-label={t(dict.quote.referencesRemove, { name: file.name })}
                className={cn(
                  "absolute -end-2 -top-2 flex size-6 items-center justify-center rounded-full",
                  "border border-line-strong bg-paper text-[0.75rem] text-stone",
                  "transition-colors hover:border-danger hover:text-danger",
                )}
              >
                ×
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </StepShell>
  );
}

function StepContact({
  state,
  patch,
  errors,
}: {
  state: QuoteState;
  patch: (next: Partial<QuoteState>) => void;
  errors: Record<string, string>;
}) {
  const { dict } = useLocale();

  const message = (key: string) => {
    const code = errors[key];
    if (!code) return undefined;
    if (code === "required") return dict.errors.required;
    if (code.includes("email")) return dict.errors.invalidEmail;
    if (code.includes("phone")) return dict.errors.invalidPhone;
    return dict.errors.formInvalid;
  };

  return (
    <StepShell title={dict.quote.contactTitle} body={dict.quote.contactBody}>
      <div className="grid max-w-2xl gap-8 sm:grid-cols-2">
        <TextField
          label={dict.quote.name}
          value={state.customerName}
          onChange={(e) => patch({ customerName: e.target.value })}
          error={message("customerName")}
          autoComplete="name"
          required
        />
        <TextField
          label={dict.quote.email}
          type="email"
          value={state.customerEmail}
          onChange={(e) => patch({ customerEmail: e.target.value })}
          error={message("customerEmail")}
          autoComplete="email"
          className="numeral"
          required
        />
        <TextField
          label={dict.quote.phone}
          type="tel"
          value={state.customerPhone}
          onChange={(e) => patch({ customerPhone: e.target.value })}
          error={message("customerPhone")}
          autoComplete="tel"
          className="numeral"
          required
        />
        <TextField
          label={dict.quote.city}
          value={state.city}
          onChange={(e) => patch({ city: e.target.value })}
          autoComplete="address-level2"
          optional
          optionalLabel={dict.common.optional}
        />
        <TextField
          label={dict.quote.company}
          value={state.company}
          onChange={(e) => patch({ company: e.target.value })}
          autoComplete="organization"
          optional
          optionalLabel={dict.common.optional}
          wrapperClassName="sm:col-span-2"
        />
      </div>

      <div className="mt-8 max-w-2xl">
        <CheckboxField
          checked={state.consent}
          onChange={(e) => patch({ consent: e.target.checked })}
          label={dict.quote.contactBody}
        />
      </div>
    </StepShell>
  );
}

function StepReview({
  state,
  products,
  categories,
  colors,
  materials,
  onEdit,
  error,
}: {
  state: QuoteState;
  products: ProductCardData[];
  categories: Category[];
  colors: Color[];
  materials: Material[];
  onEdit: (step: number) => void;
  error?: string;
}) {
  const { dict, L } = useLocale();

  const product = products.find((p) => p.id === state.productId);
  const category = categories.find((c) => c.id === state.categoryId);
  const color = colors.find((c) => c.id === state.colorId);
  const material = materials.find((m) => m.id === state.materialId);

  const dims = [state.width, state.height, state.depth].filter(Boolean);
  const none = dict.quote.notSpecified;

  const rows = [
    {
      label: dict.quote.reviewProduct,
      value: product ? L(product.name) : category ? L(category.name) : none,
      step: 0,
    },
    {
      label: dict.quote.reviewDimensions,
      value: dims.length ? `${dims.join(" × ")} ${state.unit}` : none,
      step: 1,
    },
    {
      label: dict.quote.reviewFinish,
      value:
        [color ? L(color.name) : null, material ? L(material.name) : null, state.customColor]
          .filter(Boolean)
          .join(" — ") || none,
      step: 2,
    },
    { label: dict.quote.reviewQuantity, value: String(state.quantity), step: 3 },
    { label: dict.quote.reviewProject, value: state.message || none, step: 4 },
    {
      label: dict.quote.reviewFiles,
      value: state.attachments.length ? String(state.attachments.length) : none,
      step: 5,
    },
    {
      label: dict.quote.reviewContact,
      value: [state.customerName, state.customerEmail, state.customerPhone]
        .filter(Boolean)
        .join(" · "),
      step: 6,
    },
  ];

  return (
    <StepShell title={dict.quote.reviewTitle} body={dict.quote.reviewBody}>
      <dl className="max-w-2xl border-t border-line">
        {rows.map((row, i) => (
          <motion.div
            key={row.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.05, ease: EASE.outQuint }}
            className="flex flex-wrap items-baseline gap-x-6 gap-y-1 border-b border-line py-4"
          >
            <dt className="label-meta w-32 shrink-0 text-mist">{row.label}</dt>
            <dd className="numeral min-w-0 flex-1 whitespace-pre-line text-[0.9375rem] text-ink">
              {row.value}
            </dd>
            <button
              type="button"
              onClick={() => onEdit(row.step)}
              className="text-[0.75rem] text-mist underline underline-offset-4 transition-colors hover:text-ink"
            >
              {dict.common.edit}
            </button>
          </motion.div>
        ))}
      </dl>

      {error ? (
        <p role="alert" className="mt-6 max-w-2xl border-s-2 border-danger bg-canvas/60 px-5 py-4 text-[0.9375rem] text-danger">
          {dict.quote.errorTitle} {dict.quote.errorBody}
        </p>
      ) : null}
    </StepShell>
  );
}

/* ==========================================================================
   Success
   ========================================================================== */

function QuoteSuccess({ reference }: { reference: string }) {
  const { dict, href } = useLocale();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: EASE.outQuint }}
      className="flex flex-col items-center py-16 text-center lg:py-24"
    >
      <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true" className="text-brass">
        <motion.circle
          cx="36"
          cy="36"
          r="34"
          stroke="currentColor"
          strokeWidth="1"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.1, ease: EASE.outQuint }}
        />
        <motion.path
          d="M22 37.5 32 47l19-22"
          stroke="currentColor"
          strokeWidth="1.4"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.7, delay: 0.5, ease: EASE.outQuint }}
        />
      </svg>

      <h2 className="font-display mt-10 text-title text-ink">{dict.quote.successTitle}</h2>
      <p className="prose-editorial mt-4 text-center">{dict.quote.successBody}</p>

      <div className="mt-10 border border-line bg-canvas/50 px-8 py-6">
        <p className="label-meta text-mist">{dict.quote.successReference}</p>
        <p className="numeral mt-2 font-display text-3xl text-ink">{reference}</p>
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
        <Button asChild>
          <Link href={href("/produits")}>
            {dict.quote.successCta}
            <ButtonArrow />
          </Link>
        </Button>
        <Button asChild variant="link" size="inline">
          <Link href={href("/")}>{dict.quote.successSecondary}</Link>
        </Button>
      </div>
    </motion.div>
  );
}
