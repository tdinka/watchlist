import {
  discover,
  discoverByKeywords,
  getPersonCredits,
  searchKeywords,
  searchPeople,
  searchTitles,
  type Credit,
  type Keyword,
  type MediaType,
  type Person,
  type TitleSummary,
} from "@/lib/tmdb";

// Search looks in four places, in this order:
//  1. names: titles called something like the search (TMDB's own search);
//  2. people: if the search is someone's name ("Tom Hanks"), what they acted
//     in, directed, created or wrote;
//  3. themes: titles TMDB has tagged with a matching theme ("christmas",
//     "christmas eve", "santa claus"...), whatever they're called;
//  4. descriptions: popular titles on the household's services whose
//     description mentions the words.
// Each result says why it's there, so a film with no "Christmas" in its name
// doesn't look like a mistake.

export type Why = { kind: "name" } | { kind: "person"; label: string } | { kind: "theme"; theme: string } | { kind: "description" };
export type SearchResult = { title: TitleSummary; why: Why };

const MAX_THEMES = 12;
const THEME_PAGES: Record<MediaType, number> = { movie: 2, tv: 1 };
const DESCRIPTION_PAGES = 4;
const MAX_PERSON_TITLES = 40;

// Is the search a person's name? Only when it is their whole name, or at
// least two words of it. The best-known match wins.
export function pickPerson(query: string, people: Person[]): Person | null {
  const q = query.toLowerCase().replace(/\s+/g, " ");
  const words = q.split(" ").length;
  const matches = people.filter((p) => {
    const name = p.name.toLowerCase();
    // A one-word search only counts for someone well known by that one
    // name (Zendaya, Cher), not an obscure person who happens to share it.
    return words >= 2 ? name.includes(q) : name === q && p.popularity >= 1;
  });
  return matches.sort((a, b) => b.popularity - a.popularity)[0] ?? null;
}

// One entry per title, saying the most telling thing the person did on it.
const ROLE_ORDER: Credit["role"][] = ["created", "directed", "acted", "wrote"];
const ROLE_LABEL: Record<Credit["role"], string> = { directed: "Directed by", created: "Created by", acted: "With", wrote: "Written by" };

function personResults(person: Person, credits: Credit[]): SearchResult[] {
  const best = new Map<string, Credit>();
  for (const c of credits) {
    const key = `${c.title.mediaType}:${c.title.id}`;
    const have = best.get(key);
    if (!have || ROLE_ORDER.indexOf(c.role) < ROLE_ORDER.indexOf(have.role)) best.set(key, c);
  }
  return [...best.values()]
    .filter((c) => c.title.posterPath)
    .sort((a, b) => b.title.popularity - a.title.popularity)
    .slice(0, MAX_PERSON_TITLES)
    .map((c) => ({ title: c.title, why: { kind: "person", label: `${ROLE_LABEL[c.role]} ${person.name}` } }));
}

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// The search as whole words, so "art" doesn't match "party". A trailing "s"
// is allowed, so "vampire" also finds "vampires".
function wholeWords(query: string) {
  return new RegExp(`(^|[^a-z0-9])${escapeRegExp(query.toLowerCase())}s?($|[^a-z0-9])`, "i");
}

// The theme tags that really are about the search: the tag itself first, then
// tags that start with it, then ones that just contain it.
export function pickThemes(query: string, keywords: Keyword[]): Keyword[] {
  const q = query.toLowerCase();
  const match = wholeWords(query);
  const rank = (name: string) => (name === q ? 0 : name.startsWith(q) ? 1 : 2);
  return keywords
    .filter((k) => match.test(k.name))
    .sort((a, b) => rank(a.name.toLowerCase()) - rank(b.name.toLowerCase()))
    .slice(0, MAX_THEMES);
}

async function quiet<T>(work: Promise<T>, fallback: T): Promise<T> {
  try {
    return await work;
  } catch {
    return fallback;
  }
}

export async function searchEverything(query: string, providerIds: number[]): Promise<{ results: SearchResult[]; themes: string[] }> {
  // A failed name search is a real failure; the two extra layers are bonuses.
  const byNamePromise = searchTitles(query);
  const themed = query.length >= 3;
  const personPromise = themed
    ? quiet(
        (async () => {
          const person = pickPerson(query, await searchPeople(query));
          return person ? personResults(person, await getPersonCredits(person.id)) : [];
        })(),
        [],
      )
    : Promise.resolve([]);
  const themes = themed ? pickThemes(query, await quiet(searchKeywords(query), [])) : [];
  const themeIds = themes.map((k) => k.id);
  const types: MediaType[] = ["movie", "tv"];

  const themePages = themeIds.length
    ? types.flatMap((mediaType) => [
        // On the household's services first, then the best-known anywhere.
        ...(providerIds.length
          ? Array.from({ length: THEME_PAGES[mediaType] }, (_, i) => discoverByKeywords({ mediaType, keywordIds: themeIds, providerIds, page: i + 1 }))
          : []),
        discoverByKeywords({ mediaType, keywordIds: themeIds }),
      ])
    : [];
  const descriptionPages =
    themed && providerIds.length
      ? types.flatMap((mediaType) => Array.from({ length: DESCRIPTION_PAGES }, (_, i) => discover({ mediaType, providerIds, page: i + 1 })))
      : [];

  const [byName, byPerson, byTheme, popular] = await Promise.all([
    byNamePromise,
    personPromise,
    Promise.all(themePages.map((p) => quiet(p, { results: [], totalPages: 0 }))),
    Promise.all(descriptionPages.map((p) => quiet(p, { results: [], totalPages: 0 }))),
  ]);

  const seen = new Set<string>();
  const results: SearchResult[] = [];
  const add = (titles: TitleSummary[], why: Why) => {
    for (const title of titles) {
      const key = `${title.mediaType}:${title.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      results.push({ title, why });
    }
  };

  add(byName.results, { kind: "name" });
  for (const r of byPerson) add([r.title], r.why);
  const themeName = themes[0]?.name ?? query.toLowerCase();
  add(
    byTheme.flatMap((p) => p.results).sort((a, b) => b.popularity - a.popularity),
    { kind: "theme", theme: themeName },
  );
  const mentions = wholeWords(query);
  add(
    popular.flatMap((p) => p.results).filter((t) => mentions.test(t.overview)),
    { kind: "description" },
  );

  return { results, themes: themes.map((k) => k.name) };
}
