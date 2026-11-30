<script setup lang="ts">
import type { ReferenceSelectAliasedNodeData } from '@/bcgov_arches_common/datatypes/reference-select/types';

defineProps<{
    aliasedNodeData?: ReferenceSelectAliasedNodeData | null;
}>();
</script>

<template>
    <span>{{ aliasedNodeData?.display_value }}</span>
</template>
