import { ArrowRight, Share2 } from "lucide-react";
import { useState } from "react";
import { QueryState } from "@/components/app/QueryState";
import { StatusBadge } from "@/components/app/StatusBadge";
import { ContactForm } from "@/components/public/ContactForm";
import { PublicFooter, PublicHeader, PublicPage } from "@/components/public/PublicPage";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  trackPortfolioView,
  usePublicPortfolio,
  usePublicServices,
  type PublicAgency,
  type PublicProject,
  type PublicService,
} from "@/data/public";
import { copyText } from "@/lib/browser";
import { formatMoneyRange } from "@/lib/money";
import { PROJECT_STATUS, statusOf } from "@/lib/statuses";
import { cn } from "@/lib/utils";

export default function Portfolio() {
  return <PublicPage title="Portfolio">{(agency) => <Content agency={agency} />}</PublicPage>;
}

function Content({ agency }: { agency: PublicAgency }) {
  const projects = usePublicPortfolio();
  const { data: services = [] } = usePublicServices();
  const [project, setProject] = useState<PublicProject | null>(null);
  const [contacting, setContacting] = useState(false);
  const callToAction = agency.portfolio_cta_text || "Start your project";

  const openProject = (project: PublicProject) => {
    setProject(project);
    void trackPortfolioView(project.id);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicHeader agency={agency}>
        <Button size="sm" onClick={() => setContacting(true)}>
          Contact
        </Button>
      </PublicHeader>

      <main className="flex-1">
        <section className="border-b bg-primary/5 px-4 py-20 text-center">
          <div className="mx-auto max-w-3xl animate-slide-up space-y-6">
            <h1 className="text-4xl font-bold text-foreground sm:text-5xl">
              {agency.portfolio_headline || "Our portfolio"}
            </h1>
            {agency.portfolio_subheadline && (
              <p className="text-lg text-muted-foreground">{agency.portfolio_subheadline}</p>
            )}
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Button size="lg" onClick={() => setContacting(true)}>
                {callToAction} <ArrowRight />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => void copyText(window.location.href, "Link copied")}
              >
                <Share2 /> Share
              </Button>
            </div>
          </div>
        </section>

        {services.length > 0 && <Services services={services} currency={agency.currency} />}

        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="mb-8 text-center text-2xl text-foreground">Our work</h2>
          <QueryState query={projects}>
            {(projects) =>
              projects.length === 0 ? (
                <p className="text-center text-muted-foreground">
                  Nothing to show yet. Check back soon.
                </p>
              ) : (
                <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {projects.map((project) => (
                    <li key={project.id}>
                      <ProjectCard project={project} onOpen={() => openProject(project)} />
                    </li>
                  ))}
                </ul>
              )
            }
          </QueryState>
        </section>
      </main>

      <PublicFooter agency={agency} />

      {project && (
        <ProjectDialog
          project={project}
          onClose={() => setProject(null)}
          onContact={() => {
            setProject(null);
            setContacting(true);
          }}
        />
      )}
      <Dialog open={contacting} onOpenChange={setContacting}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl">{callToAction}</DialogTitle>
            <DialogDescription>Tell us what you need and we'll get back to you.</DialogDescription>
          </DialogHeader>
          <ContactForm currency={agency.currency} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Services({ services, currency }: { services: PublicService[]; currency: string }) {
  return (
    <section className="border-b px-4 py-16">
      <h2 className="mb-8 text-center text-2xl text-foreground">What we do</h2>
      <ul className="mx-auto flex max-w-6xl flex-wrap justify-center gap-6">
        {services.map((service) => {
          const price = formatMoneyRange(service.price_from, service.price_to, currency);
          return (
            <li key={service.id} className="panel flex w-full flex-col gap-2 p-6 sm:w-80">
              <h3 className="text-lg text-foreground">{service.name}</h3>
              {service.description && (
                <p className="text-muted-foreground">{service.description}</p>
              )}
              {price && (
                <p className="mt-auto pt-2 text-sm font-semibold text-foreground">{price}</p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ProjectCard({ project, onOpen }: { project: PublicProject; onOpen: () => void }) {
  const [cover] = project.images;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="panel group block h-full w-full overflow-hidden text-left transition-shadow hover:shadow-lg"
    >
      {cover ? (
        <img
          src={cover.url}
          alt=""
          loading="lazy"
          className="aspect-video w-full bg-muted object-cover"
        />
      ) : (
        <span
          aria-hidden
          className="flex aspect-video items-center justify-center bg-primary/10 text-4xl font-bold text-primary/50"
        >
          {project.name.charAt(0)}
        </span>
      )}
      <span className="block space-y-2 p-5">
        <span className="block text-lg font-semibold text-foreground group-hover:underline">
          {project.name}
        </span>
        {project.client_company && (
          <span className="block text-sm text-muted-foreground">{project.client_company}</span>
        )}
        {project.description && (
          <span className="line-clamp-2 text-sm text-muted-foreground">{project.description}</span>
        )}
      </span>
    </button>
  );
}

interface ProjectDialogProps {
  project: PublicProject;
  onClose: () => void;
  onContact: () => void;
}

function ProjectDialog({ project, onClose, onContact }: ProjectDialogProps) {
  const [index, setIndex] = useState(0);
  const image = project.images[index];
  const status = statusOf(PROJECT_STATUS, project.status);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-3 pr-6 text-2xl">
            {project.name}
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
          </DialogTitle>
          <DialogDescription>{project.client_company || "Project"}</DialogDescription>
        </DialogHeader>

        {image && (
          <figure>
            <img
              src={image.url}
              alt={image.caption || project.name}
              className="max-h-[60vh] w-full rounded-lg bg-muted object-contain"
            />
            {image.caption && (
              <figcaption className="mt-2 text-sm text-muted-foreground">
                {image.caption}
              </figcaption>
            )}
          </figure>
        )}
        {project.images.length > 1 && (
          <div className="flex gap-2 overflow-x-auto p-1">
            {project.images.map(({ id, url, caption }, i) => (
              <button
                key={id}
                type="button"
                aria-label={caption || `Image ${i + 1}`}
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
                className={cn(
                  "h-16 w-16 shrink-0 overflow-hidden rounded-lg",
                  i === index && "ring-2 ring-primary",
                )}
              >
                <img src={url} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        {project.description && (
          <p className="whitespace-pre-line text-muted-foreground">{project.description}</p>
        )}
        <Button onClick={onContact}>
          Interested? Get in touch <ArrowRight />
        </Button>
      </DialogContent>
    </Dialog>
  );
}
