// @vitest-environment jsdom
//50% or more AI generated
import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, expect, it } from 'vitest';
import UnauthorizedPage from '@/app/(application)/unauthorized/page';

afterEach(cleanup);

it('shows the 403 code and title', () => {
  render(<UnauthorizedPage />);

  expect(screen.getByText('Error 403')).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: 'You don’t have access to this page' }),
  ).toBeInTheDocument();
});
