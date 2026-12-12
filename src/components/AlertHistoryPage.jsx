import React, { useMemo, useState } from 'react';
import { DownloadIcon, HistoryIcon } from './Icons';

export default function AlertHistoryPage({ alerts, settings }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filteredAlerts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return alerts.filter((a) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        a.alertStatus.toLowerCase() === statusFilter.toLowerCase();
      const matchesQuery =
        !q ||
        a.id.toLowerCase().includes(q) ||
        a.detectionResult.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q) ||
        a.date.includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [alerts, search, statusFilter]);

  const handleExportCsv = () => {
    const headers = [
      'Alert ID',
      'Date',
      'Time',
      'Vibration Reading (mm/s)',
      'Detection Result',
      'Alert Status',
      'Data Source',
    ];
    const rows = filteredAlerts.map((a) => [
      a.id,
      a.date,
      a.time,
      a.vibrationReading.toFixed(2),
      `"${a.detectionResult.replace(/"/g, '""')}"`,
      a.alertStatus,
      a.isDemo ? 'DEMO DATA' : 'LIVE HARDWARE',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rockfall-alert-history-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-stack">
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <HistoryIcon size={18} /> Alert History Log
            </h2>
            <p className="card-subtitle">
              Complete historical record of vibration spikes and AI rockfall detections
              {settings.mode === 'demo' ? ' (DEMO DATA)' : ''}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleExportCsv}
          >
            <DownloadIcon size={15} /> Export CSV
          </button>
        </div>

        <div className="table-toolbar">
          <input
            type="search"
            className="input-control"
            placeholder="Search by Alert ID, date, or detection result..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search alert history"
          />
          <select
            className="select-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by alert status"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Acknowledged">Acknowledged</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Alert ID</th>
                <th>Date</th>
                <th>Time</th>
                <th>Vibration Reading</th>
                <th>Detection Result</th>
                <th>Alert Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-table-cell">
                    No matching alert records found.
                  </td>
                </tr>
              ) : (
                filteredAlerts.map((row) => (
                  <tr key={row.id}>
                    <td className="mono-text font-semibold">
                      {row.id}{' '}
                      {row.isDemo && <span className="demo-tag">DEMO</span>}
                    </td>
                    <td className="mono-text">{row.date}</td>
                    <td className="mono-text">{row.time}</td>
                    <td
                      className={`mono-text ${
                        row.vibrationReading >= settings.dangerVibrationMin
                          ? 'text-danger font-bold'
                          : row.vibrationReading >= settings.normalVibrationMax
                          ? 'text-warning font-semibold'
                          : 'text-safe'
                      }`}
                    >
                      {row.vibrationReading.toFixed(2)} mm/s
                    </td>
                    <td>{row.detectionResult}</td>
                    <td>
                      <span
                        className={`table-status table-status-${row.alertStatus.toLowerCase()}`}
                      >
                        {row.alertStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
