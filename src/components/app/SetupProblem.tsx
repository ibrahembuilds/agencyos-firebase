import { Button } from "@/components/ui/button";
import { config } from "@/lib/config";
import { errorMessage, isMissingMigration, isNetworkError } from "@/lib/errors";
import { FullPageMessage } from "./FullPageMessage";

const code = "block overflow-x-auto whitespace-pre rounded-md bg-muted p-3 text-sm text-foreground";
const text = "text-muted-foreground";

/** Shown when the app was started without knowing which Supabase project to use. */
export function NotConfigured() {
  return (
    <FullPageMessage title="Connect AgencyOS to Supabase">
      <p className={text}>
        Set these two values, then restart the app. With npm they go in <code>.env.local</code>, and
        with Docker in <code>.env</code>.
      </p>
      <code className={code}>
        {
          "VITE_SUPABASE_URL=https://your-project.supabase.co\nVITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_…"
        }
      </code>
      <p className={text}>
        You'll find both in your Supabase project, under <strong>Connect</strong>. To try AgencyOS
        on this computer without an account, run <code>npm run setup</code>.
      </p>
    </FullPageMessage>
  );
}

/** Explains why the very first request to the database failed, and what to do about it. */
export function DatabaseProblem({ error, retry }: { error: unknown; retry: () => void }) {
  let title = "AgencyOS can't use the database";
  let help = <p className={text}>{errorMessage(error)}</p>;

  if (isMissingMigration(error)) {
    title = "The database needs an update";
    help = (
      <>
        <p className={text}>
          Your Supabase project is connected, but the AgencyOS tables are missing or out of date.
          Apply the migrations from the AgencyOS folder:
        </p>
        <code className={code}>
          {"npx supabase link --project-ref YOUR_PROJECT_REF\nnpx supabase db push --remote"}
        </code>
      </>
    );
  } else if (isNetworkError(error)) {
    title = "Can't reach Supabase";
    help = (
      <p className={text}>
        No answer from <code className="break-all">{config.supabaseUrl}</code>. Check the address
        and that the project is running. Supabase pauses free projects that haven't been used for a
        while.
      </p>
    );
  }

  return (
    <FullPageMessage title={title}>
      {help}
      <Button onClick={retry}>Try again</Button>
    </FullPageMessage>
  );
}
