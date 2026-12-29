import { z } from 'zod';
import { MimeType } from '@/bcgov_arches_common/datatypes/file-list/validation/constants.ts';

const UUID_PATTERN = '[0-9a-fA-F-]{36}';
const blobUrlFormat = z
    .string()
    .regex(
        new RegExp(
            `^(blob:https?://[a-zA-Z0-9.-]+(?::\\d+)?/${UUID_PATTERN}|/files/${UUID_PATTERN})$`,
        ),
        'Invalid blob URL format',
    )
    .nullish();

const FileMetadata = z.object({
    name: z.string(),
    size: z.number(),
    type: z.nativeEnum(MimeType),
    url: blobUrlFormat,
    file: z.object({ objectURL: blobUrlFormat }),
    node_id: z.string().uuid(),
});

export const FileListValueSchema = z.object({
    display_value: z.string().nullish(),
    node_value: z.array(FileMetadata),
});

export function getFileListValueSchema(maxFiles: number = 0) {
    if (!maxFiles) return FileListValueSchema;
    return FileListValueSchema.superRefine((val, ctx) => {
        if (val.node_value.length > maxFiles) {
            ctx.addIssue({
                code: z.ZodIssueCode.too_big,
                maximum: maxFiles,
                origin: 'array',
                inclusive: true,
                message: `Maximum ${maxFiles} file${maxFiles === 1 ? '' : 's'} allowed`,
                path: ['node_value'],
            });
        }
    });
}

export function getFileListValueRequiredSchema(maxFiles: number = 0) {
    return FileListValueSchema.superRefine((val, ctx) => {
        if (val.node_value.length === 0) {
            ctx.addIssue({
                code: z.ZodIssueCode.too_small,
                minimum: 1,
                origin: 'array',
                inclusive: true,
                message: 'At least one file is required',
                path: ['node_value'],
            });
        }
        if (maxFiles && val.node_value.length > maxFiles) {
            ctx.addIssue({
                code: z.ZodIssueCode.too_big,
                maximum: maxFiles,
                origin: 'array',
                inclusive: true,
                message: `Maximum ${maxFiles} file${maxFiles === 1 ? '' : 's'} allowed`,
                path: ['node_value'],
            });
        }
    });
}
