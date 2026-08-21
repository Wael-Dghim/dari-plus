import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getDictionary, resolveLocale } from "@/i18n";
import { getCurrentCustomer } from "@/server/auth/session";
import { AccountShell } from "@/components/account/account-shell";
import { ProfileForm } from "@/components/account/profile-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  return {
    title: dict.meta.accountTitle,
    description: dict.account.loginBody,
    robots: { index: false, follow: false },
  };
}

export default async function AccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = resolveLocale((await params).locale);
  const customer = await getCurrentCustomer();

  // Ownership is enforced by the session, not by the URL — an unauthenticated
  // request never reaches the data.
  if (!customer) redirect(`/${locale}/compte/connexion`);

  return (
    <AccountShell customer={customer}>
      <ProfileForm customer={customer} />
    </AccountShell>
  );
}
