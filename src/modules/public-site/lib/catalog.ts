import { useEffect, useState } from "react";
import * as servicesApi from "../../../apis/services-api";
import { resolveImageUrl } from "../../../apis/api-client";
import { groupServicesByCategory, type ServiceCategoryGroup } from "../../../shared/lib/group-services";
import mensHair from "../../../assets/stock/category-mens-hair.jpg";
import womensHair from "../../../assets/stock/category-womens-hair.jpg";
import hairColour from "../../../assets/stock/category-hair-colour.jpg";
import makeup from "../../../assets/stock/category-makeup.jpg";
import nails from "../../../assets/stock/category-nails.jpg";
import skinCare from "../../../assets/stock/category-skin-care.jpg";
import spa from "../../../assets/stock/category-spa.jpg";
import waxing from "../../../assets/stock/category-waxing.jpg";
import combos from "../../../assets/stock/category-combos.jpg";

export type CatalogStatus = "loading" | "ready" | "error";

// Display order for the public menu — core hair categories first, the two
// photo-less categories last. Anything not listed keeps its catalog order
// after these.
const CATEGORY_ORDER = [
  "Men's Hair & Grooming",
  "Women's Hair",
  "Hair Colour & Chemical Services",
  "Skin Care & Facials",
  "Makeup, Bridal & Occasion",
  "Manicure, Pedicure & Nails",
  "Spa & Relaxation",
  "Waxing",
  "Signature Combos",
];

function orderGroups(groups: ServiceCategoryGroup[]): ServiceCategoryGroup[] {
  const rank = (category: string) => {
    const index = CATEGORY_ORDER.indexOf(category);
    return index === -1 ? CATEGORY_ORDER.length : index;
  };
  return [...groups].sort((a, b) => rank(a.category) - rank(b.category));
}

export function useServiceCatalog(): { groups: ServiceCategoryGroup[]; status: CatalogStatus } {
  const [groups, setGroups] = useState<ServiceCategoryGroup[]>([]);
  const [status, setStatus] = useState<CatalogStatus>("loading");

  useEffect(() => {
    let cancelled = false;
    servicesApi
      .listServiceCatalog()
      .then((services) => {
        if (cancelled) return;
        setGroups(orderGroups(groupServicesByCategory(services)));
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { groups, status };
}

// Bundled copy of each category's photo, used when no service in that
// category has an uploaded image. "women's" must be checked before "men's"
// since the former contains the latter.
const localCategoryImages: [string, string][] = [
  ["women's", womensHair],
  ["men's", mensHair],
  ["colour", hairColour],
  ["makeup", makeup],
  ["nail", nails],
  ["skin", skinCare],
  ["spa", spa],
  ["wax", waxing],
  ["combo", combos],
];

export function categoryImage(group: ServiceCategoryGroup): string | null {
  const uploaded = group.services.find((service) => service.image_url)?.image_url ?? null;
  if (uploaded) return resolveImageUrl(uploaded);
  const lower = group.category.toLowerCase();
  return localCategoryImages.find(([key]) => lower.includes(key))?.[1] ?? null;
}

export function categorySlug(category: string): string {
  return category
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// Cosmetic only — gold for women's content, silver for men's, per the brand
// palette notes in index.css.
export function categoryAccent(name: string): "gold" | "silver" | null {
  if (/\b(women|ladies|bridal)\b/i.test(name)) return "gold";
  if (/\b(men|gents?)\b/i.test(name)) return "silver";
  return null;
}

// The public site doesn't show prices, so drop the catalog's price
// disclaimers ("Starting price — may vary by…") from any description.
export function withoutPriceNote(text: string | null): string | null {
  if (!text) return null;
  const kept = text
    .split(/(?<=\.)\s+/)
    .filter((sentence) => !/price/i.test(sentence))
    .join(" ")
    .trim();
  return kept || null;
}

// Most catalog rows repeat one boilerplate note ("Starting price — may vary
// by…"). Shown once per category instead of under every single line.
export function sharedDescription(group: ServiceCategoryGroup): string | null {
  const counts = new Map<string, number>();
  for (const service of group.services) {
    if (service.description) counts.set(service.description, (counts.get(service.description) ?? 0) + 1);
  }
  let best: string | null = null;
  let bestCount = 0;
  for (const [description, count] of counts) {
    if (count > bestCount) {
      best = description;
      bestCount = count;
    }
  }
  return bestCount > group.services.length / 2 ? best : null;
}
