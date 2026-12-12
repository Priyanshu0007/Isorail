import { clearStaticStorage, queryPersistStorage, reduxPersistStorage, staticStorage } from '@/service/storage';

// MMKV runs its built-in in-memory mock under Jest.
describe('MMKV persist engines', () => {
  afterEach(() => clearStaticStorage());

  it('serves redux-persist through promises', async () => {
    await reduxPersistStorage.setItem('persist:root', '{"app":"{}"}');
    await expect(reduxPersistStorage.getItem('persist:root')).resolves.toBe('{"app":"{}"}');
    await reduxPersistStorage.removeItem('persist:root');
    await expect(reduxPersistStorage.getItem('persist:root')).resolves.toBeNull();
  });

  it('serves the query persister synchronously', () => {
    queryPersistStorage.setItem('cache', 'x');
    expect(queryPersistStorage.getItem('cache')).toBe('x');
    queryPersistStorage.removeItem('cache');
    expect(queryPersistStorage.getItem('cache')).toBeNull();
  });

  it('keeps instances separate and clears them all', () => {
    staticStorage.setString('k', 'static');
    queryPersistStorage.setItem('k', 'query');
    expect(staticStorage.getString('k')).toBe('static');
    clearStaticStorage();
    expect(staticStorage.getString('k')).toBeUndefined();
    expect(queryPersistStorage.getItem('k')).toBeNull();
  });
});
