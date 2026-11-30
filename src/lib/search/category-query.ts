import { ageDivisions, awardTracks, bowStyles, genders, rounds } from "../reference/catalog.ts";

export const categoryFilterFields = ["discipline", "round", "bow", "age", "gender"] as const;

export type CategoryFilterField = (typeof categoryFilterFields)[number];

export type SearchParams = Record<string, string | string[] | undefined>;

export type CategoryQueryError = {
  field: CategoryFilterField;
  message: string;
};

export type CategoryQuery = {
  discipline: string | null;
  round: string | null;
  bow: string | null;
  bows: string[];
  age: string | null;
  ages: string[];
  gender: "male" | "female" | null;
  errors: CategoryQueryError[];
};

export type CategoryQueryOptions = {
  multiple?: readonly CategoryFilterField[];
};

type NamedOption = { code: string; name: string };

type SingleAccess = {
  write: (query: CategoryQuery, code: string) => void;
  read: (query: CategoryQuery) => string | null;
};

type RepeatableAccess = {
  writeOne: (query: CategoryQuery, code: string) => void;
  writeMany: (query: CategoryQuery, codes: string[]) => void;
  readOne: (query: CategoryQuery) => string | null;
  readMany: (query: CategoryQuery) => readonly string[];
};

type FieldAccess = {
  key: CategoryFilterField;
  label: string;
  canonical: (input: string) => string | null;
  order: (values: string[]) => string[];
  store: (query: CategoryQuery, values: string[], allowMany: boolean) => void;
  publish: (params: URLSearchParams, query: CategoryQuery, allowMany: boolean) => void;
};

const categoryFields: Record<CategoryFilterField, FieldAccess> = {
  discipline: singleCodeField("discipline", "discipline", awardTracks, {
    write: (query, code) => {
      query.discipline = code;
    },
    read: (query) => query.discipline,
  }),
  round: singleCodeField("round", "round", rounds, {
    write: (query, code) => {
      query.round = code;
    },
    read: (query) => query.round,
  }),
  bow: repeatableCodeField("bow", "bow style", bowStyles, {
    writeOne: (query, code) => {
      query.bow = code;
      query.bows = [code];
    },
    writeMany: (query, codes) => {
      query.bow = null;
      query.bows = codes;
    },
    readOne: (query) => query.bow,
    readMany: (query) => query.bows,
  }),
  age: repeatableCodeField("age", "age group", ageDivisions, {
    writeOne: (query, code) => {
      query.age = code;
      query.ages = [code];
    },
    writeMany: (query, codes) => {
      query.age = null;
      query.ages = codes;
    },
    readOne: (query) => query.age,
    readMany: (query) => query.ages,
  }),
  gender: genderField(),
};

export function parseCategoryQuery(
  searchParams: SearchParams,
  fields: readonly CategoryFilterField[],
  options?: CategoryQueryOptions,
): CategoryQuery {
  const query = emptyQuery();
  for (const field of fields) {
    readField(categoryFields[field], query, searchParams[field], allowsMany(options, field));
  }
  return query;
}

export function categoryQueryString(
  query: CategoryQuery,
  fields: readonly CategoryFilterField[],
  options?: CategoryQueryOptions,
): string {
  const params = new URLSearchParams();
  for (const field of fields) {
    writeField(categoryFields[field], params, query, allowsMany(options, field));
  }
  return params.toString();
}

export function categoryHref(
  pathname: string,
  query: CategoryQuery,
  fields: readonly CategoryFilterField[],
  options?: CategoryQueryOptions,
): string {
  const qs = categoryQueryString(query, fields, options);
  return qs ? `${pathname}?${qs}` : pathname;
}

export function shouldRedirectCategoryQuery(
  searchParams: SearchParams,
  parsed: CategoryQuery,
  fields: readonly CategoryFilterField[],
  options?: CategoryQueryOptions,
): boolean {
  if (parsed.errors.length > 0) return false;
  const incoming = describeIncoming(searchParams, fields, options);
  return incoming.normalize || incoming.text !== categoryQueryString(parsed, fields, options);
}

function singleCodeField(
  key: CategoryFilterField,
  label: string,
  options: readonly NamedOption[],
  access: SingleAccess,
): FieldAccess {
  return namedField(key, label, options, {
    order: keepOrder,
    store: (query, values) => {
      const code = values[0];
      if (code) access.write(query, code);
    },
    publish: (params, query) => {
      const value = access.read(query);
      if (value) params.set(key, value);
    },
  });
}

function repeatableCodeField(
  key: CategoryFilterField,
  label: string,
  options: readonly NamedOption[],
  access: RepeatableAccess,
): FieldAccess {
  return namedField(key, label, options, {
    order: catalogOrder(options),
    store: (query, values, allowMany) => storeRepeatable(access, query, values, allowMany),
    publish: (params, query, allowMany) => publishRepeatable(key, access, params, query, allowMany),
  });
}

function namedField(
  key: CategoryFilterField,
  label: string,
  options: readonly NamedOption[],
  access: Pick<FieldAccess, "order" | "store" | "publish">,
): FieldAccess {
  return {
    key,
    label,
    canonical: (input) => matchByCodeOrName(options, input)?.code ?? null,
    order: access.order,
    store: access.store,
    publish: access.publish,
  };
}

