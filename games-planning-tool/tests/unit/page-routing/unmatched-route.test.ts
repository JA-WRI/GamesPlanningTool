//50% or more AI generated
import { expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found');
  },
}));

import UnmatchedPage from '@/app/(application)/[...unmatched]/page';

it('shows Not Found for a URL that matches no route', () => {
  expect(() => UnmatchedPage()).toThrow('not found');
});
