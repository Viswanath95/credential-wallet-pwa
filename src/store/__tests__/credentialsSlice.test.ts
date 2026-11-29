import reducer, { clearCredentials, initialState, loadCredentials } from '../credentialsSlice';
import { makeStore } from '../index';
import { ApiError, fetchCredentials } from '../../api/credentialsApi';

jest.mock('../../api/credentialsApi', () => {
  const actual = jest.requireActual('../../api/credentialsApi');
  return { ...actual, fetchCredentials: jest.fn() };
});
const mockFetch = fetchCredentials as jest.MockedFunction<typeof fetchCredentials>;

describe('credentialsSlice', () => {
  afterEach(() => mockFetch.mockReset());

  it('starts idle and empty', () => {
    expect(reducer(undefined, { type: '@@init' })).toEqual(initialState);
  });

  it('goes loading -> succeeded and stores the items and source', async () => {
    mockFetch.mockResolvedValue({ credentials: [], source: 'cache', cachedAt: '2026-01-01T00:00:00Z' });
    const store = makeStore();

    const promise = store.dispatch(loadCredentials());
    expect(store.getState().credentials.status).toBe('loading');
    await promise;

    expect(store.getState().credentials).toMatchObject({
      status: 'succeeded',
      items: [],
      source: 'cache',
      cachedAt: '2026-01-01T00:00:00Z',
      error: null,
    });
  });

  it('goes to failed with the API error message', async () => {
    mockFetch.mockRejectedValue(new ApiError('Boom', 500));
    const store = makeStore();
    await store.dispatch(loadCredentials());

    expect(store.getState().credentials).toMatchObject({ status: 'failed', error: 'Boom' });
  });

  it('does not start a second request while one is in flight', async () => {
    mockFetch.mockResolvedValue({ credentials: [], source: 'network', cachedAt: null });
    const store = makeStore();
    const first = store.dispatch(loadCredentials());
    store.dispatch(loadCredentials());
    await first;
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('clearCredentials wipes everything (e.g. on logout)', () => {
    const loaded = { ...initialState, status: 'succeeded' as const, items: [{} as never] };
    expect(reducer(loaded, clearCredentials())).toEqual(initialState);
  });
});
