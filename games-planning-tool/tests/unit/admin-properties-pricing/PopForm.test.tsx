// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import FormModal from '@/components/commons/PopForm';

const ui = {
  title: 'Test Title',
  submit: 'Create',
  pending: 'Creating…',
  cancel: 'Cancel',
  field: 'field',
  genericError: 'Something went wrong. Please try again.',
};

afterEach(cleanup);

function setup(
  overrides: Partial<React.ComponentProps<typeof FormModal>> = {},
) {
  const props = {
    open: true,
    onClose: vi.fn(),
    onReset: vi.fn(),
    onSubmit: vi.fn().mockResolvedValue({ ok: true }),
    title: ui.title,
    ...overrides,
  };
  render(
    <FormModal {...props}>
      <input aria-label={ui.field} />
    </FormModal>,
  );
  return { props, user: userEvent.setup() };
}

describe('FormModal', () => {
  it('renders nothing when closed', () => {
    setup({ open: false });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders the title, subtitle and children when open', () => {
    setup({ subtitle: 'A subtitle' });
    expect(screen.getByRole('dialog', { name: ui.title })).toBeInTheDocument();
    expect(screen.getByText('A subtitle')).toBeInTheDocument();
    expect(screen.getByLabelText(ui.field)).toBeInTheDocument();
  });

  it('uses custom button labels', () => {
    setup({ submitLabel: 'Send Invite' });
    expect(
      screen.getByRole('button', { name: 'Send Invite' }),
    ).toBeInTheDocument();
  });

  it('supports children as a function that receives isPending', () => {
    render(
      <FormModal
        open
        onClose={vi.fn()}
        title="T"
        onSubmit={vi.fn().mockResolvedValue({ ok: true })}
      >
        {({ isPending }) => <span>pending: {String(isPending)}</span>}
      </FormModal>,
    );
    expect(screen.getByText('pending: false')).toBeInTheDocument();
  });

  describe('closing', () => {
    it('Cancel calls onReset and onClose', async () => {
      const { props, user } = setup();
      await user.click(screen.getByRole('button', { name: ui.cancel }));
      expect(props.onReset).toHaveBeenCalledTimes(1);
      expect(props.onClose).toHaveBeenCalledTimes(1);
    });

    it('Escape closes the modal', async () => {
      const { props, user } = setup();
      await user.keyboard('{Escape}');
      expect(props.onClose).toHaveBeenCalledTimes(1);
    });

    it('clicking the backdrop closes, clicking inside does not', async () => {
      const { props, user } = setup();
      await user.click(screen.getByRole('dialog'));
      expect(props.onClose).not.toHaveBeenCalled();

      // the backdrop is the dialog's parent
      await user.click(screen.getByRole('dialog').parentElement!);
      expect(props.onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('submitting', () => {
    it('calls onSubmit and closes when it returns ok', async () => {
      const { props, user } = setup();
      await user.click(screen.getByRole('button', { name: ui.submit }));
      await waitFor(() => expect(props.onClose).toHaveBeenCalledTimes(1));
      expect(props.onSubmit).toHaveBeenCalledTimes(1);
      expect(props.onReset).toHaveBeenCalledTimes(1);
    });

    it('shows the error and stays open when onSubmit returns ok: false', async () => {
      const { props, user } = setup({
        onSubmit: vi.fn().mockResolvedValue({ ok: false, error: 'Name taken' }),
      });
      await user.click(screen.getByRole('button', { name: ui.submit }));
      expect(await screen.findByRole('alert')).toHaveTextContent('Name taken');
      expect(props.onClose).not.toHaveBeenCalled();
    });

    it('shows a generic error when onSubmit throws', async () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { props, user } = setup({
        onSubmit: vi.fn().mockRejectedValue(new Error('boom')),
      });
      await user.click(screen.getByRole('button', { name: ui.submit }));
      expect(await screen.findByRole('alert')).toHaveTextContent(
        ui.genericError,
      );
      expect(props.onClose).not.toHaveBeenCalled();
      spy.mockRestore();
    });

    it('clears the previous error when closed', async () => {
      const { user } = setup({
        onSubmit: vi.fn().mockResolvedValue({ ok: false, error: 'Nope' }),
      });
      await user.click(screen.getByRole('button', { name: ui.submit }));
      await screen.findByRole('alert');
      await user.click(screen.getByRole('button', { name: ui.cancel }));
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('while pending', () => {
    it('disables the buttons, shows the pending label and ignores Escape', async () => {
      let resolve!: (v: { ok: true }) => void;
      const onSubmit = vi.fn(
        () => new Promise<{ ok: true }>((r) => (resolve = r)),
      );
      const { props, user } = setup({ onSubmit, pendingLabel: ui.pending });

      await user.click(screen.getByRole('button', { name: ui.submit }));

      const pendingButton = await screen.findByRole('button', {
        name: ui.pending,
      });
      expect(pendingButton).toBeDisabled();
      expect(screen.getByRole('button', { name: ui.cancel })).toBeDisabled();

      await user.keyboard('{Escape}');
      expect(props.onClose).not.toHaveBeenCalled();

      await act(async () => resolve({ ok: true }));
      await waitFor(() => expect(props.onClose).toHaveBeenCalledTimes(1));
    });
  });
});
