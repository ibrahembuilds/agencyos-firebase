import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import type { Tables } from "@/lib/database.types";
import { formatMoney, formatMoneyRange } from "@/lib/money";
import { supabase } from "@/lib/supabase";

export type Profile = Tables<"profiles">;

/** The agency's own details and branding. */
export function useProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["profile"],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select().eq("id", user!.id).single();
      if (error) throw error;
      return data;
    },
  });
}

/** Formats amounts in the agency's currency. */
export function useMoney() {
  const currency = useProfile().data?.currency ?? "USD";
  return {
    currency,
    money: (amount: number) => formatMoney(amount, currency),
    range: (from: number | null, to: number | null) => formatMoneyRange(from, to, currency),
  };
}
