// @vitest-environment jsdom
//50% or more AI generated
import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it } from 'vitest';
import StatusPage from '@/components/commons/StatusPage';

afterEach(cleanup);

describe('StatusPage', () => {
  it('shows the code, title and message it is given', () => {
    render(
      <StatusPage code={418} title="Test title" message="Test message." />,
    );

    expect(screen.getByText('418')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Test title' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Test message.')).toBeInTheDocument();
  });

  it('has a link back to home', () => {
    render(<StatusPage code={403} title="Title" message="Message" />);

    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute(
      'href',
      '/',
    );
  });
});
