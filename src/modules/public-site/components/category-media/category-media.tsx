import type { ServiceCategoryGroup } from "../../../../shared/lib/group-services";
import { categoryImage } from "../../lib/catalog";

type CategoryMediaProps = {
  group: ServiceCategoryGroup;
  className?: string;
  hoverZoom?: boolean;
};

// Always square — every category photo in the catalog is a 500×500 square,
// so this never crops or upscales one into a wider frame.
export function CategoryMedia({ group, className = "", hoverZoom = false }: CategoryMediaProps) {
  const image = categoryImage(group);

  return (
    <div className={`relative aspect-square overflow-hidden bg-ink-100 ${className}`}>
      {image ? (
        <img
          src={image}
          alt={group.category}
          loading="lazy"
          className={`h-full w-full object-cover ${
            hoverZoom ? "transition duration-500 ease-out group-hover:scale-105" : ""
          }`}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-[#ececef] p-4 text-center">
          <span className="font-display text-base leading-snug font-semibold text-ink-900 sm:text-xl">
            {group.category}
          </span>
        </div>
      )}
    </div>
  );
}
