import type { ReactNode } from "react";
import { useProfile } from "@/data/profile";
import { DEFAULT_PRIMARY } from "@/lib/color";

export interface Recipient {
  name: string;
  company?: string | null;
  email?: string | null;
}

export interface DocumentRow {
  key: string;
  description: string;
  amount: string;
}

interface DocumentPageProps {
  type: "Proposal" | "Invoice";
  /** Pairs shown under the document type, such as its number and dates. */
  details: [label: string, value: string][];
  recipient: Recipient | null;
  color?: string | null;
  title?: ReactNode;
  rows: DocumentRow[];
  totalLabel: string;
  total: string;
  children?: ReactNode;
}

/** The sheet of paper for proposals and invoices, on screen and in print. */
export function DocumentPage({
  type,
  details,
  recipient,
  color,
  title,
  rows,
  totalLabel,
  total,
  children,
}: DocumentPageProps) {
  const { data: profile } = useProfile();
  const primary = color || profile?.primary_color || DEFAULT_PRIMARY;
  const contact = [
    profile?.company_address,
    profile?.company_email,
    profile?.company_phone,
    profile?.company_website,
  ].filter(Boolean);

  return (
    <article className="mx-auto w-full max-w-[210mm] space-y-10 rounded-sm bg-white p-6 text-sm text-slate-700 shadow-xl sm:p-12 print:max-w-none print:p-0 print:shadow-none">
      <header
        className="flex flex-col justify-between gap-8 border-b-2 pb-8 sm:flex-row print:flex-row"
        style={{ borderColor: primary }}
      >
        <div className="space-y-1">
          {profile?.logo_url && (
            <img
              src={profile.logo_url}
              alt=""
              className="mb-4 h-16 max-w-48 object-contain object-left"
            />
          )}
          <p className="text-lg font-bold text-slate-900">
            {profile?.company_name || profile?.full_name}
          </p>
          {contact.map((line) => (
            <p key={line} className="whitespace-pre-line">
              {line}
            </p>
          ))}
        </div>
        <div className="space-y-4 sm:text-right print:text-right">
          <h1 className="text-3xl font-light uppercase tracking-widest" style={{ color: primary }}>
            {type}
          </h1>
          <dl className="space-y-1">
            {details.map(([label, value]) => (
              <div key={label} className="flex gap-2 sm:justify-end print:justify-end">
                <dt>{label}</dt>
                <dd className="font-medium text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      {recipient && (
        <section>
          <h2 className="mb-1 text-xs font-medium uppercase tracking-wider text-slate-500">
            {type === "Invoice" ? "Billed to" : "Prepared for"}
          </h2>
          <p className="font-bold text-slate-900">{recipient.company || recipient.name}</p>
          {recipient.company && <p>{recipient.name}</p>}
          {recipient.email && <p>{recipient.email}</p>}
        </section>
      )}

      {title}

      <table className="w-full">
        <thead>
          <tr className="border-b text-xs uppercase tracking-wider text-slate-500">
            <th className="py-3 text-left font-medium">Description</th>
            <th className="py-3 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row) => (
            <tr key={row.key} className="break-inside-avoid">
              <td className="whitespace-pre-wrap py-4 pr-4 text-slate-900">{row.description}</td>
              <td className="py-4 text-right tabular-nums text-slate-900">{row.amount}</td>
            </tr>
          ))}
        </tbody>
        <tbody>
          <tr className="break-inside-avoid border-t-2">
            <th scope="row" className="py-5 pr-4 text-right font-medium text-slate-900">
              {totalLabel}
            </th>
            <td className="py-5 text-right text-xl font-bold tabular-nums text-slate-900">
              {total}
            </td>
          </tr>
        </tbody>
      </table>

      {children}

      {profile?.terms_and_conditions && (
        <section className="border-t pt-6 text-xs leading-relaxed">
          <h2 className="mb-2 font-medium uppercase tracking-wider text-slate-500">
            Terms and conditions
          </h2>
          <p className="whitespace-pre-wrap">{profile.terms_and_conditions}</p>
        </section>
      )}
    </article>
  );
}
