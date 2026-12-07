export const pathwayIds = ["ausbildung", "anerkennung", "chancenkarte", "study"] as const;

export type PathwayId = (typeof pathwayIds)[number];

export const germanLevels = ["A1", "A2", "B1", "B2"] as const;

export type GermanLevel = (typeof germanLevels)[number];

export const pathways: {
  id: PathwayId;
  title: string;
  summary: string;
}[] = [
  {
    id: "ausbildung",
    title: "Ausbildung",
    summary: "Paid nursing training in Germany when you do not yet hold a qualification.",
  },
  {
    id: "anerkennung",
    title: "Anerkennung",
    summary: "Recognition of a nursing qualification you already earned outside Germany.",
  },
  {
    id: "chancenkarte",
    title: "Chancenkarte",
    summary: "The opportunity card, for a job search after you can show points and funds.",
  },
  {
    id: "study",
    title: "Study",
    summary: "A German university degree, with admission, language proof, and a blocked account.",
  },
];

export function isPathwayId(value: string | undefined): value is PathwayId {
  return pathwayIds.some((id) => id === value);
}

export function isGermanLevel(value: string | undefined): value is GermanLevel {
  return germanLevels.some((level) => level === value);
}

export function pathwayTitle(id: PathwayId): string {
  return pathways.find((pathway) => pathway.id === id)?.title ?? id;
}
