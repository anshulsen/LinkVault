// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CollectionDialog from './CollectionDialog.jsx';

afterEach(cleanup);

describe('CollectionDialog', () => {
  it('trims the name and turns a blank description into null', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<CollectionDialog collection={null} onClose={vi.fn()} onSave={onSave} />);

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: '  Reading  ' } });
    fireEvent.change(screen.getByLabelText(/Description/), { target: { value: '   ' } });
    fireEvent.submit(screen.getByRole('dialog').querySelector('form'));

    await waitFor(() => expect(onSave).toHaveBeenCalledWith({ name: 'Reading', description: null }));
  });

  it('rejects blank names and presents server validation errors', async () => {
    const onSave = vi.fn().mockRejectedValue(Object.assign(new Error('Name already invalid'), {
      errors: { name: 'The name is invalid.' },
    }));
    render(<CollectionDialog collection={null} onClose={vi.fn()} onSave={onSave} />);

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: '   ' } });
    fireEvent.submit(screen.getByRole('dialog').querySelector('form'));
    expect(screen.getByText('Enter a collection name.')).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Reading' } });
    fireEvent.submit(screen.getByRole('dialog').querySelector('form'));
    await waitFor(() => expect(screen.getByText('The name is invalid.')).toBeTruthy());
  });

  it('enforces the backend 120-character name limit', () => {
    const onSave = vi.fn();
    render(<CollectionDialog collection={null} onClose={vi.fn()} onSave={onSave} />);

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'x'.repeat(121) } });
    fireEvent.submit(screen.getByRole('dialog').querySelector('form'));

    expect(screen.getByText('Collection names must be 120 characters or fewer.')).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();
  });
});
