import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SecureDataMask } from '../SecureDataMask';

const AADHAAR = '9876-5432-1234';
const MASKED = 'XXXX-XXXX-1234';

describe('SecureDataMask', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  // userEvent must advance Jest's fake clock, otherwise its internal delays hang.
  const setupUser = () => userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

  const valueEl = () => screen.getByTestId('secure-data-value');
  const revealButton = () => screen.getByRole('button', { name: /tap to reveal aadhaar number/i });
  const hideButton = () => screen.getByRole('button', { name: /hide aadhaar number/i });

  it('renders masked by default and never puts the full value in the DOM', () => {
    render(<SecureDataMask label="Aadhaar number" value={AADHAAR} />);

    expect(valueEl()).toHaveTextContent(MASKED);
    expect(screen.queryByText(AADHAAR)).not.toBeInTheDocument();
    expect(revealButton()).toBeInTheDocument();
  });

  it('reveals on click, then re-masks automatically after 10 seconds', async () => {
    const user = setupUser();
    render(<SecureDataMask label="Aadhaar number" value={AADHAAR} />);

    // 1. Simulate the user click
    await user.click(revealButton());

    // 2. The text is unmasked
    expect(valueEl()).toHaveTextContent(AADHAAR);
    expect(screen.getByText(AADHAAR)).toBeInTheDocument();
    expect(hideButton()).toBeInTheDocument();

    // Still revealed just before the deadline
    act(() => {
      jest.advanceTimersByTime(9_999);
    });
    expect(screen.getByText(AADHAAR)).toBeInTheDocument();

    // 3. Fast-forward to the 10-second mark
    act(() => {
      jest.advanceTimersByTime(1);
    });

    // 4. The text is securely masked again and the full value is gone from the DOM
    expect(valueEl()).toHaveTextContent(MASKED);
    expect(screen.queryByText(AADHAAR)).not.toBeInTheDocument();
    expect(revealButton()).toBeInTheDocument();
  });

  it('announces reveal and auto-hide through a polite live region', async () => {
    const user = setupUser();
    render(<SecureDataMask label="Aadhaar number" value={AADHAAR} />);

    const liveRegion = screen.getByRole('status');
    expect(liveRegion).toHaveAttribute('aria-live', 'polite');
    expect(liveRegion).toBeEmptyDOMElement();

    await user.click(revealButton());
    expect(liveRegion).toHaveTextContent(/aadhaar number revealed.*10 seconds/i);

    act(() => {
      jest.advanceTimersByTime(10_000);
    });
    expect(liveRegion).toHaveTextContent(/aadhaar number hidden automatically/i);
  });

  it('is keyboard operable with Tab + Enter and Space, and keeps focus on the button', async () => {
    const user = setupUser();
    render(<SecureDataMask label="Aadhaar number" value={AADHAAR} />);

    await user.tab();
    expect(revealButton()).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(screen.getByText(AADHAAR)).toBeInTheDocument();
    expect(hideButton()).toHaveFocus();

    await user.keyboard(' ');
    expect(screen.queryByText(AADHAAR)).not.toBeInTheDocument();
    expect(revealButton()).toHaveFocus();
  });

  it('links the button to the value with aria-controls and gives screen readers a readable masked value', () => {
    render(<SecureDataMask label="Aadhaar number" value={AADHAAR} />);

    expect(revealButton()).toHaveAttribute('aria-controls', valueEl().id);
    expect(screen.getByText('Hidden, ending in 1234')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Aadhaar number' })).toBeInTheDocument();
  });

  it('can be hidden manually before the timeout, and the old timer does not fire later', async () => {
    const user = setupUser();
    render(<SecureDataMask label="Aadhaar number" value={AADHAAR} />);

    await user.click(revealButton());
    await user.click(hideButton());
    expect(screen.queryByText(AADHAAR)).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Aadhaar number hidden.');

    act(() => {
      jest.advanceTimersByTime(10_000);
    });
    expect(screen.getByRole('status')).toHaveTextContent('Aadhaar number hidden.');
  });

  it('restarts the full 10 seconds when revealed again', async () => {
    const user = setupUser();
    render(<SecureDataMask label="Aadhaar number" value={AADHAAR} />);

    await user.click(revealButton());
    act(() => {
      jest.advanceTimersByTime(6_000);
    });
    await user.click(hideButton());
    await user.click(revealButton());

    act(() => {
      jest.advanceTimersByTime(6_000); // would be 12 s since the first reveal
    });
    expect(screen.getByText(AADHAAR)).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(4_000);
    });
    expect(screen.queryByText(AADHAAR)).not.toBeInTheDocument();
  });

  it('re-masks when the tab goes to the background', async () => {
    const user = setupUser();
    render(<SecureDataMask label="Aadhaar number" value={AADHAAR} />);
    await user.click(revealButton());

    const spy = jest.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(screen.queryByText(AADHAAR)).not.toBeInTheDocument();
    spy.mockRestore();
  });

  it('clears its timers on unmount', async () => {
    const user = setupUser();
    const { unmount } = render(<SecureDataMask label="Aadhaar number" value={AADHAAR} />);
    await user.click(revealButton());

    unmount();
    expect(jest.getTimerCount()).toBe(0);
  });

  it('supports a custom duration', async () => {
    const user = setupUser();
    render(<SecureDataMask label="PAN" value="ABCDE1234F" revealDurationMs={3_000} />);

    expect(valueEl()).toHaveTextContent('XXXXXX234F');
    await user.click(screen.getByRole('button', { name: /tap to reveal pan/i }));
    expect(screen.getByText('ABCDE1234F')).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(3_000);
    });
    expect(screen.queryByText('ABCDE1234F')).not.toBeInTheDocument();
  });
});
