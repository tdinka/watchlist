import { db } from "@/lib/db";
import { addFavorites, type FavoriteInput, type ListName } from "@/lib/favorites";

// The public demo: one shared, look-only "Guest" account that anyone can open
// without signing up (see /demo). It has its own household and sample lists,
// so nothing of a real person's is ever shown. Its services follow the
// first household made on this site (the owner's).

// Nobody can receive mail at .invalid, so nobody can sign in as it by code.
export const DEMO_EMAIL = "demo@watchlist.invalid";
// Real invite codes never contain 0, so this can't clash with one.
export const DEMO_INVITE = "DEMO00";

const SAMPLE: Record<ListName, FavoriteInput[]> = {
  loved: [
    { mediaType: "tv", tmdbId: 66732, title: "Stranger Things", posterPath: "/uOOtwVbSr4QDjAGIifLDwpb2Pdl.jpg" },
    { mediaType: "tv", tmdbId: 76331, title: "Succession", posterPath: "/z0XiwdrCQ9yVIr4O0pxzaAYRxdW.jpg" },
    { mediaType: "tv", tmdbId: 95396, title: "Severance", posterPath: "/pPHpeI2X1qEd1CS1SeyrdhZ4qnT.jpg" },
    { mediaType: "tv", tmdbId: 1396, title: "Breaking Bad", posterPath: "/anFx9aTOOYqgS3v7x3R84Kz67ly.jpg" },
    { mediaType: "movie", tmdbId: 872585, title: "Oppenheimer", posterPath: "/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg" },
    { mediaType: "movie", tmdbId: 792307, title: "Poor Things", posterPath: "/kCGlIMHnOm8JPXq3rXM6c5wMxcT.jpg" },
  ],
  want: [
    { mediaType: "tv", tmdbId: 100088, title: "The Last of Us", posterPath: "/dmo6TYuuJgaYinXBPjrgG9mB5od.jpg" },
    { mediaType: "movie", tmdbId: 693134, title: "Dune: Part Two", posterPath: "/6izwz7rsy95ARzTR3poZ8H6c5pp.jpg" },
    { mediaType: "tv", tmdbId: 95480, title: "Slow Horses", posterPath: "/AdYr4DjOgXvDUMwu6vEhZy1Rnxk.jpg" },
    { mediaType: "tv", tmdbId: 94997, title: "House of the Dragon", posterPath: "/7V0Ebks0GgpKvQ7QbLAIdX5dos4.jpg" },
    { mediaType: "tv", tmdbId: 136315, title: "The Bear", posterPath: "/eKfVzzEazSIjJMrw9ADa2x8ksLz.jpg" },
    { mediaType: "movie", tmdbId: 1064213, title: "Anora", posterPath: "/cgXk2tNYhJZLXdBDO5DidAVzQ82.jpg" },
  ],
  watched: [
    { mediaType: "movie", tmdbId: 346698, title: "Barbie", posterPath: "/iuFNMS8U5cb6xfzi51Dbkovj7vM.jpg" },
    { mediaType: "tv", tmdbId: 84773, title: "The Lord of the Rings: The Rings of Power", posterPath: "/bMXWXKM9ydUmMTNvDnYo9QtCBRt.jpg" },
  ],
};

// Finds the demo account, making it (and its sample lists) the first time,
// and keeps its services in step with the owner's household.
export async function ensureDemoUser() {
  const owner = await db.household.findFirst({ where: { inviteCode: { not: DEMO_INVITE } }, orderBy: { createdAt: "asc" }, select: { services: true } });
  const household = await db.household.upsert({
    where: { inviteCode: DEMO_INVITE },
    create: { name: "Demo household", inviteCode: DEMO_INVITE, ...(owner ? { services: owner.services } : {}) },
    update: owner ? { services: owner.services } : {},
  });
  const user = await db.user.upsert({
    where: { email: DEMO_EMAIL },
    create: { email: DEMO_EMAIL, name: "Guest", emailAlerts: false, householdId: household.id },
    update: {},
  });

  if ((await db.favorite.count({ where: { userId: user.id } })) === 0) {
    // Watched goes first: adding to Watched takes a title off Want to watch.
    for (const list of ["watched", "loved", "want"] as const) {
      await addFavorites(user, SAMPLE[list], list).catch((err) => console.error("Filling the demo lists failed:", err));
    }
  }
  // Guests can't mark alerts as seen, so old ones are cleared for them.
  await db.alert.updateMany({
    where: { userId: user.id, readAt: null, createdAt: { lt: new Date(Date.now() - 5 * 86_400_000) } },
    data: { readAt: new Date() },
  });
  return user;
}
