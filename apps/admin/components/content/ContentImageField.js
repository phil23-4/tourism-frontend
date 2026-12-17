import { CONTENT_IMAGE_TYPES } from '../../lib/content';
import ContentThumbnail from './ContentThumbnail';
import { FormField } from '../ui';

export default function ContentImageField({
  id,
  label,
  hint,
  error,
  files = [],
  onFilesChange,
  existingUrls = [],
  multiple = false,
  optional = true,
}) {
  return (
    <FormField id={id} label={label} hint={hint} error={error} optional={optional}>
      {({ id: fieldId, describedBy, invalid }) => (
        <div>
          <input
            id={fieldId}
            type="file"
            accept={CONTENT_IMAGE_TYPES.join(',')}
            multiple={multiple}
            onChange={(event) => {
              const selected = Array.from(event.target.files || []);
              event.target.value = '';
              onFilesChange?.(selected);
            }}
            className="block w-full cursor-pointer rounded-xl border border-field bg-paper text-sm text-ink-soft file:mr-3 file:rounded-full file:border-0 file:bg-surface-muted file:px-4 file:py-2 file:text-[13px] file:font-medium file:text-ink hover:file:bg-surface-hover"
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
          />

          {existingUrls.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {existingUrls.map((url, index) => (
                <ContentThumbnail
                  key={`${url}-${index}`}
                  url={url}
                  size="sm"
                />
              ))}
            </div>
          ) : null}

          {files.length > 0 ? (
            <ul className="mt-2 space-y-1 text-[13px] leading-[18px] text-ink-muted">
              {files.map((file, index) => (
                <li key={`${file.name}-${index}`}>{file.name}</li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </FormField>
  );
}
