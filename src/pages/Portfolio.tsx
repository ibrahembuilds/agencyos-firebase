import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Calendar, DollarSign, ArrowRight, Eye, Share2, Globe, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { LeadCaptureForm } from "@/components/lead/LeadCaptureForm";
import { db, getInstallationOwnerId } from "@/lib/database";
import { collection, query, where, getDocs, getDoc, doc, addDoc, orderBy } from "@/lib/database";

interface ProjectImage {
  id: string;
  image_url: string;
  caption: string | null;
  display_order: number;
}

interface PublicProject {
  id: string;
  name: string;
  status: string;
  progress: number;
  due_date: string | null;
  budget: number | null;
  description: string | null;
  portfolio_description: string | null;
  user_id: string;
  clients?: { name: string; company: string } | null;
  project_images: ProjectImage[];
}

interface Service {
  id: string;
  name: string;
  description: string | null;
  price_from: number | null;
  price_to: number | null;
  user_id: string;
}

const statusColors = {
  active: "bg-success/20 text-success border-success/30",
  completed: "bg-primary/20 text-primary border-primary/30",
  "on-hold": "bg-warning/20 text-warning border-warning/30",
};

export default function Portfolio() {
  const [selectedProject, setSelectedProject] = useState<PublicProject | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showContactForm, setShowContactForm] = useState(false);
  const [agencyUserId, setAgencyUserId] = useState<string | null>(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    getInstallationOwnerId()
      .then(setAgencyUserId)
      .catch((error) => console.error("Unable to load the AgencyOS owner:", error));
  }, []);

  // Fetch Agency Brand Info
  const { data: brandProfile } = useQuery({
    queryKey: ['public-brand', agencyUserId],
    queryFn: async () => {
      if (!agencyUserId) return null;
      const docRef = doc(db, "profiles", agencyUserId);
      const docSnap = await getDoc(docRef);
      return docSnap.exists() ? docSnap.data() : null;
    },
    enabled: !!agencyUserId
  });

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['public-portfolio'],
    queryFn: async () => {
      const q = query(collection(db, "projects"), where("is_public", "==", true), orderBy("created_at", "desc"));
      const snapshot = await getDocs(q);

      const detailedProjects = await Promise.all(snapshot.docs.map(async (projectDoc) => {
        const projectData = projectDoc.data();

        // Fetch Client
        let clientData = null;
        if (projectData.client_id) {
          const clientDoc = await getDoc(doc(db, "clients", projectData.client_id));
          if (clientDoc.exists()) clientData = clientDoc.data();
        }

        // Fetch Images
        const imgQ = query(collection(db, "project_images"), where("project_id", "==", projectDoc.id), orderBy("display_order"));
        const imgSnap = await getDocs(imgQ);
        const images = imgSnap.docs.map(d => ({ id: d.id, ...d.data() }));

        return {
          id: projectDoc.id,
          ...projectData,
          clients: clientData ? { name: clientData.name, company: clientData.company } : null,
          project_images: images
        } as PublicProject;
      }));

      return detailedProjects;
    }
  });

  const { data: services = [] } = useQuery({
    queryKey: ['public-services', agencyUserId],
    queryFn: async () => {
      if (!agencyUserId) return [];
      const q = query(
        collection(db, "services"),
        where("user_id", "==", agencyUserId),
        where("is_active", "==", true),
        orderBy("display_order")
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as Service[];
    },
    enabled: !!agencyUserId
  });

  // Track project view
  const trackView = async (project: PublicProject) => {
    try {
      await addDoc(collection(db, "portfolio_views"), {
        project_id: project.id,
        user_id: project.user_id,
        viewer_user_agent: navigator.userAgent,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Failed to track view:', error);
    }
  };

  const handleProjectClick = (project: PublicProject) => {
    setSelectedProject(project);
    trackView(project);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container max-w-6xl mx-auto px-4 py-16">
          <div className="text-center text-muted-foreground">Loading portfolio...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-background py-24 lg:py-32">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
        <div className="absolute left-0 right-0 top-0 -z-10 m-auto h-[310px] w-[310px] rounded-full bg-primary/20 opacity-20 blur-[100px]"></div>

        <div className="container relative max-w-6xl mx-auto px-4 text-center">
          {brandProfile?.logo_url && (
            <img src={brandProfile.logo_url} alt="Logo" className="h-16 w-auto mx-auto mb-6 rounded-xl hover:scale-105 transition-transform" />
          )}
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-foreground mb-6">
            {brandProfile?.portfolio_headline || 'Our Work & Portfolio'}
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            {brandProfile?.portfolio_subheadline || 'Explore our completed and ongoing projects showcasing our expertise and creativity.'}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button onClick={() => setShowContactForm(true)} className="min-w-[160px] h-12 text-base gap-2 shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-shadow">
              {brandProfile?.portfolio_cta_text || 'Start Your Project'}
              <ArrowRight className="w-5 h-5" />
            </Button>
            <Button onClick={() => {
              navigator.clipboard.writeText(window.location.href);
              toast.success("Portfolio link copied to clipboard!");
            }} className="min-w-[160px] h-12 text-base gap-2 backdrop-blur-sm bg-background/50 border border-input hover:bg-accent hover:text-accent-foreground">
              <Share2 className="w-4 h-4" />
              Share Portfolio
            </Button>
          </div>
        </div>
      </div>

      {/* Services Section */}
      {services.length > 0 && (
        <div className="border-y border-border/50 bg-muted/20 backdrop-blur-sm">
          <div className="container max-w-6xl mx-auto px-4 py-20">
            <h2 className="text-3xl font-bold text-foreground text-center mb-12">Our Services</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {services.map((service, index) => (
                <div
                  key={service.id}
                  className="group relative overflow-hidden rounded-2xl bg-gradient-to-b from-background to-muted/50 p-8 border border-border/50 hover:border-primary/50 transition-all duration-300 hover:shadow-lg animate-slide-up"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:scale-110 transition-transform duration-300">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-bold text-foreground mb-3">{service.name}</h3>
                  {service.description && (
                    <p className="text-muted-foreground leading-relaxed mb-4">{service.description}</p>
                  )}
                  {(service.price_from || service.price_to) && (
                    <div className="mt-auto pt-4 border-t border-border/50">
                      <p className="text-sm font-semibold text-primary">
                        {service.price_from && service.price_to
                          ? `$${service.price_from.toLocaleString()} - $${service.price_to.toLocaleString()}`
                          : service.price_from
                            ? `From $${service.price_from.toLocaleString()}`
                            : `Up to $${service.price_to?.toLocaleString()}`}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Projects Grid */}
      <div className="container max-w-6xl mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold text-foreground text-center mb-8">Recent Projects</h2>
        {projects.length === 0 ? (
          <div className="text-center py-20">
            <h3 className="text-xl font-medium text-foreground mb-2">No projects yet</h3>
            <p className="text-muted-foreground">Check back soon for our latest work.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project, index) => (
              <div
                key={project.id}
                onClick={() => handleProjectClick(project)}
                className="group cursor-pointer glass rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300 animate-slide-up"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                {/* Cover Image */}
                <div className="aspect-video bg-muted relative overflow-hidden">
                  {project.project_images?.[0] ? (
                    <img
                      src={project.project_images[0].image_url}
                      alt={project.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-accent/20">
                      <span className="text-4xl font-bold text-primary/30">{project.name.charAt(0)}</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>

                {/* Content */}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <h3 className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors">
                      {project.name}
                    </h3>
                    <span className={cn(
                      "px-2 py-0.5 rounded-full text-xs font-medium capitalize border",
                      statusColors[project.status as keyof typeof statusColors]
                    )}>
                      {project.status}
                    </span>
                  </div>

                  {project.clients && (
                    <p className="text-sm text-muted-foreground mb-2">{project.clients.company}</p>
                  )}

                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {project.portfolio_description || project.description || "No description available."}
                  </p>

                  {project.project_images.length > 1 && (
                    <p className="text-xs text-muted-foreground mt-3">
                      +{project.project_images.length - 1} more images
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CTA Section */}
      <div className="bg-gradient-to-r from-primary/10 to-accent/10 py-16">
        <div className="container max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-foreground mb-4">Ready to Start Your Project?</h2>
          <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">
            Tell us about your project and we'll get back to you with a custom proposal.
          </p>
          <Button onClick={() => setShowContactForm(true)} className="gap-2 h-11 px-8 text-lg">
            Get in Touch
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="container max-w-6xl mx-auto px-4 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} Agency. All rights reserved.
        </div>
      </footer>

      {/* Project Detail Dialog */}
      <Dialog open={!!selectedProject} onOpenChange={() => { setSelectedProject(null); setSelectedImage(null); }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedProject && (
            <div className="space-y-6">
              <div>
                <div className="flex items-start justify-between gap-4 mb-2">
                  <h2 className="text-2xl font-bold text-foreground">{selectedProject.name}</h2>
                  <span className={cn(
                    "px-3 py-1 rounded-full text-sm font-medium capitalize border shrink-0",
                    statusColors[selectedProject.status as keyof typeof statusColors]
                  )}>
                    {selectedProject.status}
                  </span>
                </div>
                {selectedProject.clients && (
                  <p className="text-muted-foreground">{selectedProject.clients.company}</p>
                )}
              </div>

              {/* Image Gallery */}
              {selectedProject.project_images.length > 0 && (
                <div className="space-y-3">
                  <div className="aspect-video rounded-lg overflow-hidden bg-muted">
                    <img
                      src={selectedImage || selectedProject.project_images[0].image_url}
                      alt={selectedProject.name}
                      className="w-full h-full object-cover cursor-pointer"
                      onClick={() => window.open(selectedImage || selectedProject.project_images[0].image_url, '_blank')}
                    />
                  </div>
                  {selectedProject.project_images.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-2">
                      {selectedProject.project_images.map((img) => (
                        <button
                          key={img.id}
                          onClick={() => setSelectedImage(img.image_url)}
                          className={cn(
                            "shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all",
                            (selectedImage || selectedProject.project_images[0].image_url) === img.image_url
                              ? "border-primary"
                              : "border-transparent hover:border-muted-foreground"
                          )}
                        >
                          <img src={img.image_url} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Details */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                {selectedProject.due_date && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="w-4 h-4" />
                    <span>Due: {format(new Date(selectedProject.due_date), 'MMM d, yyyy')}</span>
                  </div>
                )}
                {selectedProject.budget && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <DollarSign className="w-4 h-4" />
                    <span>Budget: ${Number(selectedProject.budget).toLocaleString()}</span>
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-medium text-foreground mb-2">About this project</h3>
                <p className="text-muted-foreground">
                  {selectedProject.portfolio_description || selectedProject.description || "No description available."}
                </p>
              </div>

              {/* Progress */}
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-muted-foreground">Progress</span>
                  <span className="font-medium text-foreground">{selectedProject.progress}%</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${selectedProject.progress}%` }}
                  />
                </div>
              </div>

              {/* CTA */}
              <div className="pt-4 border-t border-border">
                <Button onClick={() => { setSelectedProject(null); setShowContactForm(true); }} className="w-full gap-2">
                  Interested? Get in Touch
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Contact Form Dialog */}
      <Dialog open={showContactForm} onOpenChange={setShowContactForm}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-foreground mb-2">Start Your Project</h2>
            <p className="text-muted-foreground">
              Fill out the form below and we'll get back to you as soon as possible.
            </p>
          </div>
          {agencyUserId && (
            <LeadCaptureForm
              agencyUserId={agencyUserId}
              onSuccess={() => setShowContactForm(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
