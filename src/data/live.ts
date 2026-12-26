import type { RealtimeChannel } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/lib/supabase";

/** Refreshes what is on screen soon after anyone on the team changes something. */
export function useLiveUpdates() {
  const queryClient = useQueryClient();
  useEffect(() => {
    let timer: number | undefined;
    let channel: RealtimeChannel | undefined;
    let left = false;

    const listen = async () => {
      // The channel is private, so the server has to know who is asking.
      await supabase.realtime.setAuth();
      if (left) return;
      channel = supabase
        .channel("team", { config: { private: true } })
        // The database says that something changed, but not what.
        .on("broadcast", { event: "changed" }, () => {
          // One action often changes several tables. Wait for the last one.
          window.clearTimeout(timer);
          timer = window.setTimeout(() => void queryClient.invalidateQueries(), 300);
        })
        .subscribe();
    };
    void listen();

    return () => {
      left = true;
      window.clearTimeout(timer);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [queryClient]);
}
