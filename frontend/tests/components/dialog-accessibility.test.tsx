import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from '@/components/ui/dialog';
describe('Dialog keyboard accessibility', () => {
  it('retains field focus when a parent supplies a new close callback', () => {
    const view = render(<Dialog isOpen onClose={() => {}} title="Edit demo record"><input aria-label="Demo field" /></Dialog>);
    const field = screen.getByRole('textbox'); act(() => field.focus());
    view.rerender(<Dialog isOpen onClose={() => {}} title="Edit demo record"><input aria-label="Demo field" /></Dialog>);
    expect(field).toHaveFocus();
  });
  it('traps Tab in the modal and restores focus on close', () => {
    const close = vi.fn();
    const content = (open: boolean) => <><button>Open dialog</button><Dialog isOpen={open} onClose={close} title="Demo actions"><input aria-label="Demo field" /><button>Save</button></Dialog></>;
    const view = render(content(false)); const trigger = screen.getByRole('button', { name: 'Open dialog' }); act(() => trigger.focus());
    view.rerender(content(true)); const first = screen.getByRole('button', { name: 'Close dialog' }); const last = screen.getByRole('button', { name: 'Save' });
    act(() => last.focus()); fireEvent.keyDown(window, { key: 'Tab' }); expect(first).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true }); expect(last).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' }); expect(close).toHaveBeenCalledTimes(1);
    view.rerender(content(false)); expect(trigger).toHaveFocus();
  });
});
