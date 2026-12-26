import { CheckSquare, DollarSign, FolderKanban, Users, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { PageHeader } from "@/components/app/PageHeader";
import { QueryState } from "@/components/app/QueryState";
import { StatusBadge } from "@/components/app/StatusBadge";
import { ProjectStatusChart, RevenueChart, TaskProgressChart } from "@/components/dashboard/charts";
import { ItemType, MonthGrid } from "@/components/dashboard/MonthGrid";
import { TaskCheckbox } from "@/components/dashboard/TaskCheckbox";
import { Progress } from "@/components/ui/progress";
import { useCalendarItems } from "@/data/calendar";
import { useMoney } from "@/data/profile";
import { useClients, useInvoices, type Client, type Invoice } from "@/data/queries";
import { formatDay, today } from "@/lib/dates";
import { invoiceStatus } from "@/lib/invoices";
import { PRIORITY, PROJECT_STATUS, statusOf } from "@/lib/statuses";

export default function Dashboard() {
  const clients = useClients();
  const invoices = useInvoices();
  return (
    <>
      <PageHeader title="Dashboard" description="Here's where things stand today." />
      <QueryState query={clients}>
        {(clients) => (
          <QueryState query={invoices}>
            {(invoices) => <Overview clients={clients} invoices={invoices} />}
          </QueryState>
        )}
      </QueryState>
    </>
  );
}

const sum = (invoices: Invoice[]) => invoices.reduce((total, { amount }) => total + amount, 0);

function Overview({ clients, invoices }: { clients: Client[]; invoices: Invoice[] }) {
  const { money } = useMoney();
  const { items, tasks, projects } = useCalendarItems();

  return (
    <QueryState query={projects}>
      {(projects) => (
        <QueryState query={tasks}>
          {(tasks) => {
            const unpaid = invoices.filter((invoice) => invoiceStatus(invoice) !== "paid");
            const overdue = unpaid.filter((invoice) => invoiceStatus(invoice) === "overdue");
            const openTasks = tasks.filter((task) => !task.completed);
            const late = openTasks.filter((task) => task.due_date && task.due_date < today());
            const active = projects.filter((project) => project.status === "active");

            return (
              <div className="animate-slide-up space-y-6">
                <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-4">
                  <Metric
                    title="Revenue"
                    value={money(sum(invoices.filter((invoice) => invoice.status === "paid")))}
                    note={`${money(sum(unpaid))} still to be paid${overdue.length ? `, ${overdue.length} overdue` : ""}`}
                    icon={DollarSign}
                    to="/invoices"
                  />
                  <Metric
                    title="Clients"
                    value={String(clients.length)}
                    note={`${clients.filter((client) => client.status === "need_follow_up").length} need follow-up`}
                    icon={Users}
                    to="/clients"
                  />
                  <Metric
                    title="Active projects"
                    value={String(active.length)}
                    note={`${projects.length} in total`}
                    icon={FolderKanban}
                    to="/projects"
                  />
                  <Metric
                    title="Open tasks"
                    value={String(openTasks.length)}
                    note={late.length ? `${late.length} past their due date` : "None are late"}
                    icon={CheckSquare}
                    to="/tasks"
                  />
                </div>

                <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-4">
                  <div className="grid lg:col-span-2">
                    <RevenueChart invoices={invoices} />
                  </div>
                  <ProjectStatusChart projects={projects} />
                  <TaskProgressChart tasks={tasks} />
                </div>

                <div className="grid items-start gap-6 lg:grid-cols-3">
                  <CalendarPanel items={items} />

                  <List title="Recent projects" to="/projects" empty="No projects yet.">
                    {projects.slice(0, 4).map((project) => {
                      const status = statusOf(PROJECT_STATUS, project.status);
                      return (
                        <li key={project.id} className="space-y-3 p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate font-medium text-foreground">{project.name}</p>
                              <p className="truncate text-sm text-muted-foreground">
                                {project.client?.company || project.client?.name || "No client"}
                                {project.due_date &&
                                  ` · due ${formatDay(project.due_date, "MMM d")}`}
                              </p>
                            </div>
                            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                          </div>
                          <Progress
                            value={project.progress}
                            aria-label={`${project.name}: ${project.progress}% done`}
                            className="h-2"
                          />
                        </li>
                      );
                    })}
                  </List>

                  <List title="Next tasks" to="/tasks" empty="Nothing left to do.">
                    {openTasks.slice(0, 5).map((task) => {
                      const priority = statusOf(PRIORITY, task.priority);
                      return (
                        <li key={task.id} className="flex items-center gap-3 p-4">
                          <TaskCheckbox task={task} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-foreground">{task.title}</p>
                            <p className="truncate text-sm text-muted-foreground">
                              {task.project?.name ?? "No project"}
                              {task.due_date && ` · due ${formatDay(task.due_date, "MMM d")}`}
                            </p>
                          </div>
                          <StatusBadge tone={priority.tone}>{priority.label}</StatusBadge>
                        </li>
                      );
                    })}
                  </List>
                </div>
              </div>
            );
          }}
        </QueryState>
      )}
    </QueryState>
  );
}

interface MetricProps {
  title: string;
  value: string;
  note: string;
  icon: LucideIcon;
  to: string;
}

function Metric({ title, value, note, icon: Icon, to }: MetricProps) {
  return (
    <Link
      to={to}
      className="panel flex justify-between gap-4 p-4 transition-shadow hover:shadow-md sm:p-6"
    >
      <div className="min-w-0 space-y-1">
        <p className="text-sm text-muted-foreground">{title}</p>
        <p className="truncate text-2xl font-semibold sm:text-3xl text-foreground">{value}</p>
        <p className="text-sm text-muted-foreground">{note}</p>
      </div>
      <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 sm:flex">
        <Icon aria-hidden className="h-6 w-6 text-primary" />
      </span>
    </Link>
  );
}

function CalendarPanel({ items }: { items: ReturnType<typeof useCalendarItems>["items"] }) {
  const [day, setDay] = useState(today());
  const onDay = items.filter((item) => item.day === day);
  return (
    <section className="panel p-6">
      <MonthGrid items={items} selected={day} onSelect={setDay} />
      <h3 className="mb-2 mt-4 text-sm text-foreground">{formatDay(day)}</h3>
      {onDay.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing on this day.</p>
      ) : (
        <ul className="space-y-2">
          {onDay.map((item) => (
            <li key={item.key} className="flex justify-between gap-3 text-sm text-foreground">
              {item.title}
              <ItemType type={item.type} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

interface ListProps {
  title: string;
  to: string;
  empty: string;
  children: React.ReactNode[];
}

function List({ title, to, empty, children }: ListProps) {
  return (
    <section className="panel">
      <div className="flex items-center justify-between border-b p-4">
        <h2 className="text-lg text-foreground">{title}</h2>
        <Link to={to} className="text-sm text-primary hover:underline">
          See all<span className="sr-only"> {title.toLowerCase()}</span>
        </Link>
      </div>
      {children.length === 0 ? (
        <p className="p-6 text-center text-muted-foreground">{empty}</p>
      ) : (
        <ul className="divide-y">{children}</ul>
      )}
    </section>
  );
}
