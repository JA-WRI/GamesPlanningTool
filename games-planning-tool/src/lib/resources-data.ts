// 50% or more AI-generated
import {
  Resource,
  DEFAULT_CATEGORY,
} from '@/features/resources/types/resource';

export function normalizeResourceCategories(categories: unknown): string[] {
  const filtered = Array.isArray(categories)
    ? categories.filter(
        (category): category is string =>
          typeof category === 'string' && category.trim().length > 0,
      )
    : [];
  if (filtered.length === 0) {
    return [DEFAULT_CATEGORY];
  }
  return filtered;
}

export function getFolderChildren(
  resources: Resource[],
  folderId: string,
): Resource[] {
  return resources.filter((r) => r.parentId === folderId);
}

export function resourceMatchesQuery(
  resource: Resource,
  normalizedQuery: string,
): boolean {
  return (
    resource.name.toLowerCase().includes(normalizedQuery) ||
    resource.categories.some((c) => c.toLowerCase().includes(normalizedQuery))
  );
}

export function getDescendantResourceIds(
  resources: Resource[],
  rootFolderId: string,
): string[] {
  const result: string[] = [];
  const queue: string[] = [rootFolderId];

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    const children = resources.filter((r) => r.parentId === currentId);
    for (const child of children) {
      result.push(child.id);
      if (child.type === 'folder') {
        queue.push(child.id);
      }
    }
  }

  return result;
}
