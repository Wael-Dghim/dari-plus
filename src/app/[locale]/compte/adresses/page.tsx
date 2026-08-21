import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getDictionary, resolveLocale } from "@/i18n";
import { getCurrentCustomer } from "@/server/auth/session";
import { listAddressesAction } from "@/server/actions/account";
import { AccountShell } from "@/components/account/account-shell";
import { AddressBook } from "@/components/account/address-book";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  return {
    title: `${dict.account.addressesTitle} — DARI+`,
    description: dict.account.addressesEmptyBody,
    robots: { index: false, follow: false },
  };
}

export default async function AddressesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = resolveLocale((await params).locale);
  const customer = await getCurrentCustomer();
  if (!customer) redirect(`/${locale}/compte/connexion`);

  const addresses = await listAddressesAction();

  return (
    <AccountShell customer={customer}>
      <AddressBook initial={addresses} />
    </AccountShell>
  );
}
