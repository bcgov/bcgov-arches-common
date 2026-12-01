import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';

import ReferenceCheckboxWidgetViewer from './ReferenceCheckboxWidgetViewer.vue';
import type { ReferenceSelectAliasedNodeData } from '@/bcgov_arches_common/datatypes/reference-select/types.ts';

function makeAliasedData(displayValue: string): ReferenceSelectAliasedNodeData {
    return { node_value: null, display_value: displayValue, details: [] };
}

describe('ReferenceCheckboxWidgetViewer', () => {
    it('renders the display_value from aliasedNodeData', () => {
        const wrapper = mount(ReferenceCheckboxWidgetViewer, {
            props: { aliasedNodeData: makeAliasedData('Option A, Option B') },
        });
        expect(wrapper.find('span').text()).toBe('Option A, Option B');
    });

    it('renders an empty span when aliasedNodeData is null', () => {
        const wrapper = mount(ReferenceCheckboxWidgetViewer, {
            props: { aliasedNodeData: null },
        });
        expect(wrapper.find('span').text()).toBe('');
    });

    it('renders an empty span when aliasedNodeData is not provided', () => {
        const wrapper = mount(ReferenceCheckboxWidgetViewer, {
            props: {},
        });
        expect(wrapper.find('span').text()).toBe('');
    });
});
