const MASKABLE = /[a-z0-9]/i;

/**
 * Masks every letter/digit except the last `visibleChars`, keeping separators.
 *   maskValue('9876-5432-1234')  -> 'XXXX-XXXX-1234'
 *   maskValue('ABCDE1234F')      -> 'XXXXXX234F'
 * If the value is too short to hide anything safely, it is masked completely.
 */
export function maskValue(value: string, visibleChars = 4, maskChar = 'X'): string {
    const chars = [...value];
    const total = chars.filter((c) => MASKABLE.test(c)).length;
    let toMask = total > visibleChars ? total - visibleChars : total;

    return chars.map((c) => {
        if (!MASKABLE.test(c) || toMask <= 0) return c;
        toMask -= 1;
        return maskChar;
    }).join('');
}

/** The trailing characters that stay visible when masked ('' if fully masked). */
export function visibleTrail(value: string, visibleChars = 4): string {
    const alnum = [...value].filter((c) => MASKABLE.test(c));
    return alnum.length > visibleChars ? alnum.slice(-visibleChars).join('') : '';
}