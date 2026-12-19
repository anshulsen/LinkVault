// @vitest-environment jsdom
import { useRef, useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDialogFocus } from './useDialogFocus.js';

afterEach(cleanup);

function FocusDialog({ onClose }) {
  const dialogRef = useRef(null);
  useDialogFocus(dialogRef, true, onClose);

  return (
    <section ref={dialogRef} role="dialog" aria-label="Test dialog" tabIndex={-1}>
      <button type="button" data-dialog-initial>First</button>
      <button type="button">Last</button>
    </section>
  );
}

function DialogHarness({ onClose }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Open dialog</button>
      {open && <FocusDialog onClose={() => { onClose(); setOpen(false); }} />}
    </>
  );
}

describe('useDialogFocus', () => {
  it('contains keyboard focus and restores it to the opener when closed', () => {
    const onClose = vi.fn();
    render(<DialogHarness onClose={onClose} />);
    const opener = screen.getByRole('button', { name: 'Open dialog' });
    opener.focus();
    fireEvent.click(opener);

    const first = screen.getByRole('button', { name: 'First' });
    const last = screen.getByRole('button', { name: 'Last' });
    expect(document.activeElement).toBe(first);

    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(document.activeElement).toBe(first);

    first.focus();
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});
