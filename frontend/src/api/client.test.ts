import { api, ApiError, setAuthToken, setUnauthorizedHandler } from './client';

const jsonResponse = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('api client', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    setAuthToken(null);
    setUnauthorizedHandler(() => {});
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sends the bearer token and JSON body', async () => {
    setAuthToken('tok');
    fetchMock.mockResolvedValue(jsonResponse(201, { id: 'b1' }));
    await api.book('e1', 2);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/events/e1/book');
    expect(init.method).toBe('POST');
    expect(init.headers.Authorization).toBe('Bearer tok');
    expect(JSON.parse(init.body)).toEqual({ tickets: 2 });
  });

  it('builds the search query from only the filters that are set', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, []));
    await api.searchEvents({ name: 'rock', venue: '', category: 'concert', maxPrice: '500' });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/events/search?name=rock&category=concert&maxPrice=500');
  });

  it('joins validation messages from the server into one readable error', async () => {
    fetchMock.mockResolvedValue(jsonResponse(400, { message: ['price must not be less than 0', 'name should not be empty'] }));
    await expect(api.createEvent({ code: 'A', name: '', venue: 'v', category: 'concert', startsAt: 'x', price: -1 })).rejects.toThrow(
      'price must not be less than 0. name should not be empty',
    );
  });

  it('exposes the status code on ApiError', async () => {
    fetchMock.mockResolvedValue(jsonResponse(409, { message: 'Event is sold out' }));
    await expect(api.book('e1', 1)).rejects.toMatchObject({ name: 'ApiError', status: 409, message: 'Event is sold out' });
  });

  it('treats 204 as success with no body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(api.deleteEvent('e1')).resolves.toBeUndefined();
  });

  it('signs the user out when a request made with a token returns 401', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    setAuthToken('expired');
    fetchMock.mockResolvedValue(jsonResponse(401, { message: 'Invalid or expired token' }));
    await expect(api.myBookings()).rejects.toBeInstanceOf(ApiError);
    expect(handler).toHaveBeenCalledOnce();
  });

  it('does not trigger sign-out for a failed login (no token yet)', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(jsonResponse(401, { message: 'Invalid email or password' }));
    await expect(api.login({ email: 'a@b.c', password: 'x' })).rejects.toThrow('Invalid email or password');
    expect(handler).not.toHaveBeenCalled();
  });

  it('reports a network failure in plain language', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    await expect(api.listEvents()).rejects.toThrow(/cannot reach the server/i);
  });
});
