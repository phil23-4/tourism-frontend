// Client-safe helpers for the admin bulk-operations list, create form and detail.

import { isObjectId } from './recovery.js';

export const BULK_OPERATION_STATUSES = Object.freeze([
  'awaiting_approval',
  'queued',
  'running',
  'completed',
  'partially_failed',
  'failed',
  'cancelled',
  'rejected',
  'expired',
]);

export const BULK_OPERATION_STATUS_LABELS = Object.freeze({
  awaiting_approval: 'Awaiting approval',
  queued: 'Queued',
  running: 'Running',
  completed: 'Completed',
  partially_failed: 'Partially failed',
  failed: 'Failed',
  cancelled: 'Cancelled',
  rejected: 'Rejected',
  expired: 'Expired',
});

export const BULK_OPERATION_STATUS_TONES = Object.freeze({
  awaiting_approval: 'warning',
  queued: 'neutral',
  running: 'warning',
  completed: 'positive',
  partially_failed: 'warning',
  failed: 'danger',
  cancelled: 'neutral',
  rejected: 'danger',
  expired: 'neutral',
});

export const BULK_OPERATION_ITEM_STATUSES = Object.freeze([
  'pending',
  'running',
  'succeeded',
  'failed',
  'skipped',
]);

export const BULK_OPERATION_ITEM_STATUS_LABELS = Object.freeze({
  pending: 'Pending',
  running: 'Running',
  succeeded: 'Succeeded',
  failed: 'Failed',
  skipped: 'Skipped',
});

export const BULK_OPERATION_ITEM_STATUS_TONES = Object.freeze({
  pending: 'neutral',
  running: 'warning',
  succeeded: 'positive',
  failed: 'danger',
  skipped: 'neutral',
});

export const BULK_OPERATION_PAGE_SIZE = 25;

export const BULK_OPERATION_CANCELLABLE_STATUSES = Object.freeze([
  'awaiting_approval',
  'queued',
  'running',
]);

export const BULK_OPERATION_RETRYABLE_STATUSES = Object.freeze([
  'failed',
  'partially_failed',
  'cancelled',
]);

export function bulkOperationStatusLabel(status) {
  return BULK_OPERATION_STATUS_LABELS[status] || status || 'Operation';
}

export function bulkOperationStatusTone(status) {
  return BULK_OPERATION_STATUS_TONES[status] || 'neutral';
}

export function bulkOperationItemStatusLabel(status) {
  return BULK_OPERATION_ITEM_STATUS_LABELS[status] || status || 'Item';
}

export function bulkOperationItemStatusTone(status) {
  return BULK_OPERATION_ITEM_STATUS_TONES[status] || 'neutral';
}

