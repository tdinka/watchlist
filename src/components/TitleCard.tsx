import Link from "next/link";
import { imageUrl, type Provider, type TitleSummary } from "@/lib/tmdb";
import type { Saved } from "@/lib/favorites";
import { formatLeavesOn, type LeavingDate } from "@/lib/leaving";
import { SaveButtons } from "@/components/SaveButtons";
import { ServiceLogo } from "@/components/ServiceLogos";
import { TrailerIcon } from "@/components/Trailer";

// A poster with as little around it as possible. On the poster: the bookmark
// (plus the heart and trailer buttons when the pointer is over it), and along
// its bottom edge the services it's on and a "Leaves ..." date. Under it: the
// name, and in grids one quiet line of facts.
export function TitleCard({
  title,
  services,
  saved,
  note,
  children,
  compact,
  leaving,
}: {
  title: TitleSummary;
  services?: Provider[];
  saved?: Saved | null; // which lists it's on; leave out to hide the save buttons
  note?: string | null;
  children?: React.ReactNode;
  compact?: boolean; // in a sideways-scrolling row: smaller, name only
  leaving?: LeavingDate | null; // soonest date it leaves one of your services
}) {
  const poster = imageUrl(title.posterPath, "w342");
  const href = `/title/${title.mediaType}/${title.id}`;
  const facts = [title.mediaType === "tv" ? "Series" : "Movie", title.year, title.rating ? `★ ${title.rating}` : null].filter(Boolean);
  const hasFooter = Boolean(leaving) || Boolean(services?.length);
  return (
    <div className={`group relative flex flex-col ${compact ? "w-32 shrink-0 sm:w-40" : ""}`}>
      <div className="relative overflow-hidden rounded-xl bg-night-raised">
        <Link href={href} className="block" aria-label={title.title}>
          {poster ? (
            <img src={poster} alt="" loading="lazy" className="aspect-[2/3] w-full object-cover transition duration-300 group-hover:scale-[1.03]" />
          ) : (
            <div className="grid aspect-[2/3] place-items-center p-3 text-center text-sm text-paper-muted">{title.title}</div>
          )}
        </Link>
        {hasFooter && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-night/90 to-transparent px-1.5 pb-1.5 pt-8 sm:px-2 sm:pb-2">
            <div className="flex gap-1">{services?.map((p) => <ServiceLogo key={p.id} provider={p} size={18} />)}</div>
            {leaving && (
              <span className="whitespace-nowrap rounded-full bg-ebb px-1.5 py-0.5 text-[10px] font-semibold text-night sm:px-2 sm:text-[11px]" title={`Leaves ${leaving.service}`}>
                Leaves {formatLeavesOn(leaving.leavesOn)}
              </span>
            )}
          </div>
        )}
        <div className="poster-extra absolute left-1.5 top-1.5">
          <TrailerIcon title={title.title} mediaType={title.mediaType} tmdbId={title.id} />
        </div>
        {saved !== undefined && (
          <div className="absolute right-1.5 top-1.5">
            <SaveButtons
              tmdbId={title.id}
              mediaType={title.mediaType}
              title={title.title}
              posterPath={title.posterPath}
              initial={saved}
              variant="icons"
            />
          </div>
        )}
      </div>
      <div className="mt-2 min-w-0">
        <Link href={href} className={`${compact ? "line-clamp-1" : "line-clamp-2"} text-sm font-medium leading-snug hover:underline`}>
          {title.title}
        </Link>
        {!compact && (
          <p className="mt-0.5 text-xs text-paper-faint">
            {facts.join(" · ")}
            {saved?.watched && " · ✓ Watched"}
          </p>
        )}
        {note && <p className="mt-0.5 line-clamp-1 text-xs text-paper-muted">{note}</p>}
        {children}
      </div>
    </div>
  );
}

export function TitleGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">{children}</div>;
}

export function TitleRow({ heading, href, children }: { heading: string; href?: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">{heading}</h2>
        {href && (
          <Link href={href} className="text-sm text-paper-faint hover:text-paper">
            See all
          </Link>
        )}
      </div>
      <div className="scroll-row">{children}</div>
    </section>
  );
}
