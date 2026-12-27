// 50% or more AI-generated
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { DashboardResourceRow } from '@/features/resources/components/DashboardResourceRow';
import { Resource } from '@/features/resources/types/resource';

describe('DashboardResourceRow', () => {
  it('renders resources and applies filters correctly based on viewerRole and NSO', () => {
    const mockResources: Resource[] = [
      {
        id: '1',
        name: 'General Folder',
        type: 'folder',
        categories: ['General'],
      },
      {
        id: '2',
        name: 'Summer File',
        type: 'file',
        fileUrl: 'test',
        categories: ['Summer Games'],
      },
      {
        id: '3',
        name: 'Winter File',
        type: 'file',
        fileUrl: 'test',
        categories: ['Winter Games'],
      },
      {
        id: '4',
        name: 'Admin Only File',
        type: 'file',
        fileUrl: 'test',
        categories: ['Badminton'],
      },
      {
        id: '5',
        name: 'Other NSO',
        type: 'file',
        fileUrl: 'test',
        categories: ['General', 'Alpine Canada'],
      },
      {
        id: '6',
        name: 'Alpine Only',
        type: 'file',
        fileUrl: 'test',
        categories: ['Alpine Canada'],
      },
    ];

    const { rerender } = render(
      <DashboardResourceRow
        nsoId="nso_1"
        gameSeason="Summer"
        nsoName="Badminton"
        nsoNames={['Alpine Canada', 'Badminton', 'Cross Country Skiing']}
        viewerRole="nso"
        resources={mockResources}
      />,
    );

    expect(screen.getByText('General Folder')).toBeInTheDocument();
    expect(screen.getByText('Summer File')).toBeInTheDocument();
    expect(screen.queryByText('Winter File')).not.toBeInTheDocument();
    expect(screen.getByText('Admin Only File')).toBeInTheDocument();
    expect(screen.queryByText('Other NSO')).not.toBeInTheDocument();
    expect(screen.queryByText('Alpine Only')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Manage Resources' }),
    ).not.toBeInTheDocument();

    rerender(
      <DashboardResourceRow
        nsoId="nso_2"
        gameSeason="Winter"
        nsoName="Cross Country Skiing"
        viewerRole="admin"
        resources={mockResources}
      />,
    );
    expect(screen.queryByText('Summer File')).not.toBeInTheDocument();
    expect(screen.getByText('Winter File')).toBeInTheDocument();
  });

  it('handles empty state and renders Manage Resources for overview', () => {
    render(<DashboardResourceRow resources={[]} />);
    expect(
      screen.getByText('No resources available for this dashboard.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Manage Resources' }),
    ).toBeInTheDocument();
  });

  it('opens folder modal and detail modal on click', () => {
    const mockResources: Resource[] = [
      {
        id: 'folder-1',
        name: 'General Folder',
        type: 'folder',
        categories: ['General'],
      },
      {
        id: 'file-1',
        name: 'Summer File',
        type: 'file',
        fileUrl: 'test',
        categories: ['Summer Games'],
      },
    ];
    render(
      <DashboardResourceRow gameSeason="Summer" resources={mockResources} />,
    );

    const folder = screen.getByText('General Folder');

    fireEvent.click(folder);
    expect(screen.getByText('This folder is empty.')).toBeInTheDocument();

    const windowOpenSpy = vi
      .spyOn(window, 'open')
      .mockImplementation(() => null);
    const file = screen.getByRole('button', { name: 'Summer File' });
    fireEvent.click(file);
    expect(windowOpenSpy).toHaveBeenCalledWith(
      'test',
      '_blank',
      'noopener,noreferrer',
    );
    windowOpenSpy.mockRestore();
  });

  it('handles link resource clicks and opening detail modal from folder child', () => {
    const childFile: Resource = {
      id: 'child-file',
      name: 'Child File',
      type: 'file',
      fileUrl: 'child-url',
      parentId: 'folder-1',
      categories: ['General'],
    };
    const mockResources: Resource[] = [
      {
        id: 'folder-1',
        name: 'General Folder',
        type: 'folder',
        categories: ['General'],
      },
      {
        id: 'link-1',
        name: 'Useful Link',
        type: 'link',
        URL: 'https://example.com',
        categories: ['General'],
      },
      childFile,
    ];

    render(<DashboardResourceRow resources={mockResources} />);

    const windowOpenSpy = vi
      .spyOn(window, 'open')
      .mockImplementation(() => null);

    const link = screen.getByRole('button', { name: 'Useful Link' });
    fireEvent.click(link);
    expect(windowOpenSpy).toHaveBeenCalledWith(
      'https://example.com',
      '_blank',
      'noopener,noreferrer',
    );

    // Click folder to open directory modal
    fireEvent.click(screen.getByText('General Folder'));
    expect(screen.getByText('Child File')).toBeInTheDocument();

    // Click child file inside folder to open file URL
    fireEvent.click(screen.getByRole('button', { name: 'Child File' }));
    expect(windowOpenSpy).toHaveBeenCalledWith(
      'child-url',
      '_blank',
      'noopener,noreferrer',
    );

    // Close folder modal
    const closeFolderBtn = screen.getByRole('button', {
      name: 'Close folder dialog',
    });
    fireEvent.click(closeFolderBtn);

    windowOpenSpy.mockRestore();
  });
});
