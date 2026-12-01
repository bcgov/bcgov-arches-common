import { describe, it, expect } from 'vitest';

import { buildReferenceSelectAliasedNodeData } from './utils';
import type { ReferenceSelectLabel, ReferenceSelectNodeValue } from './types';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeLabel(
    overrides: Partial<ReferenceSelectLabel> = {},
): ReferenceSelectLabel {
    return {
        id: 'label-1',
        language_id: 'en',
        list_item_id: 'item-1',
        value: 'Default',
        valuetype_id: 'prefLabel',
        ...overrides,
    };
}

function makeNodeValue(
    labels: ReferenceSelectLabel[],
    uri = 'http://example.com/item-1',
): ReferenceSelectNodeValue {
    return { list_id: 'list-1', uri, labels };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('buildReferenceSelectAliasedNodeData', () => {
    it('returns empty result for null input', () => {
        const result = buildReferenceSelectAliasedNodeData(null, 'en', 'en');
        expect(result.node_value).toBeNull();
        expect(result.display_value).toBe('');
        expect(result.details).toEqual([]);
    });

    it('returns empty result for an empty array', () => {
        const result = buildReferenceSelectAliasedNodeData([], 'en', 'en');
        expect(result.node_value).toEqual([]);
        expect(result.display_value).toBe('');
        expect(result.details).toHaveLength(0);
    });

    it('prefers prefLabel over altLabel', () => {
        const nodeValue = makeNodeValue([
            makeLabel({ valuetype_id: 'altLabel', value: 'Alt Name' }),
            makeLabel({ valuetype_id: 'prefLabel', value: 'Preferred Name' }),
        ]);
        const result = buildReferenceSelectAliasedNodeData(
            [nodeValue],
            'en',
            'en',
        );
        expect(result.display_value).toBe('Preferred Name');
    });

    it('prefers the preferred language label over the system language label', () => {
        const nodeValue = makeNodeValue([
            makeLabel({
                language_id: 'fr',
                valuetype_id: 'prefLabel',
                value: 'French Label',
            }),
            makeLabel({
                language_id: 'en',
                valuetype_id: 'prefLabel',
                value: 'English Label',
            }),
        ]);
        const result = buildReferenceSelectAliasedNodeData(
            [nodeValue],
            'fr',
            'en',
        );
        expect(result.display_value).toBe('French Label');
    });

    it('falls back to the system language when no preferred language label exists', () => {
        const nodeValue = makeNodeValue([
            makeLabel({
                language_id: 'en',
                valuetype_id: 'prefLabel',
                value: 'English Label',
            }),
            makeLabel({
                language_id: 'de',
                valuetype_id: 'prefLabel',
                value: 'German Label',
            }),
        ]);
        const result = buildReferenceSelectAliasedNodeData(
            [nodeValue],
            'fr',
            'en',
        );
        expect(result.display_value).toBe('English Label');
    });

    it('matches by region-stripped language code (e.g. "en" matches "en-US")', () => {
        const nodeValue = makeNodeValue([
            makeLabel({
                language_id: 'en-US',
                valuetype_id: 'prefLabel',
                value: 'US English',
            }),
        ]);
        const result = buildReferenceSelectAliasedNodeData(
            [nodeValue],
            'en',
            'fr',
        );
        expect(result.display_value).toBe('US English');
    });

    it('combines multiple node values into a comma-separated display_value', () => {
        const item1 = makeNodeValue([makeLabel({ value: 'First' })]);
        const item2 = makeNodeValue(
            [makeLabel({ value: 'Second' })],
            'http://example.com/item-2',
        );
        const result = buildReferenceSelectAliasedNodeData(
            [item1, item2],
            'en',
            'en',
        );
        expect(result.display_value).toBe('First, Second');
    });

    it('builds details entries with the correct shape', () => {
        const labels = [
            makeLabel({ value: 'My Label', list_item_id: 'item-42' }),
        ];
        const nodeValue: ReferenceSelectNodeValue = {
            list_id: 'list-1',
            uri: 'http://example.com/item-42',
            labels,
        };
        const result = buildReferenceSelectAliasedNodeData(
            [nodeValue],
            'en',
            'en',
        );

        expect(result.details).toHaveLength(1);
        expect(result.details[0].display_value).toBe('My Label');
        expect(result.details[0].uri).toBe('http://example.com/item-42');
        expect(result.details[0].list_item_id).toBe('item-42');
        expect(result.details[0].list_item_values).toEqual(labels);
    });

    it('returns an empty string display_value when the labels array is empty', () => {
        const nodeValue: ReferenceSelectNodeValue = {
            list_id: 'list-1',
            uri: 'http://example.com/item-1',
            labels: [],
        };
        const result = buildReferenceSelectAliasedNodeData(
            [nodeValue],
            'en',
            'en',
        );
        expect(result.display_value).toBe('');
    });

    it('passes node_value through unchanged', () => {
        const labels = [makeLabel()];
        const nodeValue = makeNodeValue(labels);
        const result = buildReferenceSelectAliasedNodeData(
            [nodeValue],
            'en',
            'en',
        );
        expect(result.node_value).toEqual([nodeValue]);
    });
});
