import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';

// ---------------------------------------------------------------------------
// Module mocks
// ---------------------------------------------------------------------------

vi.mock('vue3-gettext', () => ({
    useGettext: () => ({
        current: 'en',
        $gettext: (text: string) => text,
    }),
}));

vi.mock('@/arches_vue_components/stores/useLanguageStore.ts', () => ({
    useLanguageStore: () => ({
        languages: [{ code: 'en', isdefault: true }],
        fetchAllLanguages: vi.fn(),
    }),
}));

vi.mock(
    '@/bcgov_arches_common/widgets/ReferenceCheckboxWidget/components/ReferenceCheckboxWidgetEditor.vue',
    () => ({
        default: {
            name: 'ReferenceCheckboxWidgetEditor',
            props: [
                'aliasedNodeData',
                'cardXNodeXWidgetData',
                'graphSlug',
                'nodeAlias',
                'systemLanguageCode',
            ],
            emits: ['update:isLoading', 'update:aliasedNodeData', 'ready'],
            template: '<div class="editor-stub" />',
        },
    }),
);

vi.mock(
    '@/bcgov_arches_common/widgets/ReferenceCheckboxWidget/components/ReferenceCheckboxWidgetViewer.vue',
    () => ({
        default: {
            name: 'ReferenceCheckboxWidgetViewer',
            props: ['aliasedNodeData'],
            template: '<div class="viewer-stub" />',
        },
    }),
);

// ---------------------------------------------------------------------------
// Imports (after mocks)
// ---------------------------------------------------------------------------

import ReferenceCheckboxWidget from './ReferenceCheckboxWidget.vue';
import type { ReferenceSelectAliasedNodeData } from '@/bcgov_arches_common/datatypes/reference-select/types.ts';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function mountWidget(props: Record<string, unknown> = {}) {
    return mount(ReferenceCheckboxWidget, {
        props: {
            mode: 'view',
            graphSlug: 'my-graph',
            nodeAlias: 'my-node',
            ...props,
        } as any,
    });
}

function makeAliasedData(
    displayValue = 'Some Value',
): ReferenceSelectAliasedNodeData {
    return { node_value: null, display_value: displayValue, details: [] };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ReferenceCheckboxWidget', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    // ------------------------------------------------------------------------
    // Mode-based rendering
    // ------------------------------------------------------------------------

    describe('mode rendering', () => {
        it('renders the editor in edit mode', async () => {
            const wrapper = mountWidget({ mode: 'edit' });
            await flushPromises();
            expect(wrapper.find('.editor-stub').exists()).toBe(true);
            expect(wrapper.find('.viewer-stub').exists()).toBe(false);
        });

        it('renders the viewer in view mode', async () => {
            const wrapper = mountWidget({ mode: 'view' });
            await flushPromises();
            expect(wrapper.find('.viewer-stub').exists()).toBe(true);
            expect(wrapper.find('.editor-stub').exists()).toBe(false);
        });
    });

    // ------------------------------------------------------------------------
    // Mount-time events
    // ------------------------------------------------------------------------

    describe('mount events', () => {
        it('emits initialized on mount', async () => {
            const wrapper = mountWidget({ mode: 'view' });
            await flushPromises();
            expect(wrapper.emitted('initialized')).toHaveLength(1);
        });

        it('emits ready on mount in view mode', async () => {
            const wrapper = mountWidget({ mode: 'view' });
            await flushPromises();
            expect(wrapper.emitted('ready')).toHaveLength(1);
        });

        it('does not emit ready on mount in edit mode (ready comes from the editor)', async () => {
            const wrapper = mountWidget({ mode: 'edit' });
            await flushPromises();
            expect(wrapper.emitted('ready')).toBeFalsy();
        });
    });

    // ------------------------------------------------------------------------
    // aliasedNodeData resolution
    // ------------------------------------------------------------------------

    describe('aliasedNodeData resolution', () => {
        it('passes a provided aliasedNodeData prop directly to the viewer', async () => {
            const aliasedNodeData = makeAliasedData('Direct Value');
            const wrapper = mountWidget({ mode: 'view', aliasedNodeData });
            await flushPromises();

            const viewer = wrapper.findComponent({
                name: 'ReferenceCheckboxWidgetViewer',
            });
            expect(viewer.props('aliasedNodeData')).toEqual(aliasedNodeData);
        });

        it('builds aliasedNodeData from value when no aliasedNodeData prop is provided', async () => {
            const wrapper = mountWidget({ mode: 'view', value: null });
            await flushPromises();

            const viewer = wrapper.findComponent({
                name: 'ReferenceCheckboxWidgetViewer',
            });
            const passed = viewer.props(
                'aliasedNodeData',
            ) as ReferenceSelectAliasedNodeData;
            // null value → empty display_value built by buildReferenceSelectAliasedNodeData
            expect(passed.display_value).toBe('');
            expect(passed.node_value).toBeNull();
        });

        it('includes the built aliasedNodeData in the initialized emit payload', async () => {
            const aliasedNodeData = makeAliasedData('Init Value');
            const wrapper = mountWidget({ mode: 'view', aliasedNodeData });
            await flushPromises();

            const [[initPayload]] = wrapper.emitted('initialized') as [
                [ReferenceSelectAliasedNodeData],
            ];
            expect(initPayload).toEqual(aliasedNodeData);
        });
    });

    // ------------------------------------------------------------------------
    // Editor event forwarding
    // ------------------------------------------------------------------------

    describe('editor event forwarding', () => {
        it('emits update:aliasedNodeData and update:value when the editor updates', async () => {
            const wrapper = mountWidget({ mode: 'edit' });
            await flushPromises();

            const updatedData = makeAliasedData('Updated');
            await wrapper
                .findComponent({ name: 'ReferenceCheckboxWidgetEditor' })
                .vm.$emit('update:aliasedNodeData', updatedData);

            expect(wrapper.emitted('update:aliasedNodeData')).toHaveLength(1);
            expect(wrapper.emitted('update:value')).toHaveLength(1);
        });

        it('emits update:value with an empty array when node_value is null', async () => {
            const wrapper = mountWidget({ mode: 'edit' });
            await flushPromises();

            await wrapper
                .findComponent({ name: 'ReferenceCheckboxWidgetEditor' })
                .vm.$emit('update:aliasedNodeData', makeAliasedData());

            const valueEmit = wrapper.emitted('update:value') as any[][];
            expect(valueEmit[0][0]).toEqual([]);
        });

        it('forwards the ready event from the editor', async () => {
            const wrapper = mountWidget({ mode: 'edit' });
            await flushPromises();

            await wrapper
                .findComponent({ name: 'ReferenceCheckboxWidgetEditor' })
                .vm.$emit('ready');

            expect(wrapper.emitted('ready')).toHaveLength(1);
        });

        it('forwards update:isLoading from the editor', async () => {
            const wrapper = mountWidget({ mode: 'edit' });
            await flushPromises();

            await wrapper
                .findComponent({ name: 'ReferenceCheckboxWidgetEditor' })
                .vm.$emit('update:isLoading', true);

            expect(wrapper.emitted('update:isLoading')).toHaveLength(1);
            expect(
                (wrapper.emitted('update:isLoading') as boolean[][])[0][0],
            ).toBe(true);
        });
    });
});
