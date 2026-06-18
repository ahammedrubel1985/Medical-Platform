import { useListBanners, useListAdvertisements } from "@workspace/api-client-react";

const sizeHeight: Record<string, string> = {
  small: "h-24 sm:h-28",
  medium: "h-36 sm:h-44",
  large: "h-52 sm:h-72",
};

function PromoImage({
  imageUrl, title, linkUrl, heightClass,
}: { imageUrl?: string | null; title: string; linkUrl?: string | null; heightClass: string }) {
  if (!imageUrl) return null;
  const img = (
    <div className={`w-full ${heightClass} overflow-hidden rounded-xl bg-muted`}>
      <img src={imageUrl} alt={title} className="h-full w-full object-cover" loading="lazy" />
    </div>
  );
  return linkUrl ? (
    <a href={linkUrl} target="_blank" rel="noreferrer" className="block transition-opacity hover:opacity-95">{img}</a>
  ) : img;
}

/** Renders active banners for a given position. */
export function BannerSlot({ position, className = "" }: { position: string; className?: string }) {
  const { data: banners } = useListBanners({ position });
  if (!banners?.length) return null;
  const sorted = [...banners].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  return (
    <div className={`container mx-auto px-4 space-y-3 ${className}`}>
      {sorted.map((b) => (
        <PromoImage key={b.id} imageUrl={b.imageUrl} title={b.title} linkUrl={b.linkUrl}
          heightClass={sizeHeight[b.size ?? "medium"] ?? sizeHeight.medium} />
      ))}
    </div>
  );
}

/** Renders active advertisements (date-windowed server-side) for a given location. */
export function AdSlot({ location, className = "" }: { location: string; className?: string }) {
  const { data: ads } = useListAdvertisements({ location });
  if (!ads?.length) return null;
  const sorted = [...ads].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
  return (
    <div className={`container mx-auto px-4 ${className}`}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((ad) => (
          <PromoImage key={ad.id} imageUrl={ad.imageUrl} title={ad.title} linkUrl={ad.linkUrl} heightClass="h-32 sm:h-36" />
        ))}
      </div>
    </div>
  );
}
