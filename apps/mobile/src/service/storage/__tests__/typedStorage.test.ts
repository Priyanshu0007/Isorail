import { createMemoryStorage, createTypedStorage } from '@/service/storage';

describe('createTypedStorage', () => {
  const make = () => createTypedStorage(createMemoryStorage());

  it('round-trips primitives', () => {
    const storage = make();
    storage.setString('s', 'hi');
    storage.setNumber('n', 3);
    storage.setBoolean('b', false);
    expect([storage.getString('s'), storage.getNumber('n'), storage.getBoolean('b')]).toEqual(['hi', 3, false]);
  });

  it('returns undefined for a missing key or another type', () => {
    const storage = make();
    storage.setNumber('n', 3);
    expect(storage.getString('n')).toBeUndefined();
    expect(storage.getString('missing')).toBeUndefined();
  });

  it('round-trips objects and ignores unreadable JSON', () => {
    const storage = make();
    storage.setObject('o', { a: [1, 2] });
    storage.setString('bad', '{not json');
    expect(storage.getObject('o')).toEqual({ a: [1, 2] });
    expect(storage.getObject('bad')).toBeUndefined();
  });

  it('removes, lists and clears keys', () => {
    const storage = make();
    storage.setString('a', '1');
    storage.setString('b', '2');
    storage.remove('a');
    expect(storage.contains('a')).toBe(false);
    expect(storage.keys()).toEqual(['b']);
    storage.clearAll();
    expect(storage.keys()).toEqual([]);
  });
});
