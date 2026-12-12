import { z } from 'zod';

import { ApiError, parseResponse } from '@/service/api';

const Schema = z.object({ id: z.string(), count: z.number().default(0) });

describe('parseResponse', () => {
  it('returns the parsed value with defaults applied', () => {
    expect(parseResponse(Schema, { id: 'a' })).toEqual({ id: 'a', count: 0 });
  });

  it('throws a parse ApiError listing the issues', () => {
    let error: unknown;
    try {
      parseResponse(Schema, { id: 1 }, 'thing');
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ kind: 'parse', message: 'Unexpected thing from the server' });
    expect((error as ApiError).details).toEqual([expect.objectContaining({ path: 'id' })]);
  });
});
