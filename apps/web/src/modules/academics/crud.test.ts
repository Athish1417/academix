import { describe, it, expect } from 'vitest';
import { serializeParams } from './crud';

describe('serializeParams', () => {
  it('drops undefined, null and empty-string values', () => {
    const out = serializeParams({
      page: 1,
      page_size: 10,
      search: '',
      sort: undefined,
      is_active: false,
      department_id: null,
      level: 'secondary',
    });
    expect(out).toEqual({ page: 1, page_size: 10, is_active: false, level: 'secondary' });
  });

  it('keeps falsy-but-meaningful values like 0 and false', () => {
    const out = serializeParams({ credits: 0, is_active: false });
    expect(out).toEqual({ credits: 0, is_active: false });
  });
});
