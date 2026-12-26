import { useState } from "react";
import { useParams } from "react-router";
import { FullPageMessage } from "@/components/app/FullPageMessage";
import { QueryState } from "@/components/app/QueryState";
import { DynamicFields } from "@/components/forms/DynamicFields";
import { FormPage } from "@/components/public/FormPage";
import { PublicPage } from "@/components/public/PublicPage";
import { Submitted } from "@/components/public/Submitted";
import { Button } from "@/components/ui/button";
import { usePublicForm, useSubmitLead, type PublicForm as Form } from "@/data/public";
import { toLead, type Answers } from "@/lib/lead-form";

export default function PublicForm() {
  const { formId } = useParams();
  const form = usePublicForm(formId!);
  return (
    <PublicPage title={form.data?.title ?? "Form"}>
      {(agency) => (
        <QueryState query={form}>
          {(form) =>
            form ? (
              <FormPage agency={agency} title={form.title} description={form.description}>
                <FormBody form={form} />
              </FormPage>
            ) : (
              <FullPageMessage title="Form not found">
                <p className="text-muted-foreground">It doesn't exist or is no longer open.</p>
              </FullPageMessage>
            )
          }
        </QueryState>
      )}
    </PublicPage>
  );
}

function FormBody({ form }: { form: Form }) {
  const [answers, setAnswers] = useState<Answers>({});
  const submit = useSubmitLead();

  if (submit.isSuccess) return <Submitted message={form.successMessage} />;

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        const lead = toLead(form.fields, answers);
        submit.mutate({ ...lead, customData: { Form: form.title, ...lead.customData } });
      }}
    >
      <DynamicFields
        fields={form.fields}
        answers={answers}
        onChange={(id, value) => setAnswers((answers) => ({ ...answers, [id]: value }))}
      />
      <Button type="submit" size="lg" className="w-full" disabled={submit.isPending}>
        {submit.isPending ? "Sending…" : form.submitText}
      </Button>
    </form>
  );
}