export function humanizeKey(key) {
  const words = String(key || '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[._-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!words.length) return '';

  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function bulkOperationActionLabel(action) {
  if (action === 'deletion_batches.restore') return 'Restore deletion batch';
  if (action === 'deletion_batches.purge') return 'Purge deletion batch';
  return humanizeKey(action) || 'Bulk operation';
}

export function approvalRequirementLabel(requiresApproval) {
  if (requiresApproval === 'conditional') return 'Approval depends on the selection';
  if (requiresApproval === true) return 'Requires approval';
  return 'No approval required';
}

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function parsePage(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 ? number : null;
}

export function validateBulkOperationListQuery(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const value = { page: 1, limit: BULK_OPERATION_PAGE_SIZE };
  const status = text(source.status);
  const action = text(source.action);
  const requestedBy = text(source.requestedBy);

  if (status) {
    if (!BULK_OPERATION_STATUSES.includes(status)) {
      errors.status = 'Choose a known operation status';
    } else {
      value.status = status;
    }
  }

  if (action) {
    if (action.length > 100) errors.action = 'Action must be 100 characters or fewer';
    else value.action = action;
  }

  if (requestedBy) {
    if (!isObjectId(requestedBy)) errors.requestedBy = 'Enter a valid requester ID';
    else value.requestedBy = requestedBy;
  }

  const page = parsePage(source.page, 1);
  const limit = parsePage(source.limit, BULK_OPERATION_PAGE_SIZE);

  if (page === null) errors.page = 'Page must be a positive whole number';
  else value.page = page;

  if (limit === null || limit > 100) {
    errors.limit = 'Limit must be a whole number between 1 and 100';
  } else {
    value.limit = limit;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value,
  };
}

export function validateBulkOperationCreateInput(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const action = text(source.action);
  const reason = text(source.reason);
  const selection = source.selection;
  const options = source.options;
  const value = {
    selection: {},
    options: {},
    reason: reason || null,
    dryRun: source.dryRun === true,
  };

  if (!action) errors.action = 'Choose a bulk action';
  else if (action.length > 100) errors.action = 'Action must be 100 characters or fewer';
  else value.action = action;

  if (selection !== undefined && selection !== null) {
    if (typeof selection !== 'object' || Array.isArray(selection)) {
      errors.selection = 'Selection must be an object';
    } else {
      value.selection = selection;
    }
  }

  if (options !== undefined && options !== null) {
    if (typeof options !== 'object' || Array.isArray(options)) {
      errors.options = 'Options must be an object';
    } else {
      value.options = options;
    }
  }

  if (reason.length > 1000) {
    errors.reason = 'Reason must be 1000 characters or fewer';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value,
  };
}

export function validateBulkOperationActionInput(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const reason = text(source.reason);

  if (reason.length > 1000) {
    return {
      valid: false,
      errors: { reason: 'Reason must be 1000 characters or fewer' },
      value: { reason: null },
    };
  }

  return {
    valid: true,
    errors: {},
    value: { reason: reason || null },
  };
}

export function normalizeBulkAction(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.key !== 'string' || !raw.key.trim()) return null;

  const selectionSchema =
    raw.selectionSchema && typeof raw.selectionSchema === 'object'
      ? raw.selectionSchema
      : { type: 'object', additionalProperties: true };
  const optionsSchema =
    raw.optionsSchema && typeof raw.optionsSchema === 'object'
      ? raw.optionsSchema
      : { type: 'object', additionalProperties: true };

  return {
    ...raw,
    key: raw.key.trim(),
    label: raw.label || humanizeKey(raw.key),
    description: raw.description || null,
    resourceType: raw.resourceType || '',
    permissions: Array.isArray(raw.permissions) ? raw.permissions : [],
    requiresApproval:
      raw.requiresApproval === true ||
      raw.requiresApproval === false ||
      raw.requiresApproval === 'conditional'
        ? raw.requiresApproval
        : false,
    requiredApprovals: Math.max(1, Number(raw.requiredApprovals) || 1),
    approvalTtlHours: Math.max(1, Number(raw.approvalTtlHours) || 24),
    maxItems: Math.max(1, Number(raw.maxItems) || 1),
    supportsDryRun: raw.supportsDryRun !== false,
    selectionSchema,
    optionsSchema,
  };
}

// ---- JSON Schema helpers -------------------------------------------------
// The API describes Joi selection/options schemas as JSON Schema. These small
// helpers cover the subset used by the bulk-action catalogue today (and future
// object/string/number/boolean/array actions) without adding a form library.

export function schemaType(schema) {
  if (!schema || typeof schema !== 'object') return '';
  if (schema.anyOf) return 'anyOf';
  if (Array.isArray(schema.type)) {
    return schema.type.find((entry) => entry !== 'null') || 'object';
  }
  if (schema.type) return schema.type;
  if (schema.properties) return 'object';
  return '';
}

function cloneValue(value) {
  if (value === undefined) return undefined;
  return JSON.parse(JSON.stringify(value));
}

export function initialSchemaValue(schema) {
  if (!schema || typeof schema !== 'object') return '';
  if (schema.default !== undefined) return cloneValue(schema.default);

  switch (schemaType(schema)) {
    case 'object': {
      const result = {};
      for (const [key, child] of Object.entries(schema.properties || {})) {
        result[key] = initialSchemaValue(child);
      }
      return result;
    }
    case 'array':
      return [];
    case 'boolean':
      return false;
    case 'integer':
    case 'number':
      return '';
    case 'anyOf':
      return schema.anyOf.length ? initialSchemaValue(schema.anyOf[0]) : '';
    default:
      return '';
  }
}

function joinPath(parent, key) {
  return parent ? `${parent}.${key}` : key;
}

function emptyValue(value) {
  return (
    value === undefined ||
    value === null ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  );
}

function validatePrimitive(schema, value, path, errors) {
  const type = schemaType(schema);

  if (type === 'string') {
    if (typeof value !== 'string') {
      errors[path] = 'Enter text';
      return;
    }
    const length = value.length;
    if (schema.minLength !== undefined && length < schema.minLength) {
      errors[path] = `Must be at least ${schema.minLength} characters`;
    } else if (schema.maxLength !== undefined && length > schema.maxLength) {
      errors[path] = `Must be at most ${schema.maxLength} characters`;
    } else if (schema.enum && !schema.enum.includes(value)) {
      errors[path] = 'Choose a valid option';
    } else if (schema.pattern) {
      try {
        if (!new RegExp(schema.pattern).test(value)) {
          errors[path] = 'Enter a value in the expected format';
        }
      } catch (error) {
        // An invalid catalogue pattern is not the operator's fault. The API
        // remains the final validator in that case.
      }
    }
    return;
  }

  if (type === 'integer' || type === 'number') {
    const number = Number(value);
    if (!Number.isFinite(number)) {
      errors[path] = 'Enter a number';
    } else if (type === 'integer' && !Number.isInteger(number)) {
      errors[path] = 'Enter a whole number';
    } else if (schema.minimum !== undefined && number < schema.minimum) {
      errors[path] = `Must be at least ${schema.minimum}`;
    } else if (schema.maximum !== undefined && number > schema.maximum) {
      errors[path] = `Must be at most ${schema.maximum}`;
    } else if (schema.enum && !schema.enum.includes(number)) {
      errors[path] = 'Choose a valid option';
    }
    return;
  }

  if (type === 'boolean' && typeof value !== 'boolean') {
    errors[path] = 'Choose true or false';
  }
}

export function validateSchemaValue(schema, value, path = '') {
  const errors = {};
  if (!schema || typeof schema !== 'object') return errors;

  const type = schemaType(schema);

  if (type === 'anyOf') {
    const valid = (schema.anyOf || []).some(
      (option) => Object.keys(validateSchemaValue(option, value, path)).length === 0
    );
    if (!valid) errors[path || 'value'] = 'Enter a valid value';
    return errors;
  }

  if (type === 'object') {
    if (value !== undefined && value !== null && (typeof value !== 'object' || Array.isArray(value))) {
      errors[path || 'value'] = 'Enter a valid object';
      return errors;
    }
    const object = value && typeof value === 'object' ? value : {};

    for (const key of schema.required || []) {
      if (emptyValue(object[key]) && object[key] !== false) {
        errors[joinPath(path, key)] = `${humanizeKey(key)} is required`;
      }
    }

    for (const [key, child] of Object.entries(schema.properties || {})) {
      const childValue = object[key];
      if (emptyValue(childValue) && childValue !== false) continue;
      Object.assign(errors, validateSchemaValue(child, childValue, joinPath(path, key)));
    }
    return errors;
  }

  if (emptyValue(value) && value !== false) return errors;

  if (type === 'array') {
    if (!Array.isArray(value)) {
      errors[path || 'value'] = 'Enter a list';
      return errors;
    }
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      errors[path || 'value'] = `Add at least ${schema.minItems} ${schema.minItems === 1 ? 'item' : 'items'}`;
      return errors;
    }
    if (schema.maxItems !== undefined && value.length > schema.maxItems) {
      errors[path || 'value'] = `Add at most ${schema.maxItems} ${schema.maxItems === 1 ? 'item' : 'items'}`;
      return errors;
    }
    for (const item of value) {
      const childErrors = validateSchemaValue(
        Array.isArray(schema.items) ? schema.items[0] : schema.items,
        item,
        path
      );
      const first = Object.values(childErrors)[0];
      if (first) {
        errors[path || 'value'] = first;
        break;
      }
    }
    return errors;
  }

  validatePrimitive(schema, value, path || 'value', errors);
  return errors;
}

