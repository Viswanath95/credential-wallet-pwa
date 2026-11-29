import { maskValue, visibleTail } from '../mask';

describe('maskValue', () => {
  it.each([
    ['9876-5432-1234', 'XXXX-XXXX-1234'],
    ['9876 5432 1234', 'XXXX XXXX 1234'],
    ['987654321234', 'XXXXXXXX1234'],
    ['ABCDE1234F', 'XXXXXX234F'],
    ['123', 'XXX'], // too short to show anything safely
    ['', ''],
  ])('masks %p as %p', (input, expected) => {
    expect(maskValue(input)).toBe(expected);
  });

  it('supports a custom number of visible characters and mask character', () => {
    expect(maskValue('9876-5432-1234', 2, '•')).toBe('••••-••••-••34');
  });
});

describe('visibleTail', () => {
  it('returns the trailing characters, or empty when fully masked', () => {
    expect(visibleTail('9876-5432-1234')).toBe('1234');
    expect(visibleTail('123')).toBe('');
  });
});
