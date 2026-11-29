import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { maskValue, visibleTail } from "../utils/mask";

export const DEFAULT_REVEAL_DURATION_MS = 10_000;

export interface SecureDataMaskProps {
    /** The sensitive string, e.g. a mock Aadhaar number '9876-5432-1234'. */
    value: string;
    /** Human-readable name used in labels and announcements, e.g. 'Aadhaar number'. */
    label: string;
    /** How many trailing characters stay visible while masked. */
    visibleChars?: number;
    /** How long the value stays revealed before it is re-masked automatically. */
    revealDurationMs?: number;
}

type HideReason = 'timeout' | 'manual' | 'background';

/**
 * Shows a sensitive value masked (XXXX-XXXX-1234) with a "Tap to Reveal" button.
 *
 * Security
 *  - The unmasked string is copied into local state ONLY while revealed.
 *  - After `revealDurationMs` (10 s) a timeout re-masks it and sets that state back to null.
 *  - It is also re-masked when the tab goes to the background, when the value changes,
 *    and the timer is cleaned up on unmount (no state updates after unmount).
 *
 * Accessibility
 *  - A native <button>, so it is focusable and works with Enter / Space by default.
 *  - aria-controls links the button to the value it changes.
 *  - A polite live region (role="status") announces "revealed" / "hidden" to screen readers.
 *  - While masked, screen readers hear "hidden, ending in 1234" instead of "X X X X ...".
 *  - The button keeps focus when the text toggles, so keyboard users don't lose their place.
 */
export function SecureDataMask({ 
    value, 
    label, 
    visibleChars = 4, 
    revealDurationMs = DEFAULT_REVEAL_DURATION_MS, 
}: SecureDataMaskProps) {
    // null = masked. Holds the plain value only while revealed.
    const [revealedValue, setRevealedValue] = useState<string | null>(null);
    const [secondsLeft, setSecondsLeft] = useState(0);
    const [announcement, setAnnouncement] = useState('');

    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const baseId = useId();
    const labelId = `${baseId}-label`;
    const valueId = `${baseId}-value`;

    const masked = useMemo(() => maskValue(value, visibleChars), [value, visibleChars]);
    const tail = useMemo(() => visibleTail(value, visibleChars), [value, visibleChars]);
    const isRevealed = revealedValue !== null; // unmasked, null = masked
    const totalSeconds = Math.ceil(revealDurationMs / 1000);

    const clearTimers = useCallback(() => {
        if (timeoutRef.current !== null) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
        }
        if (intervalRef.current !== null) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
    }, []);

    const hide = useCallback((reason: HideReason) => {
        clearTimers();
        setRevealedValue(null); // wipe the unmasked value from component state
        setSecondsLeft(0);
        setAnnouncement(reason === 'timeout' ? `${label} hidden automatically for your security.` : `${label} hidden.`);
    }, [clearTimers, label],);

    const reveal = useCallback(() => {
        clearTimers();
        setRevealedValue(value);
        setSecondsLeft(totalSeconds);
        setAnnouncement(`${label} revealed. It will be hidden again in ${totalSeconds} seconds.`);

        // The security timeout: re-mask and clear the value after 10 seconds.
        timeoutRef.current = setTimeout(() => hide('timeout'), revealDurationMs);

        // Purely visual countdown.
        intervalRef.current = setInterval(() => {
            setSecondsLeft((s) => (s > 1 ? s - 1 : 0));
        }, 1000);
    }, [clearTimers, hide, label, revealDurationMs, totalSeconds, value]);

    // Clean up timers when the component unmounts.
    useEffect(() => clearTimers, [clearTimers]);

    // If a different value is passed in, never show the old one: re-mask silently.
    useEffect(() => {
        clearTimers();
        setRevealedValue(null);
        setSecondsLeft(0);
    }, [value, clearTimers]);

    // Re-mask when the user switches tab / minimises the app (shoulder-surfing, screenshots in app switcher).
    useEffect(() => {
        if(!isRevealed) return;
        const onVisibilityChange = () => {
            if(document.visibilityState === 'hidden') hide('background');
        };
        document.addEventListener('visibilitychange', onVisibilityChange);
        return () => document.removeEventListener('visibilitychange', onVisibilityChange);
    }, [isRevealed, hide]);

    return(
        <div className="secure-mask" role="group" aria-labelledby={labelId}>
            <span id={labelId} className="secure-mask__label">{label}</span>
            <div className="secure-mask__row">
                <span 
                    id={valueId} 
                    data-testid="secure-data-value" 
                    className={`secure-mask__value${isRevealed ? 'is-revealed' : ''}`}
                >
                    {isRevealed ? (
                        revealedValue
                    ) : (
                        <>
                            {/* Sighted users see the mask; screen readers get a readable description instead. */}
                            <span aria-hidden="true">{masked}</span>
                            <span className="sr-only">{tail ? `Hidden, ending in ${tail}` : 'Hidden'}</span>
                        </>
                    )}
                </span>

                <button
                    type="button"
                    className="secure-mask__button"
                    aria-controls={valueId}
                    onClick={isRevealed ? ()=> hide('manual') : reveal}
                >
                    {isRevealed ? 'Hide' : 'Tap to Reveal'}
                    <span className="sr-only">{label}</span>
                </button>
            </div>

            {isRevealed && (
                <p className="secure-mask__countdown" aria-hidden="true">Hides in {secondsLeft}s</p>
            )}

            {/* Always in the DOM so screen readers pick up changes to its text. */}
            <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
                {announcement}
            </span>
        </div>
    );
}