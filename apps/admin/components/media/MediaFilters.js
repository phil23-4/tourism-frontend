import { useEffect, useState } from 'react';
import { Button, FormField } from '../ui';
import {
  EMPTY_MEDIA_FILTERS,
  MEDIA_FOLDER_MAX_LENGTH,
  MEDIA_SEARCH_MAX_LENGTH,
  MEDIA_STATUSES,
  MEDIA_STATUS_LABELS,
  MEDIA_TAG_MAX_LENGTH,
} from '../../lib/media';

export default function MediaFilters({ value, onApply, loading = false }) {
  const [draft, setDraft] = useState(value || EMPTY_MEDIA_FILTERS);

  useEffect(() => {
    setDraft(value || EMPTY_MEDIA_FILTERS);
  }, [value]);

  const update = (field) => (event) => {
    const next = event.target.value;
    setDraft((current) => ({ ...current, [field]: next }));
  };

  const submit = (event) => {
    event.preventDefault();
    onApply?.({
      search: draft.search.trim(),
      folder: draft.folder.trim(),
      tag: draft.tag.trim(),
      status: draft.status,
    });
  };

  const clear = () => {
    setDraft(EMPTY_MEDIA_FILTERS);
    onApply?.(EMPTY_MEDIA_FILTERS);
  };

  return (
    <form
      onSubmit={submit}
      className="admin-panel p-5 sm:p-6"
      aria-label="Filter the media library"
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5 xl:items-end">
        <FormField id="media-filter-search" label="Search">
          {({ id, describedBy }) => (
            <input
              id={id}
              type="search"
              value={draft.search}
              onChange={update('search')}
              maxLength={MEDIA_SEARCH_MAX_LENGTH}
              placeholder="Filename, public id or alt text"
              className="admin-field"
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField id="media-filter-folder" label="Folder">
          {({ id, describedBy }) => (
            <input
              id={id}
              type="text"
              value={draft.folder}
              onChange={update('folder')}
              maxLength={MEDIA_FOLDER_MAX_LENGTH}
              placeholder="tourism/media"
              className="admin-field"
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField id="media-filter-tag" label="Tag">
          {({ id, describedBy }) => (
            <input
              id={id}
              type="text"
              value={draft.tag}
              onChange={update('tag')}
              maxLength={MEDIA_TAG_MAX_LENGTH}
              placeholder="safari"
              className="admin-field"
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField id="media-filter-status" label="Status">
          {({ id }) => (
            <select
              id={id}
              value={draft.status}
              onChange={update('status')}
              className="admin-field"
            >
              <option value="">All statuses</option>
              {MEDIA_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {MEDIA_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          )}
        </FormField>

        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="sm" loading={loading}>
            Apply filters
          </Button>
          <Button type="button" size="sm" variant="soft" onClick={clear}>
            Clear filters
          </Button>
        </div>
      </div>
    </form>
  );
}
