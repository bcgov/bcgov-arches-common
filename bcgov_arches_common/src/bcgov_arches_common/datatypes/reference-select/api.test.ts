import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Override the global arches stub from vitest.setup.mts with one that includes
// the controlled_list_options URL that this module reads.
vi.mock('arches', () => ({
    default: {
        urls: {
            controlled_list_options: '/api/controlled-list-options',
        },
    },
}));

describe('fetchControlledListOptions', () => {
    const fetchMock = vi.fn();

    beforeEach(() => {
        vi.stubGlobal('fetch', fetchMock);
        fetchMock.mockReset();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('returns parsed JSON and constructs the correct URL with query params', async () => {
        const { fetchControlledListOptions } = await import('./api');
        const mockData = [
            { key: 'item-1', label: 'Item 1', children: [], data: {} },
        ];

        fetchMock.mockResolvedValueOnce({
            ok: true,
            json: vi.fn().mockResolvedValueOnce(mockData),
            statusText: 'OK',
        });

        const result = await fetchControlledListOptions('my-graph', 'my-node');

        expect(result).toEqual(mockData);
        expect(fetchMock).toHaveBeenCalledWith(
            '/api/controlled-list-options?graph_slug=my-graph&node_alias=my-node',
        );
    });

    it('throws an error with the response message on failure', async () => {
        const { fetchControlledListOptions } = await import('./api');

        fetchMock.mockResolvedValueOnce({
            ok: false,
            json: vi.fn().mockResolvedValueOnce({ message: 'Not found' }),
            statusText: 'Not Found',
        });

        await expect(
            fetchControlledListOptions('my-graph', 'my-node'),
        ).rejects.toThrow('Not found');
    });

    it('falls back to statusText when the error response has no message', async () => {
        const { fetchControlledListOptions } = await import('./api');

        fetchMock.mockResolvedValueOnce({
            ok: false,
            json: vi.fn().mockResolvedValueOnce({}),
            statusText: 'Internal Server Error',
        });

        await expect(
            fetchControlledListOptions('my-graph', 'my-node'),
        ).rejects.toThrow('Internal Server Error');
    });
});
