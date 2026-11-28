import { describe, expect, it, vi } from 'vitest';
import { ApiClientError, createTulparApiClient } from '../src/index.js';

describe('@tulpar/api-client', () => {
  it('interpolates params, attaches headers, and retries once on 401 refresh', async () => {
    let token: string | null = 'expired-token';
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: false, error: { code: 'UNAUTHORIZED', message: 'Expired' } }),
          {
            status: 401,
          },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, data: { url: 'https://cdn.tulpar.dev/a.jpg' } }),
          {
            status: 200,
          },
        ),
      );

    const client = createTulparApiClient({
      baseUrl: 'https://api.tulpar.dev',
      fetchImpl: fetchMock,
      getAccessToken: () => token,
      refreshAccessToken: async () => {
        token = 'fresh-token';
        return token;
      },
    });

    const res = await client.files.getDownloadUrl({ params: { id: 'file_123' } });
    expect(res.data.url).toBe('https://cdn.tulpar.dev/a.jpg');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1]?.[0]).toBe('https://api.tulpar.dev/api/v1/files/file_123/url');
  });

  it('throws typed ApiClientError on error envelopes', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          error: { code: 'NOT_FOUND', message: 'User missing' },
          requestId: 'req-1',
        }),
        { status: 404 },
      ),
    );

    const client = createTulparApiClient({
      baseUrl: 'https://api.tulpar.dev',
      fetchImpl: fetchMock,
    });

    await expect(client.users.me()).rejects.toBeInstanceOf(ApiClientError);
  });
});
