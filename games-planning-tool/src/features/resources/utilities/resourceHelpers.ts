// AI contribution: more than 50% AI-generated code
import { Resource } from '@/features/resources/types/resource';

interface FileTypeRule {
  extensions: string[];
  mimeIncludes?: string[];
  mimeEquals?: string[];
  mimePrefixes?: string[];
  icon: string;
}

const FILE_TYPE_RULES: FileTypeRule[] = [
  {
    extensions: ['xlsx', 'xls', 'csv', 'tsv', 'ods', 'numbers'],
    mimeIncludes: ['spreadsheet', 'excel', 'csv'],
    icon: '/icons/file-spreadsheet.svg',
  },
  {
    extensions: ['doc', 'docx', 'odt', 'pages', 'rtf'],
    mimeIncludes: ['word', 'document'],
    icon: '/icons/file-document.svg',
  },
  {
    extensions: ['ppt', 'pptx', 'odp', 'key', 'presentation'],
    mimeIncludes: ['presentation', 'powerpoint'],
    icon: '/icons/file-presentation.svg',
  },
  {
    extensions: ['pdf'],
    mimeIncludes: ['pdf'],
    icon: '/icons/file-pdf.svg',
  },
  {
    extensions: ['txt', 'log', 'md', 'markdown'],
    mimeEquals: ['text/plain'],
    icon: '/icons/file-text.svg',
  },
  {
    extensions: [
      'js',
      'ts',
      'tsx',
      'jsx',
      'py',
      'json',
      'html',
      'css',
      'scss',
      'yaml',
      'yml',
      'xml',
      'sh',
      'bash',
      'sql',
      'java',
      'c',
      'cpp',
      'cs',
      'go',
      'rs',
      'php',
      'rb',
    ],
    mimeIncludes: ['json', 'javascript', 'code'],
    icon: '/icons/file-code.svg',
  },
  {
    extensions: [
      'png',
      'jpg',
      'jpeg',
      'gif',
      'webp',
      'svg',
      'bmp',
      'ico',
      'tiff',
    ],
    mimePrefixes: ['image/'],
    icon: '/icons/file-image.svg',
  },
];

function matchesFileTypeRule(
  ext: string,
  mime: string,
  rule: FileTypeRule,
): boolean {
  return (
    rule.extensions.includes(ext) ||
    (rule.mimeIncludes?.some((value) => mime.includes(value)) ?? false) ||
    (rule.mimeEquals?.includes(mime) ?? false) ||
    (rule.mimePrefixes?.some((value) => mime.startsWith(value)) ?? false)
  );
}

export function getFileTypeIcon(resource: Resource): string {
  if (resource.type !== 'file') return '';

  const fileName = resource.file?.name || resource.name || '';
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  const mime = (resource.file?.type || '').toLowerCase();
  const rule = FILE_TYPE_RULES.find((candidate) =>
    matchesFileTypeRule(ext, mime, candidate),
  );
  return rule?.icon ?? '/icons/file-default.svg';
}

export function getResourceExternalUrl(resource: Resource): string | null {
  if (resource.type === 'link') return resource.URL || null;
  if (resource.type === 'file') return resource.fileUrl || '#';
  return null;
}

export function openResourceInNewTab(resource: Resource): boolean {
  const url = getResourceExternalUrl(resource);
  if (!url) return false;
  window.open(url, '_blank', 'noopener,noreferrer');
  return true;
}

export function getResourceFaviconUrl(resource: Resource): string {
  if (resource.type !== 'link') return '';
  let url = resource.URL || '';
  if (url && !url.startsWith('http')) {
    url = 'https://' + url;
  }
  if (!url) return '';
  try {
    return `https://www.google.com/s2/favicons?domain_url=${encodeURIComponent(url)}&sz=128`;
  } catch {
    return '';
  }
}