export function serializeSchemaValue(schema, value) {
  if (!schema || typeof schema !== 'object') return value;
  const type = schemaType(schema);

  if (type === 'anyOf') {
    const option =
      (schema.anyOf || []).find(
        (candidate) =>
          Object.keys(validateSchemaValue(candidate, value)).length === 0
      ) || schema.anyOf?.[0];
    return option ? serializeSchemaValue(option, value) : value;
  }

  if (type === 'object') {
    const source = value && typeof value === 'object' ? value : {};
    const result = {};
    const keys = Object.keys(schema.properties || {});

    for (const [key, child] of Object.entries(schema.properties || {})) {
      const childValue = source[key];
      if (emptyValue(childValue) && childValue !== false) continue;
      result[key] = serializeSchemaValue(child, childValue);
    }

    if (schema.additionalProperties && typeof schema.additionalProperties === 'object') {
      for (const key of Object.keys(source)) {
        if (!keys.includes(key)) result[key] = source[key];
      }
    }
    return result;
  }

  if (type === 'array') {
    if (!Array.isArray(value)) return [];
    const itemSchema = Array.isArray(schema.items) ? schema.items[0] : schema.items;
    return value.map((item) => serializeSchemaValue(itemSchema, item));
  }

  if (type === 'integer' || type === 'number') return Number(value);
  if (type === 'boolean') return Boolean(value);
  if (type === 'string') return String(value).trim();
  return value;
}

export function schemaHasFields(schema) {
  return Boolean(schema && schema.properties && Object.keys(schema.properties).length);
}
