import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { apiFetch, formatDateTime, formatMoney } from '../../api.js';

const STATUSES = ['', 'PENDING', 'APPROVED', 'REJECTED', 'RETURNED'];

export default function AdminBorrowRequestsPage() {
  const { token } = useAuth();
  const [status, setStatus] = useState('PENDING');
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = status ? `?status=${status}` : '';
      setRequests(await apiFetch(`/borrow-requests${query}`, { token }));
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, status]);

  useEffect(() => {
    load();
  }, [load]);

  async function changeStatus(id, newStatus) {
    try {
      await apiFetch(`/borrow-requests/${id}`, { token, method: 'PATCH', body: { status: newStatus } });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="list-page">
      <div className="list-page__head">
        <h1>Borrow requests</h1>
        <label className="field-inline">
          <span className="muted small">Status </span>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s || 'All'}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <p className="muted">Loading...</p>
      ) : requests.length === 0 ? (
        <div className="state-box">
          <h2>Nothing here</h2>
          <p>No borrow requests with this status.</p>
        </div>
      ) : (
        <ul className="list-items">
          {requests.map((r) => (
            <li key={r.id} className="list-item">
              <div>
                <strong>{r.book?.title}</strong>
                <div className="muted small">
                  {r.user?.name} ({r.user?.email}) · Requested {formatDateTime(r.requestedAt)}
                </div>
                {r.dueDate && (
                  <div className="muted small">
                    Due {formatDateTime(r.dueDate)}
                    {r.returnedAt ? ` · Returned ${formatDateTime(r.returnedAt)}` : ''}
                    {r.fineAmount > 0 ? ` · Fine ${formatMoney(r.fineAmount)}` : ''}
                  </div>
                )}
              </div>
              <div className="row-actions">
                <span className={`status-pill status-${r.status.toLowerCase()}`}>{r.status}</span>
                {r.status === 'PENDING' && (
                  <>
                    <button type="button" onClick={() => changeStatus(r.id, 'APPROVED')}>
                      Approve
                    </button>
                    <button type="button" className="button-secondary" onClick={() => changeStatus(r.id, 'REJECTED')}>
                      Reject
                    </button>
                  </>
                )}
                {r.status === 'APPROVED' && (
                  <button type="button" onClick={() => changeStatus(r.id, 'RETURNED')}>
                    Mark returned
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
