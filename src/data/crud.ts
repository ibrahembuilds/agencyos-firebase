import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Database, TablesInsert, TablesUpdate } from "@/lib/database.types";
import { supabase } from "@/lib/supabase";

type Table = keyof Database["public"]["Tables"];

// supabase-js cannot resolve its types for a table that is still generic, so these three
// hooks go through an untyped builder. What callers pass in is fully checked.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const from = (table: Table) => supabase.from(table) as any;

export function useInsert<T extends Table>(table: T, success?: string) {
  return useMutation({
    meta: { success },
    mutationFn: async (values: TablesInsert<T> | TablesInsert<T>[]) => {
      const { error } = await from(table).insert(values);
      if (error) throw error;
    },
  });
}

export function useUpdate<T extends Table>(table: T, success?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { success },
    // Show the change at once. The refresh that follows every mutation then replaces it
    // with what was really saved, also when saving failed.
    onMutate: ({ id, ...values }) => {
      queryClient.setQueryData<{ id: string }[]>([table], (rows) =>
        rows?.map((row) => (row.id === id ? { ...row, ...values } : row)),
      );
    },
    mutationFn: async ({ id, ...values }: TablesUpdate<T> & { id: string }) => {
      const { error } = await from(table).update(values).eq("id", id);
      if (error) throw error;
    },
  });
}

export function useRemove(table: Table, success?: string) {
  return useMutation({
    meta: { success },
    mutationFn: async (id: string) => {
      const { error } = await from(table).delete().eq("id", id);
      if (error) throw error;
    },
  });
}

const PAGE_SIZE = 500;

/** Supabase returns at most 1,000 rows per request, so read long lists page by page. */
export async function fetchAll<Row>(
  page: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: unknown }>,
): Promise<Row[]> {
  const rows: Row[] = [];
  for (let start = 0; ; start += PAGE_SIZE) {
    const { data, error } = await page(start, start + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}
