import type { ReactNode } from "react";
import { Link } from "react-router";
import { PageHeader } from "@/components/app/PageHeader";

const link = "text-primary underline underline-offset-4";

const TOPICS: { question: string; answer: ReactNode }[] = [
  {
    question: "Where do I start?",
    answer: (
      <>
        Enter your agency's name, logo and currency under{" "}
        <Link to="/settings" className={link}>
          Settings
        </Link>
        , add what you offer under{" "}
        <Link to="/services" className={link}>
          Services
        </Link>
        , then share your contact form or your portfolio.
      </>
    ),
  },
  {
    question: "How do people become leads?",
    answer: (
      <>
        Through your{" "}
        <a href="/contact" target="_blank" rel="noreferrer" className={link}>
          contact form
        </a>
        , through your{" "}
        <a href="/portfolio" target="_blank" rel="noreferrer" className={link}>
          portfolio
        </a>
        , or through a form you made yourself under{" "}
        <Link to="/lead-forms" className={link}>
          Lead forms
        </Link>
        . The bell tells you about each new lead while AgencyOS is open. It doesn't send email.
      </>
    ),
  },
  {
    question: "What does the public see?",
    answer:
      "Only projects you've switched to “Show in portfolio”, with their name, status, client company, portfolio description and images, plus your visible services and your agency details. Clients, budgets, notes, comments, invoices and leads are never public.",
  },
  {
    question: "How do I send a proposal?",
    answer:
      "Open a lead or a client and choose “Create proposal”. “Save and email” opens a message in your own email app, addressed and filled in. “Print or PDF” makes a file you can attach to it.",
  },
  {
    question: "Does AgencyOS take payments?",
    answer:
      "No. You can put a payment link from a service such as Stripe on a proposal. Mark invoices as paid yourself when the money arrives.",
  },
  {
    question: "How does my team join?",
    answer: (
      <>
        Under{" "}
        <Link to="/team" className={link}>
          Team
        </Link>
        , an admin enters someone's email address and sends them the link that appears. It works
        once, for 7 days, and only for that address.
      </>
    ),
  },
  {
    question: "What can team members do?",
    answer:
      "Members work with leads, clients, proposals, projects, tasks and the calendar. Only admins see invoices, change settings, services, forms and templates, manage the team, and delete clients, leads, projects or proposals.",
  },
  {
    question: "How do I back up my data?",
    answer: (
      <>
        Download everything as a JSON file under{" "}
        <Link to="/settings/backup" className={link}>
          Settings, Backup
        </Link>
        . Images and attachments live in your Supabase project's storage and aren't part of that
        file.
      </>
    ),
  },
];

export default function Help() {
  return (
    <>
      <PageHeader title="Help" />
      <dl className="grid animate-slide-up items-start gap-4 lg:grid-cols-2">
        {TOPICS.map(({ question, answer }) => (
          <div key={question} className="panel p-5 text-sm">
            <dt className="font-semibold text-foreground">{question}</dt>
            <dd className="mt-2 leading-relaxed text-muted-foreground">{answer}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
