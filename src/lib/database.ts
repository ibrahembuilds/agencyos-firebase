import { supabase } from "@/integrations/supabase/client";

type Value = unknown;
// The compatibility layer preserves the dynamic document shape used by the
// existing MVP screens while the app transitions to generated Supabase types.
type Row = Record<string, any>;

type CollectionReference = {
  kind: "collection";
  table: string;
};

export type DocumentReference = {
  kind: "document";
  table: string;
  id: string;
};

type FilterConstraint = {
  kind: "where";
  field: string;
  operator: "==" | "!=" | ">" | ">=" | "<" | "<=";
  value: Value;
};

type OrderConstraint = {
  kind: "order";
  field: string;
  direction: "asc" | "desc";
};

type LimitConstraint = {
  kind: "limit";
  count: number;
};

type QueryConstraint = FilterConstraint | OrderConstraint | LimitConstraint;

type QueryReference = CollectionReference & {
  constraints: QueryConstraint[];
};

class DocumentSnapshot {
  constructor(
    readonly ref: DocumentReference,
    private readonly row: Row | null,
  ) {}

  get id() {
    return this.ref.id;
  }

  exists() {
    return this.row !== null;
  }

  data() {
    return this.row ?? {};
  }
}

class QuerySnapshot {
  constructor(readonly docs: DocumentSnapshot[]) {}

  get size() {
    return this.docs.length;
  }

  get empty() {
    return this.docs.length === 0;
  }
}

export const db = supabase;

export function collection(_client: unknown, table: string): CollectionReference {
  return { kind: "collection", table };
}

export function doc(
  clientOrCollection: unknown | CollectionReference,
  table?: string,
  id?: string,
): DocumentReference {
  if (isCollectionReference(clientOrCollection)) {
    return {
      kind: "document",
      table: clientOrCollection.table,
      id: table || crypto.randomUUID(),
    };
  }

  if (!table) throw new Error("A table name is required.");
  return { kind: "document", table, id: id || crypto.randomUUID() };
}

export function where(
  field: string,
  operator: FilterConstraint["operator"],
  value: Value,
): FilterConstraint {
  return { kind: "where", field, operator, value };
}

export function orderBy(field: string, direction: "asc" | "desc" = "asc"): OrderConstraint {
  return { kind: "order", field, direction };
}

export function limit(count: number): LimitConstraint {
  return { kind: "limit", count };
}

export function query(
  reference: CollectionReference,
  ...constraints: QueryConstraint[]
): QueryReference {
  return { ...reference, constraints };
}

export async function getDocs(reference: CollectionReference | QueryReference) {
  let request = supabase.from(reference.table).select("*");
  const constraints = "constraints" in reference ? reference.constraints : [];

  for (const constraint of constraints) {
    if (constraint.kind === "where") {
      request = applyFilter(request, constraint);
    } else if (constraint.kind === "order") {
      request = request.order(constraint.field, { ascending: constraint.direction === "asc" });
    } else {
      request = request.limit(constraint.count);
    }
  }

  const { data, error } = await request;
  if (error) throw error;

  return new QuerySnapshot(
    (data ?? []).map((row) =>
      new DocumentSnapshot(
        { kind: "document", table: reference.table, id: String(row.id) },
        row,
      ),
    ),
  );
}

export async function getCountFromServer(reference: CollectionReference | QueryReference) {
  let request = supabase.from(reference.table).select("*", { count: "exact", head: true });
  const constraints = "constraints" in reference ? reference.constraints : [];

  for (const constraint of constraints) {
    if (constraint.kind === "where") request = applyFilter(request, constraint);
  }

  const { count, error } = await request;
  if (error) throw error;
  return { data: () => ({ count: count ?? 0 }) };
}

export async function getDoc(reference: DocumentReference) {
  const { data, error } = await supabase
    .from(reference.table)
    .select("*")
    .eq("id", reference.id)
    .maybeSingle();

  if (error) throw error;
  return new DocumentSnapshot(reference, data);
}

export async function addDoc(reference: CollectionReference, values: Row) {
  const id = crypto.randomUUID();
  const { error } = await supabase.from(reference.table).insert({ id, ...values });
  if (error) throw error;
  return { id };
}

export async function setDoc(reference: DocumentReference, values: Row, options?: { merge?: boolean }) {
  const payload = { id: reference.id, ...values };
  const request = options?.merge
    ? supabase.from(reference.table).upsert(payload, { onConflict: "id" })
    : supabase.from(reference.table).upsert(payload, { onConflict: "id" });
  const { error } = await request;
  if (error) throw error;
}

export async function updateDoc(reference: DocumentReference, values: Row) {
  const { error } = await supabase.from(reference.table).update(values).eq("id", reference.id);
  if (error) throw error;
}

export async function deleteDoc(reference: DocumentReference) {
  const { error } = await supabase.from(reference.table).delete().eq("id", reference.id);
  if (error) throw error;
}

export function writeBatch(_client: unknown) {
  const operations: Array<() => Promise<void>> = [];

  return {
    set(reference: DocumentReference, values: Row) {
      operations.push(() => setDoc(reference, values));
    },
    update(reference: DocumentReference, values: Row) {
      operations.push(() => updateDoc(reference, values));
    },
    delete(reference: DocumentReference) {
      operations.push(() => deleteDoc(reference));
    },
    async commit() {
      await Promise.all(operations.map((operation) => operation()));
    },
  };
}

export async function uploadPublicFile(bucket: string, path: string, file: File) {
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw error;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export async function removePublicFile(bucket: string, publicUrl: string) {
  const marker = `/object/public/${bucket}/`;
  const path = decodeURIComponent(publicUrl.split(marker)[1] || "");
  if (!path) return;
  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) throw error;
}

export async function getInstallationOwnerId() {
  const { data, error } = await supabase.rpc("installation_owner_id");
  if (error) throw error;
  return data as string | null;
}

function isCollectionReference(value: unknown): value is CollectionReference {
  return Boolean(value && typeof value === "object" && "kind" in value && value.kind === "collection");
}

// Supabase uses a different generic builder type after each filter operation.
function applyFilter(request: any, constraint: FilterConstraint) {
  switch (constraint.operator) {
    case "==":
      return constraint.value === null
        ? request.is(constraint.field, null)
        : request.eq(constraint.field, constraint.value);
    case "!=":
      return request.neq(constraint.field, constraint.value);
    case ">":
      return request.gt(constraint.field, constraint.value);
    case ">=":
      return request.gte(constraint.field, constraint.value);
    case "<":
      return request.lt(constraint.field, constraint.value);
    case "<=":
      return request.lte(constraint.field, constraint.value);
  }
}