function genderField(): FieldAccess {
  return {
    key: "gender",
    label: "gender",
    canonical: genderCanonical,
    order: keepOrder,
    store: (query, values) => {
      query.gender = oneGender(values);
    },
    publish: (params, query) => {
      if (query.gender) params.set("gender", query.gender);
    },
  };
}

function readField(
  field: FieldAccess,
  query: CategoryQuery,
  raw: string | string[] | undefined,
  allowMany: boolean,
): void {
  const items = filledItems(raw);
  if (items.length === 0 || rejected(field, query, items, allowMany)) return;
  field.store(query, field.order(uniqueValues(field, items)), allowMany);
}

function writeField(
  field: FieldAccess,
  params: URLSearchParams,
  query: CategoryQuery,
  allowMany: boolean,
): void {
  field.publish(params, query, allowMany);
}

function rejected(
  field: FieldAccess,
  query: CategoryQuery,
  items: string[],
  allowMany: boolean,
): boolean {
  if (!allowMany && items.length > 1) {
    query.errors.push({ field: field.key, message: `Choose one ${field.label}.` });
    return true;
  }
  const unknown = items.find((item) => field.canonical(item) === null);
  if (unknown !== undefined) {
    query.errors.push({ field: field.key, message: `Unknown ${field.label} "${shown(unknown)}".` });
    return true;
  }
  return false;
}

function uniqueValues(field: FieldAccess, items: string[]): string[] {
  const values: string[] = [];
  for (const item of items) {
    const canonical = field.canonical(item);
    if (canonical && !values.includes(canonical)) values.push(canonical);
  }
  return values;
}

function keepOrder(values: string[]): string[] {
  return values;
}

function catalogOrder(options: readonly NamedOption[]): (values: string[]) => string[] {
  const rank = new Map(options.map((option, index) => [option.code, index]));
  return (values) => [...values].sort((left, right) => (rank.get(left) ?? 0) - (rank.get(right) ?? 0));
}

function storeRepeatable(
  access: RepeatableAccess,
  query: CategoryQuery,
  values: string[],
  allowMany: boolean,
): void {
  if (allowMany) {
    access.writeMany(query, values);
    return;
  }
  const code = values[0];
  if (code) access.writeOne(query, code);
}

function publishRepeatable(
  key: CategoryFilterField,
  access: RepeatableAccess,
  params: URLSearchParams,
  query: CategoryQuery,
  allowMany: boolean,
): void {
  if (allowMany) {
    for (const value of access.readMany(query)) params.append(key, value);
    return;
  }
  const value = access.readOne(query);
  if (value) params.set(key, value);
}

function emptyQuery(): CategoryQuery {
  return {
    discipline: null,
    round: null,
    bow: null,
    bows: [],
    age: null,
    ages: [],
    gender: null,
    errors: [],
  };
}

function allowsMany(options: CategoryQueryOptions | undefined, field: CategoryFilterField): boolean {
  return options?.multiple?.includes(field) ?? false;
}

function genderCanonical(input: string): string | null {
  const text = input.toLowerCase();
  const gender = genders.find((candidate) => genderMatches(candidate, text));
  return gender?.value ?? null;
}

function genderMatches(candidate: (typeof genders)[number], text: string): boolean {
  return candidate.value === text || candidate.code.toLowerCase() === text || candidate.name.toLowerCase() === text;
}

function oneGender(values: readonly string[]): CategoryQuery["gender"] {
  const male = values.includes("male");
  const female = values.includes("female");
  if (male === female) return null;
  return male ? "male" : "female";
}

function filledItems(raw: string | string[] | undefined): string[] {
  if (raw === undefined) return [];
  const list = Array.isArray(raw) ? raw : [raw];
  return list.map((item) => item.trim()).filter((item) => item !== "");
}

function matchByCodeOrName(options: readonly NamedOption[], input: string): NamedOption | undefined {
  const code = input.toUpperCase();
  const name = input.toLowerCase();
  return options.find((option) => option.code.toUpperCase() === code || option.name.toLowerCase() === name);
}

function shown(value: string): string {
  return value.length > 40 ? `${value.slice(0, 40)}…` : value;
}

function describeIncoming(
  searchParams: SearchParams,
  fields: readonly CategoryFilterField[],
  options?: CategoryQueryOptions,
) {
  const params = new URLSearchParams();
  let normalize = false;
  for (const field of fields) {
    const noted = noteIncoming(searchParams[field], allowsMany(options, field));
    if (noted.normalize) normalize = true;
    for (const value of noted.values) params.append(field, value);
  }
  return { text: params.toString(), normalize };
}

function noteIncoming(
  raw: string | string[] | undefined,
  allowMany: boolean,
): { values: string[]; normalize: boolean } {
  if (raw === undefined) return { values: [], normalize: false };
  const list = Array.isArray(raw) ? raw : [raw];
  const values = list.map((item) => item.trim()).filter((item) => item !== "");
  return {
    values: allowMany ? values : values.slice(0, 1),
    normalize: incomingNeedsNormalize(list, values, allowMany),
  };
}

function incomingNeedsNormalize(list: string[], values: string[], allowMany: boolean): boolean {
  if (list.length !== values.length) return true;
  if (list.some((item, index) => item !== values[index])) return true;
  if (!allowMany && values.length > 1) return true;
  return new Set(values).size !== values.length;
}
