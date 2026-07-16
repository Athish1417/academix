import { describe, it, expect } from 'vitest';
import { humanizeEnum } from './form-kit';

describe('humanizeEnum', () => {
  it('title-cases snake_case enum values', () => {
    expect(humanizeEnum('under_review')).toBe('Under Review');
    expect(humanizeEnum('senior_secondary')).toBe('Senior Secondary');
    expect(humanizeEnum('active')).toBe('Active');
  });
});
