import { MutationCache, QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { errorMessage, isNetworkError } from "./errors";

declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: { success?: string };
  }
}

export const queryClient: QueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Only a dropped connection is worth retrying. Other errors won't fix themselves.
      retry: (failures, error) => failures < 2 && isNetworkError(error),
    },
  },
  // Every change refreshes whatever is on screen and reports its result here, so no
  // page can forget to update another page's data or fail without saying so.
  mutationCache: new MutationCache({
    onSettled: () => {
      void queryClient.invalidateQueries();
    },
    onSuccess: (_data, _variables, _result, mutation) => {
      if (mutation.meta?.success) toast.success(mutation.meta.success);
    },
    onError: (error) => {
      toast.error(errorMessage(error));
    },
  }),
});
