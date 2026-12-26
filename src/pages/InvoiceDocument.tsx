import { format } from "date-fns";
import { ArrowLeft, Printer } from "lucide-react";
import { Link, useParams } from "react-router";
import { EmptyState } from "@/components/app/EmptyState";
import { QueryState } from "@/components/app/QueryState";
import { DocumentPage } from "@/components/documents/DocumentPage";
import { Button } from "@/components/ui/button";
import { useMoney } from "@/data/profile";
import { useInvoices } from "@/data/queries";
import { formatDay } from "@/lib/dates";

/** An invoice as the client sees it, ready to print or save as a PDF. */
export default function InvoiceDocument() {
  const { id } = useParams();
  const invoices = useInvoices();
  const { money } = useMoney();

  return (
    <QueryState query={invoices}>
      {(invoices) => {
        const invoice = invoices.find((invoice) => invoice.id === id);
        const back = (
          <Button asChild variant="ghost">
            <Link to="/invoices">
              <ArrowLeft /> Invoices
            </Link>
          </Button>
        );
        if (!invoice) {
          return (
            <EmptyState title="Invoice not found" description="It may have been deleted.">
              {back}
            </EmptyState>
          );
        }

        const details: [string, string][] = [
          ["Number", invoice.invoice_number],
          ["Date", format(new Date(invoice.created_at), "MMMM d, yyyy")],
        ];
        if (invoice.due_date) details.push(["Due", formatDay(invoice.due_date, "MMMM d, yyyy")]);
        if (invoice.status === "paid") {
          details.push([
            "Paid",
            invoice.paid_date ? formatDay(invoice.paid_date, "MMMM d, yyyy") : "Yes",
          ]);
        }

        return (
          <>
            <div className="mb-6 flex justify-between print:hidden">
              {back}
              <Button onClick={() => window.print()}>
                <Printer /> Print or PDF
              </Button>
            </div>
            <DocumentPage
              type="Invoice"
              details={details}
              recipient={invoice.client}
              rows={[
                {
                  key: "amount",
                  description: invoice.project?.name ?? "Services",
                  amount: money(invoice.amount),
                },
              ]}
              totalLabel={invoice.status === "paid" ? "Total paid" : "Total due"}
              total={money(invoice.amount)}
            />
          </>
        );
      }}
    </QueryState>
  );
}