export function toggleSelectedId(
  selectedIds: Set<string>,
  id: string,
): Set<string> {
  const next = new Set(selectedIds);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

export function toggleCategorySelection(
  selectedCategories: string[],
  category: string,
): string[] {
  return selectedCategories.includes(category)
    ? selectedCategories.filter((c) => c !== category)
    : [...selectedCategories, category];
}

export function filterNsosBySearch(
  nsoCategories: string[],
  searchFilter: string,
): string[] {
  const normalizedFilter = searchFilter.toLowerCase();
  return nsoCategories.filter((nso) =>
    nso.toLowerCase().includes(normalizedFilter),
  );
}

export function hasSameResourceOrder(
  first: { id: string }[],
  second: { id: string }[],
): boolean {
  if (first.length !== second.length) return false;
  for (let i = 0; i < first.length; i++) {
    if (first[i].id !== second[i].id) return false;
  }
  return true;
}

export function buildMainPageOrder(
  resources: Resource[],
  localOrdered: Resource[],
  ids: string[],
  targetId: string | null,
): Resource[] {
  let updated = resources.map((r) =>
    ids.includes(r.id) ? { ...r, parentId: null } : r,
  );
  const hasInjected = ids.some((id) => localOrdered.some((lr) => lr.id === id));
  if (hasInjected) {
    const reorderedIds = new Set(localOrdered.map((r) => r.id));
    const otherResources = updated.filter((r) => !reorderedIds.has(r.id));
    const finalOrdered = localOrdered
      .map((lr) => updated.find((u) => u.id === lr.id) || lr)
      .filter(Boolean) as Resource[];
    updated = [...otherResources, ...finalOrdered];
  } else if (targetId) {
    const reorderedIds = new Set(localOrdered.map((r) => r.id));
    const otherResources = updated.filter((r) => !reorderedIds.has(r.id));
    let newLocalOrdered = [...localOrdered];
    newLocalOrdered = newLocalOrdered.filter((r) => !ids.includes(r.id));
    const targetIndex = newLocalOrdered.findIndex((r) => r.id === targetId);
    const itemsToInsert = updated.filter((r) => ids.includes(r.id));
    if (targetIndex !== -1) {
      newLocalOrdered.splice(targetIndex, 0, ...itemsToInsert);
    } else {
      newLocalOrdered.push(...itemsToInsert);
    }
    updated = [...otherResources, ...newLocalOrdered];
  }
  return updated;
}

export interface DashboardResourceFilterOptions {
  gameCategory: string;
  nsoCategoryRaw?: string;
  nsoNames?: string[];
  viewerRole?: string;
}

export function matchesDashboardResourceFilter(
  resource: Resource,
  {
    gameCategory,
    nsoCategoryRaw,
    nsoNames = [],
    viewerRole,
  }: DashboardResourceFilterOptions,
): boolean {
  const lowerCats = resource.categories.map((c) => c.toLowerCase());
  const hasBothGamesCat = lowerCats.some(
    (c) => c.includes('general') || c.includes('global'),
  );
  const hasGameCat = lowerCats.some(
    (c) => c.includes('summer') || c.includes('winter'),
  );
  if (
    !hasBothGamesCat &&
    hasGameCat &&
    !lowerCats.some((c) => c.includes(gameCategory.toLowerCase()))
  ) {
    return false;
  }

  const isAdminOrCoc = viewerRole === 'admin' || viewerRole === 'coc';
  if (nsoCategoryRaw && !isAdminOrCoc) {
    const lowerNSOs = nsoNames.map((n) => n.toLowerCase());
    const hasNsoCat = lowerCats.some((c) =>
      lowerNSOs.some((nso) => c.includes(nso) || nso.includes(c)),
    );
    if (hasNsoCat) {
      const viewerNsoRaw = nsoCategoryRaw.toLowerCase();
      const matchesViewerNso = lowerCats.some(
        (c) => c.includes(viewerNsoRaw) || viewerNsoRaw.includes(c),
      );
      if (!matchesViewerNso) return false;
    }
  }

  return true;
}
