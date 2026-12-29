// 50% or more AI-generated
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { AddResourceModal } from '@/features/resources/components/AddResourceModal';
import {
  MAX_RESOURCE_FILE_SIZE,
  MAX_RESOURCE_FILE_SIZE_MESSAGE,
} from '@/features/resources/types/resource';

describe('AddResourceModal', () => {
  it('does not render when isOpen is false', () => {
    const { container } = render(
      <AddResourceModal
        isOpen={false}
        onClose={() => {}}
        onAddResource={async () => {}}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders modal and triggers onClose on Cancel button or close icon', () => {
    const handleClose = vi.fn();
    render(
      <AddResourceModal
        isOpen={true}
        onClose={handleClose}
        onAddResource={async () => {}}
      />,
    );

    expect(screen.getByText('Add New Resource')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Cancel'));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('validates required fields and shows error messages', () => {
    render(
      <AddResourceModal
        isOpen={true}
        onClose={() => {}}
        onAddResource={async () => {}}
      />,
    );

    const submitBtn = screen.getByRole('button', { name: 'Add Resource' });
    fireEvent.click(submitBtn);

    const nameInput = screen.getByPlaceholderText(
      'e.g. LA 2028 Team Roster Guide',
    );
    fireEvent.change(nameInput, { target: { value: 'Valid Name' } });
    fireEvent.click(submitBtn);

    expect(
      screen.getByText('Please provide a valid URL for the resource.'),
    ).toBeInTheDocument();

    const fileTab = screen.getByRole('button', { name: /Upload File/i });
    fireEvent.click(fileTab);
    fireEvent.click(submitBtn);
    expect(
      screen.getByText('Please select or drop a file to upload.'),
    ).toBeInTheDocument();

    const linkTab = screen.getByRole('button', { name: /Website Link/i });
    fireEvent.click(linkTab);
  });

  it('submits a new link resource with selected categories', async () => {
    const handleAdd = vi.fn();
    const handleClose = vi.fn();

    render(
      <AddResourceModal
        isOpen={true}
        nsoCategories={['Athletics Canada', 'Swimming Canada']}
        onClose={handleClose}
        onAddResource={handleAdd}
      />,
    );

    const nameInput = screen.getByPlaceholderText(
      'e.g. LA 2028 Team Roster Guide',
    );
    fireEvent.change(nameInput, { target: { value: 'Olympic Portal' } });

    const urlInput = screen.getByPlaceholderText('https://olympic.ca/handbook');
    fireEvent.change(urlInput, { target: { value: 'olympics.com' } });

    fireEvent.click(screen.getByRole('button', { name: 'Winter Games' }));
    const summerBtn = screen.getByRole('button', { name: 'Summer Games' });
    fireEvent.click(summerBtn);

    const nsoFilter = screen.getByPlaceholderText('Filter NSOs...');
    fireEvent.change(nsoFilter, { target: { value: 'Athletics' } });
    const athleticsBtn = screen.getByRole('button', {
      name: 'Athletics Canada',
    });
    fireEvent.click(athleticsBtn);

    const submitBtn = screen.getByRole('button', { name: 'Add Resource' });
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    expect(handleAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Olympic Portal',
        type: 'link',
        url: 'https://olympics.com',
        categories: expect.arrayContaining([
          'Winter Games',
          'Summer Games',
          'Athletics Canada',
        ]),
      }),
    );
    expect(handleClose).toHaveBeenCalled();
  });

  it('switches to file input, selects a file, and submits file resource', async () => {
    const handleAdd = vi.fn();
    const handleClose = vi.fn();

    render(
      <AddResourceModal
        isOpen={true}
        onClose={handleClose}
        onAddResource={handleAdd}
      />,
    );

    const fileTab = screen.getByRole('button', { name: /Upload File/i });
    fireEvent.click(fileTab);

    const file = new File(['mock content'], 'team_roster.pdf', {
      type: 'application/pdf',
    });
    const fileInput = document.querySelector('input[type="file"]')!;
    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(screen.getByText('team_roster.pdf')).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: 'Add Resource' });
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    expect(handleAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Team roster',
        type: 'file',
        categories: ['General'],
        file: expect.objectContaining({
          name: 'team_roster.pdf',
        }),
      }),
    );
    expect(handleClose).toHaveBeenCalled();
  });

  it('shows an upload progress indicator while a file is submitting', async () => {
    let resolveAdd: () => void = () => {};
    const handleAdd = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveAdd = resolve;
        }),
    );

    render(
      <AddResourceModal
        isOpen={true}
        onClose={() => {}}
        onAddResource={handleAdd}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Upload File/i }));
    const file = new File(['mock content'], 'team_roster.pdf', {
      type: 'application/pdf',
    });
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files: [file] },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Add Resource' }));
    });

    expect(screen.getByRole('status')).toHaveTextContent(
      'Uploading team_roster.pdf...',
    );
    expect(screen.getByRole('button', { name: 'Uploading...' })).toBeDisabled();

    await act(async () => {
      resolveAdd();
    });
  });

  it('rejects files over the size limit', async () => {
    const handleAdd = vi.fn();

    render(
      <AddResourceModal
        isOpen={true}
        onClose={() => {}}
        onAddResource={handleAdd}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Upload File/i }));

    const file = new File(['mock content'], 'huge.pdf', {
      type: 'application/pdf',
    });
    Object.defineProperty(file, 'size', {
      value: MAX_RESOURCE_FILE_SIZE + 1,
    });
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files: [file] },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Add Resource' }));
    });

    expect(
      screen.getByText(MAX_RESOURCE_FILE_SIZE_MESSAGE),
    ).toBeInTheDocument();
    expect(handleAdd).not.toHaveBeenCalled();
  });

  it('handles drag and drop file upload and drag states', () => {
    render(
      <AddResourceModal
        isOpen={true}
        onClose={() => {}}
        onAddResource={async () => {}}
      />,
    );

    const fileTab = screen.getByRole('button', { name: /Upload File/i });
    fireEvent.click(fileTab);

    const dropzone = screen
      .getByText(/Click to upload or drag and drop/i)
      .closest('[class*="border-dashed"]')!;
    fireEvent.dragOver(dropzone);
    fireEvent.dragLeave(dropzone);

    const imageFile = new File(['image-content'], 'badge.png', {
      type: 'image/png',
    });
    fireEvent.drop(dropzone, {
      dataTransfer: { files: [imageFile] },
    });

    expect(screen.getByText('badge.png')).toBeInTheDocument();
  });
  it('allows toggling categories on and off and validates empty resource name', () => {
    render(
      <AddResourceModal
        isOpen={true}
        onClose={() => {}}
        onAddResource={async () => {}}
      />,
    );

    // Click category to select, then click again to deselect
    const summerBtn = screen.getByRole('button', { name: 'Summer Games' });
    fireEvent.click(summerBtn);
    fireEvent.click(summerBtn);

    // Enter URL but clear name to trigger empty name validation
    const urlInput = screen.getByPlaceholderText('https://olympic.ca/handbook');
    fireEvent.change(urlInput, { target: { value: 'https://example.com' } });

    const nameInput = screen.getByPlaceholderText(
      'e.g. LA 2028 Team Roster Guide',
    );
    fireEvent.change(nameInput, { target: { value: '' } });

    const form = document.querySelector('form')!;
    fireEvent.submit(form);

    expect(
      screen.getByText('Please enter a name for the resource.'),
    ).toBeInTheDocument();
  });

  it('shows a fallback error when the submission fails', async () => {
    const handleAdd = vi.fn().mockRejectedValue('failed');

    render(
      <AddResourceModal
        isOpen={true}
        onClose={() => {}}
        onAddResource={handleAdd}
      />,
    );

    fireEvent.change(
      screen.getByPlaceholderText('e.g. LA 2028 Team Roster Guide'),
      { target: { value: 'Portal' } },
    );
    fireEvent.change(
      screen.getByPlaceholderText('https://olympic.ca/handbook'),
      { target: { value: 'https://example.com' } },
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Add Resource' }));
    });

    expect(screen.getByText('Unable to add the resource.')).toBeInTheDocument();
  });
});
