import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import ReconciliationTabs from '../../../components/reconciliation/ReconciliationTabs';
import ReportsSection from '../../../components/reconciliation/ReportsSection';
import RunsSection from '../../../components/reconciliation/RunsSection';
import ExceptionsSection from '../../../components/reconciliation/ExceptionsSection';
import ImportsSection from '../../../components/reconciliation/ImportsSection';
import { Button, InlineMessage } from '../../../components/ui';
import { requireAdminPage } from '../../../lib/admin-page';
import { hasPermission } from '../../../lib/permissions';
import {
  isReconciliationObjectId,
  reconciliationProviderLabel,
} from '../../../lib/reconciliation';

const TABS = [
  { id: 'reports', label: 'Reports' },
  { id: 'runs', label: 'Runs' },
  { id: 'exceptions', label: 'Exceptions' },
  { id: 'imports', label: 'Imports' },
];

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function ReconciliationPage({ admin }) {
  const router = useRouter();
  const canManage = hasPermission(admin, 'reconciliation.manage');
  const [tab, setTab] = useState('reports');
  const [notice, setNotice] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [runsPreset, setRunsPreset] = useState({ report: '', nonce: 0 });
  const [exceptionsPreset, setExceptionsPreset] = useState({
    run: '',
    nonce: 0,
  });

  const handleUnauthorized = useCallback(() => {
    router.replace('/signin');
  }, [router]);

  const handleRunCompleted = useCallback((run) => {
    const exceptionCount = Number(run?.exceptionCount) || 0;

    setNotice(
      exceptionCount > 0
        ? `Reconciliation run completed with ${exceptionCount} ${exceptionCount === 1 ? 'exception' : 'exceptions'}.`
        : 'Reconciliation run completed with no exceptions.'
    );
    setRefreshKey((key) => key + 1);
    setRunsPreset((current) => ({
      report: run?.reportId || '',
      nonce: current.nonce + 1,
    }));
    setTab('runs');
  }, []);

  const handleReportImported = useCallback((report, origin) => {
    const label = report?.reportKey || report?.id || 'settlement report';
    const rows = Number(report?.rowCount) || 0;

    setNotice(
      `Settlement report ${label} imported from ${origin || 'upload'} (${rows} ${rows === 1 ? 'row' : 'rows'}${report?.provider ? `, ${reconciliationProviderLabel(report.provider)}` : ''}).`
    );
    setRefreshKey((key) => key + 1);
  }, []);

  const handleOpenRuns = useCallback((reportId) => {
    setRunsPreset((current) => ({
      report: reportId,
      nonce: current.nonce + 1,
    }));
    setTab('runs');
  }, []);

  const handleOpenExceptions = useCallback((runId) => {
    setExceptionsPreset((current) => ({
      run: runId,
      nonce: current.nonce + 1,
    }));
    setTab('exceptions');
  }, []);

  const handleTabChange = useCallback((nextTab) => {
    setTab(nextTab);
    setRunsPreset((current) => ({ report: '', nonce: current.nonce }));
    setExceptionsPreset((current) => ({ run: '', nonce: current.nonce }));
  }, []);

  // Deep links such as ?tab=runs&report=<id> and ?tab=exceptions&run=<id>.
  useEffect(() => {
    if (!router.isReady) return;

    const requestedTab =
      typeof router.query.tab === 'string' ? router.query.tab : '';

    if (TABS.some((entry) => entry.id === requestedTab)) setTab(requestedTab);
    else if (requestedTab) setTab('reports');

    if (
      typeof router.query.report === 'string' &&
      isReconciliationObjectId(router.query.report)
    ) {
      setRunsPreset((current) => ({
        report: router.query.report,
        nonce: current.nonce + 1,
      }));
      if (!requestedTab) setTab('runs');
    }

    if (
      typeof router.query.run === 'string' &&
      isReconciliationObjectId(router.query.run)
    ) {
      setExceptionsPreset((current) => ({
        run: router.query.run,
        nonce: current.nonce + 1,
      }));
      if (!requestedTab) setTab('exceptions');
    }
  }, [router.isReady, router.query.report, router.query.run, router.query.tab]);

  return (
    <AdminShell
      admin={admin}
      title="Reconciliation"
      description="Import provider settlement reports, match them against local payments, refunds and payouts, and resolve exceptions."
      actions={
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setRefreshKey((key) => key + 1)}
        >
          Refresh
        </Button>
      }
    >
      {notice ? (
        <InlineMessage tone="success" className="mb-4">
          {notice}
        </InlineMessage>
      ) : null}

      <ReconciliationTabs
        tabs={TABS}
        activeTab={tab}
        onChange={handleTabChange}
      />

      <div className="mt-6 space-y-6">
        {tab === 'reports' ? (
          <ReportsSection
            canManage={canManage}
            externalReloadKey={refreshKey}
            onUnauthorized={handleUnauthorized}
            onRunCompleted={handleRunCompleted}
            onOpenRuns={handleOpenRuns}
          />
        ) : null}

        {tab === 'runs' ? (
          <RunsSection
            externalReloadKey={refreshKey}
            presetReport={runsPreset.report}
            presetNonce={runsPreset.nonce}
            onUnauthorized={handleUnauthorized}
            onOpenExceptions={handleOpenExceptions}
          />
        ) : null}

        {tab === 'exceptions' ? (
          <ExceptionsSection
            canManage={canManage}
            externalReloadKey={refreshKey}
            presetRun={exceptionsPreset.run}
            presetNonce={exceptionsPreset.nonce}
            onUnauthorized={handleUnauthorized}
          />
        ) : null}

        {tab === 'imports' ? (
          <ImportsSection
            canManage={canManage}
            onUnauthorized={handleUnauthorized}
            onReportImported={handleReportImported}
          />
        ) : null}
      </div>
    </AdminShell>
  );
}
