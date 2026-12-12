import { describeError } from '@/common/helpers/describeError';
import { ApiError } from '@/service/api';

describe('describeError', () => {
  it.each([
    [new ApiError('network', 'x'), "You're offline"],
    [new ApiError('timeout', 'x'), 'Taking too long'],
    [new ApiError('http', 'x', { status: 502 }), 'Server problem'],
    [new ApiError('parse', 'x'), 'Something went wrong'],
    [new Error('boom'), 'Something went wrong'],
  ])('titles %p', (error, title) => {
    expect(describeError(error).title).toBe(title);
  });

  it("shows the server's message for 4xx", () => {
    expect(describeError(new ApiError('http', 'Unknown station "x"', { status: 404 })).message).toBe('Unknown station "x"');
  });
});
