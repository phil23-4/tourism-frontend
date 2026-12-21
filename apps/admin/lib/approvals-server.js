// Server-side approval list/detail/decision operations for the admin BFF.

import { randomUUID } from 'node:crypto';
import { AdminBffError, callAdminApi } from './admin-bff.js';
import { isObjectId } from './recovery.js';
import { normalizeIds } from './recovery-server.js';
import {
  validateApprovalDecisionInput,
  validateApprovalListQuery,
} from './approvals.js';

export const APPROVALS_API = '/v1/admin/approvals';

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

function invalidApprovalId() {
  return new AdminBffError('Invalid approval request id', 400, 'VALIDATION_ERROR');
}

function approvalEntity(data) {
  const raw = data?.approval;

  if (!raw || typeof raw !== 'object') {
    throw new AdminBffError(
      'The API returned an unexpected approval response.',
      502
    );
  }

  const approval = normalizeIds(raw);

  if (!approval.id) {
    throw new AdminBffError(
      'The API returned an unexpected approval response.',
      502
    );
  }

  return approval;
}

export async function listAdminApprovals(session, input = {}) {
  const validation = validateApprovalListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const { page, limit, status, action, operation } = validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (status) params.set('status', status);
  if (action) params.set('action', action);
  if (operation) params.set('operation', operation);

  const data = await callAdminApi(
    session,
    `${APPROVALS_API}?${params.toString()}`
  );
  const pageData = data?.approvals;

  if (!pageData || !Array.isArray(pageData.results)) {
    throw new AdminBffError(
      'The API returned an unexpected approvals list response.',
      502
    );
  }

  return {
    approvals: pageData.results
      .filter((entry) => entry && typeof entry === 'object')
      .map((entry) => normalizeIds(entry)),
    page: Math.max(1, Number(pageData.page) || page),
    limit: Math.max(1, Number(pageData.limit) || limit),
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

export async function getAdminApproval(session, approvalId) {
  if (!isObjectId(approvalId)) throw invalidApprovalId();

  const data = await callAdminApi(
    session,
    `${APPROVALS_API}/${encodeURIComponent(approvalId)}`
  );

  return approvalEntity(data);
}

export async function decideAdminApproval(
  session,
  approvalId,
  decision,
  input = {}
) {
  if (!isObjectId(approvalId)) throw invalidApprovalId();

  if (!['approve', 'reject'].includes(decision)) {
    throw new AdminBffError('Unknown approval decision', 400, 'VALIDATION_ERROR');
  }

  const validation = validateApprovalDecisionInput(input, decision);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `${APPROVALS_API}/${encodeURIComponent(approvalId)}/${decision}`,
    {
      method: 'POST',
      body: validation.value,
      headers: { 'Idempotency-Key': randomUUID() },
    }
  );

  return approvalEntity(data);
}
