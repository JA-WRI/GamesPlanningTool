// AI contribution: 100% AI-Generated
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import AccreditationTypesForm from '@/features/system-settings/components/accreditation-types/AccreditationTypesForm';
import { createAccreditationType } from '@/features/system-settings/actions/createAccreditationType';

vi.mock('@/features/system-settings/actions/createAccreditationType', () => ({
  createAccreditationType: vi.fn(),
}));
vi.mock('@/features/system-settings/actions/saveAccreditationTypes', () => ({
  saveAccreditationTypes: vi.fn(),
}));
vi.mock(
  '@/features/system-settings/components/accreditation-types/AddAccreditationTypesForm',
  () => ({
    default: ({ onAdd }: { onAdd: (name: string) => Promise<void> }) => (
      <button type="button" onClick={() => void onAdd('   ')}>
        Submit invalid name
      </button>
    ),
  }),
);

it('rejects whitespace even if the add form submits an invalid name', async () => {
  render(<AccreditationTypesForm gameId={8} initialTypes={[]} />);
  fireEvent.click(screen.getByRole('button', { name: '+ Add type' }));
  fireEvent.click(screen.getByRole('button', { name: 'Submit invalid name' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Please enter an accreditation type name.',
  );
  expect(createAccreditationType).not.toHaveBeenCalled();
});
