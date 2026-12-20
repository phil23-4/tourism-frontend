import { useEffect, useState } from 'react';
import { Button, FormField } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  SUPPORT_PRIORITIES,
  allowedSupportStatusTransitions,
  firstSupportError,
  supportPersonLabel,
  supportPriorityLabel,
  supportRelationId,
  supportStatusLabel,
  validateSupportUpdateInput,
} from '../../lib/support';

export default function SupportWorkflowPanel({
  ticket,
  admin,
  assignees = [],
  assigneesUnavailable = false,
  busy = false,
  onChanged,
  onError,
}) {
  const ticketId = ticket?.id || '';
  const currentAssigneeId = supportRelationId(ticket?.assignee);
  const [statusChoice, setStatusChoice] = useState('');
  const [priorityChoice, setPriorityChoice] = useState(
    ticket?.priority || 'normal'
  );
  const [assigneeChoice, setAssigneeChoice] = useState(
    currentAssigneeId || ''
  );
  const [pending, setPending] = useState('');

  useEffect(() => {
    setStatusChoice('');
    setPriorityChoice(ticket?.priority || 'normal');
    setAssigneeChoice(currentAssigneeId || '');
  }, [ticket?.id, ticket?.status, ticket?.priority, currentAssigneeId]);

  const statusOptions = allowedSupportStatusTransitions(ticket?.status);
  const assigneeOptions = [];
  const seenAssignees = new Set();

  const addAssignee = (id, label) => {
    const key = String(id || '');

    if (!key || seenAssignees.has(key)) return;

    seenAssignees.add(key);
    assigneeOptions.push({ id: key, label });
  };

  if (admin?.id) {
    addAssignee(
      admin.id,
      `Assign to me${admin.username ? ` (${admin.username})` : ''}${
        String(admin.id) === currentAssigneeId ? ' — current' : ''
      }`
    );
  }

  if (currentAssigneeId) {
    addAssignee(
      currentAssigneeId,
      `${supportPersonLabel(
        ticket?.assignee,
        'Current assignee'
      )} — current assignee`
    );
  }

  for (const person of Array.isArray(assignees) ? assignees : []) {
    addAssignee(
      person?.id,
      `${person?.name || person?.username || person?.email || 'Team member'}${
        person?.email ? ` · ${person.email}` : ''
      }`
    );
  }

  const locked = busy || Boolean(pending);

  const save = async (kind, patch, successMessage, fallback) => {
    if (locked) return;

    const validation = validateSupportUpdateInput({
      ...patch,
      expectedStatus: ticket.status,
    });

    if (!validation.valid) {
      onError?.(
        { message: firstSupportError(validation.errors) },
        fallback
      );
      return;
    }

    setPending(kind);

    try {
      const payload = await adminRequest(
        `/api/admin/support-tickets/${encodeURIComponent(ticketId)}`,
        { method: 'PATCH', body: validation.value }
      );

      if (!payload?.ticket) {
        throw new Error('The API returned an unexpected support ticket response.');
      }

      onChanged?.(successMessage);
    } catch (error) {
      onError?.(error, fallback);
    } finally {
      setPending('');
    }
  };

  const changeStatus = () =>
    save(
      'status',
      { status: statusChoice },
      `Status changed to ${supportStatusLabel(statusChoice)}.`,
      'We could not change the status. Please try again.'
    );

  const changePriority = () =>
    save(
      'priority',
      { priority: priorityChoice },
      `Priority changed to ${supportPriorityLabel(priorityChoice)}.`,
      'We could not change the priority. Please try again.'
    );

  const changeAssignee = () =>
    save(
      'assignee',
      { assigneeId: assigneeChoice || null },
      assigneeChoice ? 'Assignee updated.' : 'Ticket unassigned.',
      'We could not change the assignee. Please try again.'
    );

  return (
    <section className="admin-panel p-5">
      <h2 className="text-base font-semibold">Ticket workflow</h2>
      <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
        Every change is recorded in the audit trail. Status changes follow the
        support workflow.
      </p>

      <div className="mt-4 space-y-4">
        <div className="rounded-2xl border border-line-soft bg-surface-raised p-4">
          {statusOptions.length > 0 ? (
            <>
              <FormField
                id="support-next-status"
                label="Next status"
                hint={`Allowed from ${supportStatusLabel(ticket?.status)}.`}
              >
                {({ id, describedBy }) => (
                  <select
                    id={id}
                    value={statusChoice}
                    disabled={locked}
                    onChange={(event) => setStatusChoice(event.target.value)}
                    className="admin-field"
                    aria-describedby={describedBy}
                  >
                    <option value="">Choose next status</option>
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {supportStatusLabel(status)}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="mt-3"
                loading={pending === 'status'}
                disabled={locked || !statusChoice}
                onClick={changeStatus}
              >
                Update status
              </Button>
            </>
          ) : (
            <p className="text-sm leading-[22px] text-ink-muted">
              No further status changes are available from{' '}
              {supportStatusLabel(ticket?.status)}.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-line-soft bg-surface-raised p-4">
          <FormField id="support-priority" label="Priority">
            {({ id, describedBy }) => (
              <select
                id={id}
                value={priorityChoice}
                disabled={locked}
                onChange={(event) => setPriorityChoice(event.target.value)}
                className="admin-field"
                aria-describedby={describedBy}
              >
                {SUPPORT_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {supportPriorityLabel(priority)}
                  </option>
                ))}
              </select>
            )}
          </FormField>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="mt-3"
            loading={pending === 'priority'}
            disabled={
              locked || priorityChoice === (ticket?.priority || 'normal')
            }
            onClick={changePriority}
          >
            Update priority
          </Button>
        </div>

        <div className="rounded-2xl border border-line-soft bg-surface-raised p-4">
          <FormField
            id="support-assignee"
            label="Assignee"
            hint={
              assigneesUnavailable
                ? 'Some options could not be loaded. “Assign to me” is still available.'
                : 'Only active people with support read access can be assigned.'
            }
          >
            {({ id, describedBy }) => (
              <select
                id={id}
                value={assigneeChoice}
                disabled={locked}
                onChange={(event) => setAssigneeChoice(event.target.value)}
                className="admin-field"
                aria-describedby={describedBy}
              >
                <option value="">Unassigned</option>
                {assigneeOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          </FormField>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="mt-3"
            loading={pending === 'assignee'}
            disabled={locked || assigneeChoice === currentAssigneeId}
            onClick={changeAssignee}
          >
            Update assignee
          </Button>
        </div>
      </div>
    </section>
  );
}
