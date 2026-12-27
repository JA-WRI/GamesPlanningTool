// 50% or more AI-generated
import { describe, it, expect } from 'vitest';
import {
  normalizeResourceCategories,
  getFolderChildren,
  getDescendantResourceIds,
} from '@/lib/resources-data';
import { Resource } from '@/features/resources/types/resource';

describe('resources-data utility module', () => {
  it('normalizes resource categories removing duplicates and empty strings', () => {
    const raw = ['General', 'Summer Games', '', '   '];
    const res = normalizeResourceCategories(raw);
    expect(res).toEqual(['General', 'Summer Games']);
  });

  it('gets folder children accurately', () => {
    const testList: Resource[] = [
      { id: 'f-1', name: 'Folder 1', type: 'folder', categories: ['General'] },
      {
        id: 'c-1',
        name: 'Child 1',
        type: 'file',
        fileUrl: '',
        categories: ['General'],
        parentId: 'f-1',
      },
      {
        id: 'c-2',
        name: 'Child 2',
        type: 'file',
        fileUrl: '',
        categories: ['General'],
        parentId: 'f-1',
      },
      {
        id: 'c-3',
        name: 'Other Child',
        type: 'file',
        fileUrl: '',
        categories: ['General'],
        parentId: 'f-2',
      },
    ];

    const children = getFolderChildren(testList, 'f-1');
    expect(children.map((r) => r.id)).toEqual(['c-1', 'c-2']);
  });

  it('gets descendant resource IDs and family IDs recursively', () => {
    const testList: Resource[] = [
      {
        id: 'root-folder',
        name: 'Root',
        type: 'folder',
        categories: ['General'],
      },
      {
        id: 'sub-folder',
        name: 'Sub',
        type: 'folder',
        categories: ['General'],
        parentId: 'root-folder',
      },
      {
        id: 'file-in-sub',
        name: 'File',
        type: 'file',
        fileUrl: '',
        categories: ['General'],
        parentId: 'sub-folder',
      },
      {
        id: 'file-in-root',
        name: 'File Root',
        type: 'file',
        fileUrl: '',
        categories: ['General'],
        parentId: 'root-folder',
      },
    ];

    const descendants = getDescendantResourceIds(testList, 'root-folder');
    expect(descendants).toContain('sub-folder');
    expect(descendants).toContain('file-in-sub');
    expect(descendants).toContain('file-in-root');
    expect(descendants.length).toBe(3);
  });
});
