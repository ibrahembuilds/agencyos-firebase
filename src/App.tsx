import { QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { ErrorBoundary } from "@/components/app/ErrorBoundary";
import { Loading } from "@/components/app/QueryState";
import { OwnerOnly } from "@/components/app/OwnerOnly";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/contexts/AuthContext";
import { queryClient } from "@/lib/query-client";

// Each page is its own download, so visitors to a public form don't fetch the dashboard.
const Auth = lazy(() => import("@/pages/Auth"));
const Calendar = lazy(() => import("@/pages/Calendar"));
const Clients = lazy(() => import("@/pages/Clients"));
const Contact = lazy(() => import("@/pages/Contact"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Help = lazy(() => import("@/pages/Help"));
const InvoiceDocument = lazy(() => import("@/pages/InvoiceDocument"));
const Invoices = lazy(() => import("@/pages/Invoices"));
const LeadFormEditor = lazy(() => import("@/pages/LeadFormEditor"));
const LeadForms = lazy(() => import("@/pages/LeadForms"));
const Leads = lazy(() => import("@/pages/Leads"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const Portfolio = lazy(() => import("@/pages/Portfolio"));
const Projects = lazy(() => import("@/pages/Projects"));
const ProposalEditor = lazy(() => import("@/pages/ProposalEditor"));
const Proposals = lazy(() => import("@/pages/Proposals"));
const PublicForm = lazy(() => import("@/pages/PublicForm"));
const ResetPassword = lazy(() => import("@/pages/ResetPassword"));
const Services = lazy(() => import("@/pages/Services"));
const Settings = lazy(() => import("@/pages/Settings"));
const Tasks = lazy(() => import("@/pages/Tasks"));
const Templates = lazy(() => import("@/pages/Templates"));

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<Loading className="py-24" />}>
              <Routes>
                <Route path="/portfolio" element={<Portfolio />} />
                {/* Links shared by older versions end with the owner's id. */}
                <Route path="/contact/:ownerId?" element={<Contact />} />
                <Route path="/forms/:formId" element={<PublicForm />} />

                <Route path="/auth" element={<Auth />} />
                <Route path="/reset-password" element={<ResetPassword />} />

                <Route
                  element={
                    <OwnerOnly>
                      <DashboardLayout />
                    </OwnerOnly>
                  }
                >
                  <Route index element={<Dashboard />} />
                  <Route path="/leads" element={<Leads />} />
                  <Route path="/lead-forms" element={<LeadForms />} />
                  <Route path="/lead-forms/:id" element={<LeadFormEditor />} />
                  <Route path="/clients" element={<Clients />} />
                  <Route path="/proposals" element={<Proposals />} />
                  <Route path="/proposals/:id" element={<ProposalEditor />} />
                  <Route path="/projects" element={<Projects />} />
                  <Route path="/tasks" element={<Tasks />} />
                  <Route path="/calendar" element={<Calendar />} />
                  <Route path="/invoices" element={<Invoices />} />
                  <Route path="/invoices/:id" element={<InvoiceDocument />} />
                  <Route path="/services" element={<Services />} />
                  <Route path="/templates" element={<Templates />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/help" element={<Help />} />
                  <Route path="/faq" element={<Navigate to="/help" replace />} />
                </Route>

                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
        <Toaster />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
