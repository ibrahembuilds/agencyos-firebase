import { ContactForm } from "@/components/public/ContactForm";
import { FormPage } from "@/components/public/FormPage";
import { PublicPage } from "@/components/public/PublicPage";

export default function Contact() {
  return (
    <PublicPage title="Contact">
      {(agency) => (
        <FormPage
          agency={agency}
          title="Start your project"
          description="Tell us what you need and we'll get back to you."
        >
          <ContactForm currency={agency.currency} />
        </FormPage>
      )}
    </PublicPage>
  );
}
