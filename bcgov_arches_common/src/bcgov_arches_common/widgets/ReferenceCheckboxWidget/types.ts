import type { BaseWidgetProps } from '@/arches_vue_components/widgets/types.ts';
import type {
    ReferenceSelectAliasedNodeData,
    ReferenceSelectDatatypeCardXNodeXWidgetData,
    ReferenceSelectNodeValue,
} from '@/bcgov_arches_common/datatypes/reference-select/types.ts';

export interface ReferenceCheckboxWidgetProps extends BaseWidgetProps {
    cardXNodeXWidgetData?: ReferenceSelectDatatypeCardXNodeXWidgetData;
    aliasedNodeData?: ReferenceSelectAliasedNodeData | null;
    value?: ReferenceSelectNodeValue[] | null;
}
