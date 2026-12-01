import type {
    ReferenceSelectAliasedNodeData,
    ReferenceSelectLabel,
    ReferenceSelectNodeValue,
    ReferenceSelectDetails,
} from '@/bcgov_arches_common/datatypes/reference-select/types.ts';

const PREF_LABEL = 'prefLabel';
const ALT_LABEL = 'altLabel';

function rankLabel(
    label: ReferenceSelectLabel,
    preferredLanguageCode: string,
    systemLanguageCode: string,
): number {
    let rank = 1;
    if (label.valuetype_id === PREF_LABEL) {
        rank = 10;
    } else if (label.valuetype_id === ALT_LABEL) {
        rank = 4;
    }

    const labelLanguageFull = label.language_id.toLowerCase();
    const labelLanguageNoRegion = label.language_id
        .split(/[-_]/)[0]
        .toLowerCase();
    const preferredLanguageFull = preferredLanguageCode.toLowerCase();
    const preferredLanguageNoRegion = preferredLanguageCode
        .split(/[-_]/)[0]
        .toLowerCase();
    const systemLanguageFull = systemLanguageCode.toLowerCase();
    const systemLanguageNoRegion = systemLanguageCode
        .split(/[-_]/)[0]
        .toLowerCase();

    if (labelLanguageFull === preferredLanguageFull) {
        rank *= 10;
    } else if (labelLanguageNoRegion === preferredLanguageNoRegion) {
        rank *= 5;
    } else if (labelLanguageFull === systemLanguageFull) {
        rank *= 3;
    } else if (labelLanguageNoRegion === systemLanguageNoRegion) {
        rank *= 2;
    }

    return rank;
}

function getBestLabel(
    labels: ReferenceSelectLabel[],
    preferredLanguageCode: string,
    systemLanguageCode: string,
): ReferenceSelectLabel {
    if (!labels.length) {
        return {
            id: '',
            language_id: '',
            list_item_id: '',
            value: '',
            valuetype_id: '',
        };
    }
    return [...labels].sort(
        (a, b) =>
            rankLabel(b, preferredLanguageCode, systemLanguageCode) -
            rankLabel(a, preferredLanguageCode, systemLanguageCode),
    )[0];
}

export function buildReferenceSelectAliasedNodeData(
    nodeValue: ReferenceSelectNodeValue[] | null,
    preferredLanguageCode: string,
    systemLanguageCode: string,
): ReferenceSelectAliasedNodeData {
    const details: ReferenceSelectDetails[] = nodeValue
        ? nodeValue.map((item) => ({
              children: [],
              guide: false,
              note_values: [],
              display_value: getBestLabel(
                  item.labels,
                  preferredLanguageCode,
                  systemLanguageCode,
              ).value,
              list_item_id: item.labels[0]?.list_item_id ?? '',
              list_item_values: item.labels,
              sortorder: 0,
              uri: item.uri,
          }))
        : [];
    return {
        node_value: nodeValue,
        display_value:
            nodeValue
                ?.map(
                    (item) =>
                        getBestLabel(
                            item.labels,
                            preferredLanguageCode,
                            systemLanguageCode,
                        ).value,
                )
                .filter(Boolean)
                .join(', ') ?? '',
        details: details,
    };
}
