import type { SearchResultItem } from "../types/api";

/**
 * Canciones representativas de un género. Los "mix" de YouTube duran horas y
 * /api/search los descarta como no-música, así que combinamos dos búsquedas de
 * canciones sueltas e intercalamos los resultados para dar variedad.
 */
export async function fetchGenreTracks(label: string, limit = 12): Promise<SearchResultItem[]> {
  const queries = [`${label} canciones populares`, `${label} official music video`];
  const responses = await Promise.all(
    queries.map((q) =>
      fetch(`/api/search?q=${encodeURIComponent(q)}`)
        .then((r) => r.json())
        .catch(() => null)
    )
  );
  const lists: SearchResultItem[][] = responses.map((d) =>
    d?.status === "success" && Array.isArray(d.result) ? d.result : []
  );

  const seen = new Set<string>();
  const merged: SearchResultItem[] = [];
  const longest = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < longest; i++) {
    for (const list of lists) {
      const item = list[i];
      if (item && !seen.has(item.ID)) {
        seen.add(item.ID);
        merged.push(item);
      }
    }
  }
  return merged.slice(0, limit);
}
