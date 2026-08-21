"use server";

import { createQuote } from "@/server/quotes";
import { fieldErrors, quoteSchema } from "@/server/validation";

export type QuoteActionResult =
  | { ok: true; reference: string }
  | { ok: false; errors: Record<string, string> };

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_FILE_BYTES = 5 * 1024 * 1024;

export async function submitQuoteAction(raw: unknown): Promise<QuoteActionResult> {
  const parsed = quoteSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, errors: fieldErrors(parsed.error) };
  }

  // Attachment types are re-checked here: the client-side filter is a courtesy,
  // and these payloads are persisted and later opened by a human.
  const attachments = parsed.data.attachments.filter(
    (file) => ACCEPTED_TYPES.includes(file.type) && file.size <= MAX_FILE_BYTES,
  );

  try {
    const quote = await createQuote({ ...parsed.data, attachments });
    return { ok: true, reference: quote.reference };
  } catch {
    return { ok: false, errors: { _form: "submit_failed" } };
  }
}
