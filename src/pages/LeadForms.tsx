import { Code2, ExternalLink, Link2, Pencil, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router";
import { ActionMenu } from "@/components/app/ActionMenu";
import { deletion } from "@/components/app/confirmation";
import { EmptyState } from "@/components/app/EmptyState";
import { List, ListRow } from "@/components/app/ListRow";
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
        description="Your own forms, to share as a link or to put on your website."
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
            <List>
              {forms.map((form) => {
                const count = readFields(form.fields).length;
                return (
                  <ListRow
                    key={form.id}
                    title={form.title}
                    subtitle={`${count} ${count === 1 ? "question" : "questions"}`}
                    to={`/lead-forms/${form.id}`}
                    menu={
                      <ActionMenu
                        of={form.title}
                        actions={[
                          { label: "Open the form", icon: ExternalLink, href: formUrl(form.id) },
                          {
                            label: "Copy link",
                            icon: Link2,
                            onSelect: () => void copyText(formUrl(form.id), "Link copied"),
                          },
                          {
                            label: "Copy embed code",
                            icon: Code2,
                            onSelect: () => void copyText(embedCode(form.id), "Embed code copied"),
                          },
                          { label: "Edit", icon: Pencil, to: `/lead-forms/${form.id}` },
                          {
                            label: "Delete",
                            icon: Trash2,
                            confirm: deletion(
                              `the form ${form.title}`,
                              "Its link stops working. Leads you already received stay.",
                            ),
                            onSelect: () => remove.mutate(form.id),
                          },
                        ]}
                      />
                    }
                  >
                    <span className="relative z-10 flex items-center gap-2">
                      <Switch
                        id={`open-${form.id}`}
                        checked={form.is_active}
                        onCheckedChange={(is_active) => update.mutate({ id: form.id, is_active })}
                      />
                      <Label htmlFor={`open-${form.id}`} className="w-28 font-normal">
                        {form.is_active ? "Open for answers" : "Closed"}
                      </Label>
                    </span>
                  </ListRow>
                );
              })}
            </List>
          )
        }
      </QueryState>
    </>
  );
}
