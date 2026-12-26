// @vitest-environment jsdom
//50% or more AI generated
import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it } from 'vitest';
import NotFound from '@/app/not-found';

afterEach(cleanup);

describe('NotFound page', () => {
  it('shows the 404 code, title and message', () => {
    render(<NotFound />);

    expect(screen.getByText('404')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'The page you’re looking for doesn’t exist or has been moved.',
      ),
    ).toBeInTheDocument();
  });

  it('has a link back to home', () => {
    render(<NotFound />);

    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute(
      'href',
      '/',
    );
  });
});
