import type { Service } from "../../apis/services-api";

export type ServiceCategoryGroup = {
  category: string;
  services: Service[];
};

// Groups the flat services list by category, preserving the order
// categories first appear in (which matches price, since the catalog is
// seeded/created category-by-category).
export function groupServicesByCategory(services: Service[]): ServiceCategoryGroup[] {
  const groups: ServiceCategoryGroup[] = [];
  const indexByCategory = new Map<string, number>();

  for (const service of services) {
    const existingIndex = indexByCategory.get(service.category);
    if (existingIndex === undefined) {
      indexByCategory.set(service.category, groups.length);
      groups.push({ category: service.category, services: [service] });
    } else {
      groups[existingIndex].services.push(service);
    }
  }

  return groups;
}
