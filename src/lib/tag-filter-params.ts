import type { SearchParams } from "@/types";

export function canonicalTagFilterUrl(path: string, search: SearchParams) {
  if (search.tagsIds === undefined) return null;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (key === "tagsIds" || value === undefined) continue;
    for (const item of Array.isArray(value) ? value : [value]) {
      params.append(key, item);
    }
  }
  if (search.tagIds === undefined) {
    for (const item of Array.isArray(search.tagsIds)
      ? search.tagsIds
      : [search.tagsIds]) {
      params.append("tagIds", item);
    }
  }
  return `${path}?${params.toString()}`;
}
