import type { UseQueryResult } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { List, ListRow } from "@/components/app/ListRow";
import { PageHeader } from "@/components/app/PageHeader";
import { QueryState } from "@/components/app/QueryState";
import { ItemType } from "@/components/dashboard/MonthGrid";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { TaskDialog } from "@/components/tasks/TaskDialog";
import { TaskRow } from "@/components/tasks/TaskRow";
import { Progress } from "@/components/ui/progress";
import { useCalendarItems } from "@/data/calendar";
import { useMoney } from "@/data/profile";
import {
  useClients,
  useInvoices,
  useLeads,
  useProjects,
  useTasks,
  type Invoice,
} from "@/data/queries";
import { useTeam } from "@/data/team";
import { formatDay, today } from "@/lib/dates";
import { invoiceStatus } from "@/lib/invoices";

export default function Dashboard() {
  const { isAdmin } = useTeam();
  return (
    <>
      <PageHeader title="Dashboard" />
      <div className="animate-slide-up space-y-8">
        <Metrics />
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-8">
            <NextTasks />
            <ActiveProjects />
            {isAdmin && <Revenue />}
          </div>
          <ComingUp />
        </div>
      </div>
    </>
  );
}

const sum = (invoices: Invoice[]) => invoices.reduce((total, { amount }) => total + amount, 0);

/** What may need attention, each leading to where that can be given. */
function Metrics() {
  const { isAdmin, isShared, me } = useTeam();
  const { money } = useMoney();
  const leads = useLeads();
  const clients = useClients();
  const tasks = useTasks();
  const invoices = useInvoices(isAdmin);

  return (
    <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <Metric title="New leads" to="/leads" query={leads}>
        {(leads) => {
          const fresh = leads.filter((lead) => lead.status === "new").length;
          return [String(fresh), `${leads.length} in total`];
        }}
      </Metric>
      <Metric title="Clients to follow up" to="/clients" query={clients}>
        {(clients) => {
          const waiting = clients.filter((client) => client.status === "need_follow_up").length;
          return [String(waiting), `${clients.length} in total`];
        }}
      </Metric>
      <Metric title={isShared ? "Your open tasks" : "Open tasks"} to="/tasks" query={tasks}>
        {(tasks) => {
          const open = tasks.filter(
            (task) => !task.completed && (!isShared || task.assigned_to === me?.user_id),
          );
          const late = open.filter((task) => task.due_date && task.due_date < today()).length;
          return [String(open.length), late ? `${late} overdue` : "None overdue"];
        }}
      </Metric>
      {isAdmin && (
        <Metric title="To be paid" to="/invoices" query={invoices}>
          {(invoices) => {
            const unpaid = invoices.filter((invoice) => invoice.status !== "paid");
            const late = unpaid.filter((invoice) => invoiceStatus(invoice) === "overdue").length;
            return [money(sum(unpaid)), late ? `${late} overdue` : "None overdue"];
          }}
        </Metric>
      )}
    </dl>
  );
}

interface MetricProps<T> {
  title: string;
  to: string;
  query: UseQueryResult<T>;
  children: (data: T) => [value: string, note: string];
}

function Metric<T>({ title, to, query, children }: MetricProps<T>) {
  const [value, note] = query.data === undefined ? ["–", " "] : children(query.data);
  return (
    <div className="panel relative p-4 transition-colors focus-within:ring-2 focus-within:ring-ring hover:bg-muted/60">
      <dt className="text-sm text-muted-foreground">
        <Link to={to} className="after:absolute after:inset-0 focus-visible:outline-none">
          {title}
        </Link>
      </dt>
      <dd className="mt-1 truncate text-2xl font-semibold tabular-nums text-foreground">{value}</dd>
      <dd className="text-xs text-muted-foreground">{note}</dd>
    </div>
  );
}

function NextTasks() {
  const tasks = useTasks();
  const { me, isShared } = useTeam();
  const [openId, setOpenId] = useState<string | null>(null);
  const open = tasks.data?.find((task) => task.id === openId);
  return (
    <Panel title={isShared ? "Your next tasks" : "Next tasks"} to="/tasks">
      <QueryState query={tasks}>
        {(tasks) => {
          const next = tasks.filter(
            (task) => !task.completed && (!isShared || task.assigned_to === me?.user_id),
          );
          if (next.length === 0) return <Nothing>Nothing left to do.</Nothing>;
          return (
            <List>
              {next.slice(0, 6).map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  hide="assignee"
                  onOpen={() => setOpenId(task.id)}
                />
              ))}
            </List>
          );
        }}
      </QueryState>
      {open && <TaskDialog task={open} onClose={() => setOpenId(null)} />}
    </Panel>
  );
}

function ActiveProjects() {
  const projects = useProjects();
  return (
    <Panel title="Active projects" to="/projects">
      <QueryState query={projects}>
        {(projects) => {
          const active = projects.filter((project) => project.status === "active");
          if (active.length === 0) return <Nothing>No active projects.</Nothing>;
          return (
            <List>
              {active.slice(0, 5).map((project) => (
                <ListRow
                  key={project.id}
                  title={project.name}
                  subtitle={project.client?.company || project.client?.name || "No client"}
                  to={`/projects/${project.id}`}
                >
                  {project.due_date && (
                    <span className="text-muted-foreground">
                      Due {formatDay(project.due_date, "MMM d")}
                    </span>
                  )}
                  <Progress
                    value={project.progress}
                    aria-label={`${project.name}: ${project.progress}% done`}
                    className="h-1.5 w-24"
                  />
                </ListRow>
              ))}
            </List>
          );
        }}
      </QueryState>
    </Panel>
  );
}

function ComingUp() {
  const { items, events } = useCalendarItems();
  const next = items.filter((item) => item.day >= today()).slice(0, 7);
  return (
    <Panel title="Coming up" to="/calendar">
      <QueryState query={events}>
        {() =>
          next.length === 0 ? (
            <Nothing>Nothing planned.</Nothing>
          ) : (
            <ul className="panel divide-y text-sm">
              {next.map((item) => (
                <li key={item.key} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{item.title}</p>
                    <p className="text-muted-foreground">
                      {item.day === today() ? "Today" : formatDay(item.day, "EEE, MMM d")}
                    </p>
                  </div>
                  <ItemType type={item.type} />
                </li>
              ))}
            </ul>
          )
        }
      </QueryState>
    </Panel>
  );
}

function Revenue() {
  const invoices = useInvoices();
  return (
    <Panel title="Paid invoices by month" to="/invoices">
      <div className="panel p-4">
        <QueryState query={invoices}>
          {(invoices) => <RevenueChart invoices={invoices} />}
        </QueryState>
      </div>
    </Panel>
  );
}

function Panel({ title, to, children }: { title: string; to: string; children: ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm text-foreground">{title}</h2>
        <Link
          to={to}
          className="text-sm text-muted-foreground hover:text-foreground hover:underline"
        >
          See all<span className="sr-only">: {title.toLowerCase()}</span>
        </Link>
      </div>
      {children}
    </section>
  );
}

function Nothing({ children }: { children: ReactNode }) {
  return <p className="panel p-6 text-center text-sm text-muted-foreground">{children}</p>;
}
