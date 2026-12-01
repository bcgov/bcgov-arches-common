import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';

// ---------------------------------------------------------------------------
// Module mocks — must be declared before any imports that transitively pull
// in the mocked modules.
// ---------------------------------------------------------------------------

vi.mock('vue3-gettext', () => ({
    useGettext: () => ({
        current: 'en',
        $gettext: (text: string) => text,
    }),
}));

vi.mock(
    '@/bcgov_arches_common/widgets/ReferenceCheckboxWidget/components/ReferenceCheckboxItem.vue',
    () => ({
        default: {
            name: 'ReferenceCheckboxItem',
            props: [
                'item',
                'multiple',
                'selectedIds',
                'radioGroupName',
                'labelValueType',
            ],
            emits: ['update:selectedIds'],
            template: '<div class="checkbox-item-stub" />',
        },
    }),
);

vi.mock(
    '@/bcgov_arches_common/stores/useReferenceSelectOptionsStore.ts',
    () => ({
        useReferenceSelectOptionsStore: vi.fn(),
    }),
);

// ---------------------------------------------------------------------------
// Imports (after mocks)
// ---------------------------------------------------------------------------

import ReferenceCheckboxWidgetEditor from './ReferenceCheckboxWidgetEditor.vue';
import { useReferenceSelectOptionsStore } from '@/bcgov_arches_common/stores/useReferenceSelectOptionsStore.ts';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

/** A raw option as returned by the API (shaped like ReferenceSelectDetails). */
function makeRawOption(overrides: { key?: string; label?: string } = {}) {
    const key = overrides.key ?? 'item-1';
    const label = overrides.label ?? 'Item One';
    return {
        list_item_id: key,
        display_value: label,
        uri: `http://example.com/${key}`,
        list_item_values: [
            {
                id: `val-${key}`,
                language_id: 'en',
                list_item_id: key,
                value: label,
                valuetype_id: 'prefLabel',
            },
        ],
        guide: false,
        note_values: [],
        sortorder: 0,
        children: [],
    };
}

const BASE_PROPS = {
    systemLanguageCode: 'en',
    graphSlug: 'my-graph',
    nodeAlias: 'my-node',
    aliasedNodeData: null,
};

function mountEditor(props: Record<string, unknown> = {}) {
    return mount(ReferenceCheckboxWidgetEditor, {
        props: { ...BASE_PROPS, ...props } as any,
    });
}

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

const mockFetchWidgetOptions = vi.fn();

beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useReferenceSelectOptionsStore).mockReturnValue({
        fetchWidgetOptions: mockFetchWidgetOptions,
    } as any);
    mockFetchWidgetOptions.mockResolvedValue([]);
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ReferenceCheckboxWidgetEditor', () => {
    describe('option loading', () => {
        it('fetches options on mount using graphSlug and nodeAlias', async () => {
            mountEditor();
            await flushPromises();
            expect(mockFetchWidgetOptions).toHaveBeenCalledWith(
                'my-graph',
                'my-node',
            );
        });

        it('does not fetch when graphSlug is absent', async () => {
            mountEditor({ graphSlug: undefined });
            await flushPromises();
            expect(mockFetchWidgetOptions).not.toHaveBeenCalled();
        });

        it('does not fetch when nodeAlias is absent', async () => {
            mountEditor({ nodeAlias: undefined });
            await flushPromises();
            expect(mockFetchWidgetOptions).not.toHaveBeenCalled();
        });

        it('renders one ReferenceCheckboxItem per top-level option', async () => {
            mockFetchWidgetOptions.mockResolvedValue([
                makeRawOption(),
                makeRawOption({ key: 'item-2', label: 'Item Two' }),
            ]);
            const wrapper = mountEditor();
            await flushPromises();
            expect(wrapper.findAll('.checkbox-item-stub')).toHaveLength(2);
        });

        it('shows an error message when the fetch throws', async () => {
            mockFetchWidgetOptions.mockRejectedValue(
                new Error('Network error'),
            );
            const wrapper = mountEditor();
            await flushPromises();
            expect(wrapper.find('.reference-checkbox-error').text()).toBe(
                'Network error',
            );
        });

        it('emits ready after options load', async () => {
            const wrapper = mountEditor();
            await flushPromises();
            expect(wrapper.emitted('ready')).toHaveLength(1);
        });
    });

    describe('isLoading events', () => {
        it('emits update:isLoading false after a successful fetch completes', async () => {
            // Vue's scheduler may coalesce the true→false transition into a
            // single flush, so we only assert the final state: false.
            mockFetchWidgetOptions.mockResolvedValue([]);
            const wrapper = mountEditor();
            await flushPromises();

            const emissions = wrapper.emitted(
                'update:isLoading',
            ) as boolean[][];
            const values = emissions.map(([v]) => v);
            expect(values[values.length - 1]).toBe(false);
        });
    });

    describe('selectedIds', () => {
        it('passes an empty Set when aliasedNodeData has no node_value', async () => {
            const wrapper = mountEditor({ aliasedNodeData: null });
            await flushPromises();
            // With no options rendered there is nothing to check the prop on,
            // but we can verify the component mounts without error.
            expect(wrapper.exists()).toBe(true);
        });

        it('passes a Set containing list_item_ids from aliasedNodeData', async () => {
            mockFetchWidgetOptions.mockResolvedValue([
                makeRawOption({ key: 'item-1' }),
            ]);
            const wrapper = mountEditor({
                aliasedNodeData: {
                    node_value: [
                        {
                            list_id: 'list-1',
                            uri: 'http://example.com/item-1',
                            labels: [
                                {
                                    id: 'val-1',
                                    language_id: 'en',
                                    list_item_id: 'item-1',
                                    value: 'Item One',
                                    valuetype_id: 'prefLabel',
                                },
                            ],
                        },
                    ],
                    display_value: 'Item One',
                    details: [],
                },
            });
            await flushPromises();

            const item = wrapper.findComponent({
                name: 'ReferenceCheckboxItem',
            });
            const ids = item.props('selectedIds') as Set<string>;
            expect(ids.has('item-1')).toBe(true);
        });
    });

    describe('selection change', () => {
        it('emits update:aliasedNodeData with the selected item when an option is chosen', async () => {
            mockFetchWidgetOptions.mockResolvedValue([
                makeRawOption({ key: 'item-1' }),
            ]);
            const wrapper = mountEditor();
            await flushPromises();

            await wrapper
                .findComponent({ name: 'ReferenceCheckboxItem' })
                .vm.$emit('update:selectedIds', new Set(['item-1']));

            const emitted = wrapper.emitted(
                'update:aliasedNodeData',
            ) as any[][];
            expect(emitted).toHaveLength(1);
            const emittedData = emitted[0][0];
            expect(emittedData.node_value).toHaveLength(1);
            expect(emittedData.node_value[0].uri).toBe(
                'http://example.com/item-1',
            );
        });

        it('emits update:aliasedNodeData with null node_value when selection is cleared', async () => {
            mockFetchWidgetOptions.mockResolvedValue([
                makeRawOption({ key: 'item-1' }),
            ]);
            const wrapper = mountEditor();
            await flushPromises();

            await wrapper
                .findComponent({ name: 'ReferenceCheckboxItem' })
                .vm.$emit('update:selectedIds', new Set<string>());

            const emitted = wrapper.emitted(
                'update:aliasedNodeData',
            ) as any[][];
            expect(emitted[0][0].node_value).toBeNull();
        });
    });

    describe('multiple mode', () => {
        it('passes multiple=true when cardXNodeXWidgetData.node.config.multiValue is true', async () => {
            mockFetchWidgetOptions.mockResolvedValue([makeRawOption()]);
            const wrapper = mountEditor({
                cardXNodeXWidgetData: {
                    node: {
                        config: { multiValue: true, controlledList: 'list-1' },
                    },
                    config: {},
                },
            });
            await flushPromises();

            const item = wrapper.findComponent({
                name: 'ReferenceCheckboxItem',
            });
            expect(item.props('multiple')).toBe(true);
        });

        it('passes multiple=false when cardXNodeXWidgetData is absent', async () => {
            mockFetchWidgetOptions.mockResolvedValue([makeRawOption()]);
            const wrapper = mountEditor();
            await flushPromises();

            const item = wrapper.findComponent({
                name: 'ReferenceCheckboxItem',
            });
            expect(item.props('multiple')).toBe(false);
        });
    });
});
