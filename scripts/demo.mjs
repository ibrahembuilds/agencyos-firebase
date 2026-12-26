// Fills an empty, local AgencyOS with example data. Every person and company in it
// is made up. "npm run db:reset" removes it again, together with everything else.
import { createClient } from "@supabase/supabase-js";
import { fail, localSupabase } from "./local-supabase.mjs";

const EMAIL = "demo@example.com";
const PASSWORD = "agencyos-demo";

const local = localSupabase();
if (!local) fail("The local Supabase isn't running. Start it with: npm run setup");

// Example data must never end up in a real installation.
if (!["127.0.0.1", "localhost"].includes(new URL(local.url).hostname))
  fail(`Example data is only for a local Supabase, not for ${local.url}`);

const supabase = createClient(local.url, local.key, { auth: { persistSession: false } });

async function get(request) {
  const { data, error } = await request;
  if (error) throw error;
  return data;
}

/** Adds rows and returns their ids in the same order. */
async function add(table, rows) {
  const data = await get(supabase.from(table).insert(rows, { defaultToNull: false }).select("id"));
  return data.map(({ id }) => id);
}

/** A day relative to today, as YYYY-MM-DD in this computer's time zone. */
function day(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
}

/** The tenth of an earlier month, so that the revenue chart has something in each month. */
function month(ago) {
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth() - ago, 10);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-10`;
}

if (await get(supabase.rpc("is_installation_claimed")))
  fail(
    "This AgencyOS already has an account, so I didn't touch it.\nTo start over, erasing everything in it: npm run db:reset",
  );

const { user } = await get(supabase.auth.signUp({ email: EMAIL, password: PASSWORD }));

await get(
  supabase
    .from("profiles")
    .update({
      full_name: "Robin Example",
      company_name: "Northlight Studio",
      company_description: "A small studio for brands, websites and the words on them.",
      company_email: "hello@northlight.example",
      company_phone: "+1 555 0100",
      company_website: "https://northlight.example",
      company_address: "1 Example Street\nSpringfield",
      portfolio_headline: "Websites people enjoy using",
      portfolio_subheadline: "We design and build for small companies that care about the details.",
      portfolio_cta_text: "Start your project",
      terms_and_conditions:
        "Half of the total is due before we start, the rest on delivery.\nInvoices are payable within 14 days.",
    })
    .eq("id", user.id)
    .select(),
);

const [design, build, brand] = await add("services", [
  {
    name: "Website design",
    description: "From first sketch to a design you can click through.",
    price_from: 2500,
    price_to: 6000,
    display_order: 0,
  },
  {
    name: "Website development",
    description: "Fast, accessible and easy to keep up to date.",
    price_from: 4000,
    display_order: 1,
  },
  {
    name: "Brand identity",
    description: "A name, a logo and a voice that belong together.",
    price_from: 3000,
    price_to: 8000,
    display_order: 2,
  },
]);

const [harbor, fern, atlas, juniper] = await add("clients", [
  {
    name: "Alex Example",
    company: "Harbor Coffee",
    email: "alex@harbor.example",
    phone: "+1 555 0111",
    status: "in_progress",
    notes: "Prefers a call over email.",
  },
  {
    name: "Sam Sample",
    company: "Fern & Field",
    email: "sam@fern.example",
    status: "waiting_payment",
  },
  {
    name: "Jo Placeholder",
    company: "Atlas Bikes",
    email: "jo@atlas.example",
    phone: "+1 555 0113",
    status: "completed",
  },
  {
    name: "Kim Mockup",
    company: "Juniper Books",
    email: "kim@juniper.example",
    status: "need_follow_up",
  },
]);

const [shop, garden, bikes, books] = await add("projects", [
  {
    name: "Online shop",
    client_id: harbor,
    description: "Move the shop off the old platform before the holidays.",
    portfolio_description: "A new online shop for a neighborhood coffee roaster.",
    status: "active",
    progress: 60,
    budget: 9500,
    due_date: day(24),
    is_public: true,
  },
  {
    name: "Garden planner",
    client_id: fern,
    description: "Internal tool, phase two.",
    status: "active",
    progress: 25,
    budget: 6000,
    due_date: day(45),
  },
  {
    name: "Bike configurator",
    client_id: atlas,
    portfolio_description: "Build a bike in your browser, and see the price as you go.",
    status: "completed",
    progress: 100,
    budget: 12000,
    due_date: day(-40),
    is_public: true,
  },
  {
    name: "Reading club",
    client_id: juniper,
    portfolio_description: "A members' area for a bookshop's monthly reading club.",
    status: "on-hold",
    progress: 10,
    budget: 4000,
    is_public: true,
  },
]);

await add("tasks", [
  { title: "Send the design for approval", project_id: shop, priority: "high", due_date: day(-1) },
  { title: "Set up payments", project_id: shop, priority: "high", due_date: day(3) },
  { title: "Write the product texts", project_id: shop, priority: "medium", due_date: day(8) },
  { title: "Interview two gardeners", project_id: garden, priority: "medium", due_date: day(5) },
  { title: "Back up the website", priority: "low", due_date: day(12) },
  { title: "Collect feedback", project_id: bikes, priority: "low", completed: true },
  { title: "Kick-off meeting", project_id: shop, priority: "medium", completed: true },
]);

await add("events", [
  { title: "Design review", project_id: shop, event_date: day(2), event_type: "meeting" },
  { title: "Call with Kim", project_id: books, event_date: day(6), event_type: "meeting" },
]);

const invoices = [
  { ago: 5, client_id: atlas, project_id: bikes, amount: 3000 },
  { ago: 4, client_id: atlas, project_id: bikes, amount: 4500 },
  { ago: 3, client_id: juniper, project_id: books, amount: 1200 },
  { ago: 2, client_id: atlas, project_id: bikes, amount: 4500 },
  { ago: 1, client_id: harbor, project_id: shop, amount: 2500 },
  { client_id: fern, project_id: garden, amount: 1500, created_at: day(-20), due_date: day(-6) },
  { client_id: harbor, project_id: shop, amount: 3800, created_at: day(-4), due_date: day(10) },
  { client_id: harbor, project_id: shop, amount: 3200, status: "paid", paid_date: day(0) },
];
const perYear = {};
await add(
  "invoices",
  invoices.map(({ ago, ...invoice }) => {
    if (ago) {
      const date = month(ago);
      Object.assign(invoice, { status: "paid", created_at: date, paid_date: date });
    }
    const year = (invoice.created_at ?? day(0)).slice(0, 4);
    perYear[year] = (perYear[year] ?? 0) + 1;
    const number = String(perYear[year]).padStart(4, "0");
    return { ...invoice, invoice_number: `INV-${year}-${number}` };
  }),
);

await add("proposals", [
  {
    title: "Website for Harbor Coffee",
    client_id: harbor,
    recipient_email: "alex@harbor.example",
    introduction: "Dear Alex,\n\nThank you for the good conversation. This is what we suggest.",
    line_items: [
      { id: "1", description: "Design", price: 3500 },
      { id: "2", description: "Development", price: 6000 },
    ],
    total: 9500,
    status: "accepted",
  },
]);

// Leads come in the way visitors send them.
for (const lead of [
  {
    p_name: "Casey Demo",
    p_email: "casey@willow.example",
    p_company: "Willow Yoga",
    p_message: "We need a site where people can see the timetable and book a class.",
    p_budget_min: 3000,
    p_budget_max: 5000,
    p_service_ids: [design, build],
  },
  {
    p_name: "Riley Test",
    p_email: "riley@example.com",
    p_message: "Our logo is from 1998. Can you help?",
    p_service_ids: [brand],
  },
])
  await get(supabase.rpc("submit_lead", lead));

console.log(`
Added example data. Sign in with

  email     ${EMAIL}
  password  ${PASSWORD}
`);
