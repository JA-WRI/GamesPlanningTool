// AI contribution: more than 50% AI-generated code
import { describe, it, expect, vi, afterEach } from 'vitest';
import { Resource } from '@/features/resources/types/resource';
import {
  filterNsosBySearch,
  getFileTypeIcon,
  getResourceExternalUrl,
  getResourceFaviconUrl,
  hasSameResourceOrder,
  matchesDashboardResourceFilter,
  openResourceInNewTab,
  toggleCategorySelection,
  toggleSelectedId,
} from '@/features/resources/utilities/resourceHelpers';

const makeFile = (overrides: Partial<Resource> = {}): Resource =>
  ({
    id: 'file-1',
    name: 'Report',
    type: 'file',
    categories: [],
    ...overrides,
  }) as Resource;

const makeLink = (URL: string): Resource => ({
  id: 'link-1',
  name: 'Link',
  type: 'link',
  URL,
  categories: [],
});

describe('resourceHelpers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getFileTypeIcon', () => {
    it('returns an empty string for links and folders', () => {
      expect(getFileTypeIcon(makeLink('https://example.com'))).toBe('');
      expect(
        getFileTypeIcon({
          id: 'folder-1',
          name: 'Folder',
          type: 'folder',
          categories: [],
        }),
      ).toBe('');
    });

    it('returns the expected icon for file extensions and MIME types', () => {
      expect(getFileTypeIcon(makeFile({ name: 'sheet.xlsx' }))).toBe(
        '/icons/file-spreadsheet.svg',
      );
      expect(
        getFileTypeIcon(
          makeFile({
            file: { name: 'manual', type: 'application/pdf' },
          }),
        ),
      ).toBe('/icons/file-pdf.svg');
      expect(
        getFileTypeIcon(
          makeFile({
            file: { name: 'photo', type: 'image/png' },
          }),
        ),
      ).toBe('/icons/file-image.svg');
      expect(getFileTypeIcon(makeFile({ name: 'script.ts' }))).toBe(
        '/icons/file-code.svg',
      );
      expect(getFileTypeIcon(makeFile({ name: 'unknown.bin' }))).toBe(
        '/icons/file-default.svg',
      );
    });
  });

  describe('resource URL helpers', () => {
    it('resolves external URLs for links and files', () => {
      expect(getResourceExternalUrl(makeLink('https://example.com'))).toBe(
        'https://example.com',
      );
      expect(getResourceExternalUrl(makeLink(''))).toBeNull();
      expect(
        getResourceExternalUrl(makeFile({ fileUrl: 'https://files/a.pdf' })),
      ).toBe('https://files/a.pdf');
      expect(getResourceExternalUrl(makeFile())).toBe('#');
      expect(
        getResourceExternalUrl({
          id: 'folder-1',
          name: 'Folder',
          type: 'folder',
          categories: [],
        }),
      ).toBeNull();
    });

    it('opens resources in a new tab with noopener and noreferrer', () => {
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
      expect(openResourceInNewTab(makeLink('https://example.com'))).toBe(true);
      expect(openSpy).toHaveBeenCalledWith(
        'https://example.com',
        '_blank',
        'noopener,noreferrer',
      );
      openSpy.mockClear();
      expect(openResourceInNewTab(makeFile({ fileUrl: '' }))).toBe(true);
      expect(openSpy).toHaveBeenCalledWith(
        '#',
        '_blank',
        'noopener,noreferrer',
      );
      openSpy.mockClear();
      expect(openResourceInNewTab(makeLink(''))).toBe(false);
      expect(openSpy).not.toHaveBeenCalled();
    });

    it('builds favicon URLs only for links with a URL', () => {
      expect(getResourceFaviconUrl(makeLink('example.com'))).toBe(
        'https://www.google.com/s2/favicons?domain_url=https%3A%2F%2Fexample.com&sz=128',
      );
      expect(getResourceFaviconUrl(makeLink(''))).toBe('');
      expect(getResourceFaviconUrl(makeFile({ fileUrl: 'test' }))).toBe('');
    });
  });

  describe('selection and category helpers', () => {
    it('toggles selected ids without mutating the original set', () => {
      const original = new Set(['a']);
      const added = toggleSelectedId(original, 'b');
      expect([...added]).toEqual(['a', 'b']);
      expect([...original]).toEqual(['a']);
      const removed = toggleSelectedId(added, 'a');
      expect([...removed]).toEqual(['b']);
    });

    it('toggles category selection', () => {
      expect(toggleCategorySelection(['General'], 'Summer Games')).toEqual([
        'General',
        'Summer Games',
      ]);
      expect(
        toggleCategorySelection(['General', 'Summer Games'], 'General'),
      ).toEqual(['Summer Games']);
    });

    it('filters NSOs case-insensitively', () => {
      expect(
        filterNsosBySearch(
          ['Athletics Canada', 'Swimming Canada'],
          'ATHLETICS',
        ),
      ).toEqual(['Athletics Canada']);
      expect(filterNsosBySearch(['Athletics Canada'], 'missing')).toEqual([]);
    });

    it('compares resource ordering by id, length and sequence', () => {
      const a = { id: '1' };
      const b = { id: '2' };
      expect(hasSameResourceOrder([a, b], [{ id: '1' }, { id: '2' }])).toBe(
        true,
      );
      expect(hasSameResourceOrder([a, b], [b, a])).toBe(false);
      expect(hasSameResourceOrder([a], [a, b])).toBe(false);
    });
  });

  describe('matchesDashboardResourceFilter', () => {
    it('filters resources by game season and allows General/Global', () => {
      const summer = makeFile({ categories: ['Summer Games'] });
      const winter = makeFile({ categories: ['Winter Games'] });
      const general = makeFile({ categories: ['General'] });
      expect(
        matchesDashboardResourceFilter(summer, {
          gameCategory: 'Summer Games',
        }),
      ).toBe(true);
      expect(
        matchesDashboardResourceFilter(winter, {
          gameCategory: 'Summer Games',
        }),
      ).toBe(false);
      expect(
        matchesDashboardResourceFilter(general, {
          gameCategory: 'Winter Games',
        }),
      ).toBe(true);
    });

    it('filters by viewer NSO unless the viewer is admin or coc', () => {
      const otherNso = makeFile({ categories: ['General', 'Alpine Canada'] });
      const options = {
        gameCategory: 'Summer Games',
        nsoCategoryRaw: 'Badminton',
        nsoNames: ['Alpine Canada', 'Badminton'],
        viewerRole: 'nso',
      };
      expect(matchesDashboardResourceFilter(otherNso, options)).toBe(false);
      expect(
        matchesDashboardResourceFilter(otherNso, {
          ...options,
          viewerRole: 'admin',
        }),
      ).toBe(true);
      expect(
        matchesDashboardResourceFilter(otherNso, {
          ...options,
          viewerRole: 'coc',
        }),
      ).toBe(true);
    });
  });
});
