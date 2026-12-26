import { Code2, ExternalLink, Link2, Pencil, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router";
import { ConfirmDelete } from "@/components/app/ConfirmDelete";
import { EmptyState } from "@/components/app/EmptyState";
import { IconButton } from "@/components/app/IconButton";
import { PageHeader } from "@/components/app/PageHeader";
import { QueryState } from "@/components/app/QueryState";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useRemove, useUpdate } from "@/data/crud";
import { useForms } from "@/data/queries";
import { copyText } from "@/lib/browser";
import { readFields } from "@/lib/lead-form";

const formUrl = (id: string) => `${window.location.origin}/forms/${id}`;

const embedCode = (id: string) =>
  `<iframe src="${formUrl(id)}" title="Contact form" style="width:100%;height:800px;border:0"></iframe>`;

export default function LeadForms() {
  const forms = useForms();
  const update = useUpdate("forms");
  const remove = useRemove("forms", "Form deleted");
  const newForm = (
    <Button asChild>
      <Link to="/lead-forms/new">
        <Plus /> New form
      </Link>
    </Button>
  );

  return (
    <>
      <PageHeader
        title="Lead forms"
        description="Your own forms, to share as a link or place on your website."
      >
        {newForm}
      </PageHeader>
      <QueryState query={forms}>
        {(forms) =>
          forms.length === 0 ? (
            <EmptyState
              title="No forms yet"
              description="Make a form with exactly the questions you need. Your standard contact form works without one."
            >
              {newForm}
              <Button asChild variant="outline">
                <a href="/contact" target="_blank" rel="noreferrer">
                  See the standard form
                </a>
              </Button>
            </EmptyState>
          ) : (
            <ul className="grid animate-slide-up gap-6 md:grid-cols-2 xl:grid-cols-3">
              {forms.map((form) => {
                const count = readFields(form.fields).length;
                return (
                  <li key={form.id} className="panel flex flex-col gap-4 p-5">
                    <div className="flex-1">
                      <h2 className="text-base text-foreground">{form.title}</h2>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                        {form.description || `${count} ${count === 1 ? "question" : "questions"}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        id={`open-${form.id}`}
                        checked={form.is_active}
                        onCheckedChange={(is_active) => update.mutate({ id: form.id, is_active })}
                      />
                      <Label htmlFor={`open-${form.id}`}>
                        {form.is_active ? "Open for answers" : "Closed"}
                      </Label>
                    </div>
                    <div className="-mx-2 -mb-2 flex border-t pt-2">
                      <IconButton
                        label={`Copy the link to ${form.title}`}
                        icon={Link2}
                        onClick={() => void copyText(formUrl(form.id), "Link copied")}
                      />
                      <IconButton
                        label={`Copy the code to embed ${form.title}`}
                        icon={Code2}
                        onClick={() => void copyText(embedCode(form.id), "Embed code copied")}
                      />
                      <Button asChild variant="ghost" size="icon" className="h-9 w-9">
                        <a
                          href={formUrl(form.id)}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Open ${form.title}`}
                          title="Open"
                          className="text-muted-foreground"
                        >
                          <ExternalLink />
                        </a>
                      </Button>
                      <Button asChild variant="ghost" size="icon" className="ml-auto h-9 w-9">
                        <Link
                          to={`/lead-forms/${form.id}`}
                          aria-label={`Edit ${form.title}`}
                          title="Edit"
                          className="text-muted-foreground"
                        >
                          <Pencil />
                        </Link>
                      </Button>
                      <ConfirmDelete
                        what={`the form ${form.title}`}
                        consequence="Its link stops working. Leads you already received stay."
                        onConfirm={() => remove.mutate(form.id)}
                      >
                        <IconButton
                          label={`Delete ${form.title}`}
                          icon={Trash2}
                          className="text-destructive"
                        />
                      </ConfirmDelete>
                    </div>
                  </li>
                );
              })}
            </ul>
          )
        }
      </QueryState>
    </>
  );
}
