import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch, formatDateTime, formatMoney } from '../api.js';

export default function MyRequestsPage() {
  const { token } = useAuth();
  const [requests, setRequests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [r, b] = await Promise.all([
        apiFetch('/borrow-requests/mine', { token }),
        apiFetch('/bookings/mine', { token }),
      ]);
      setRequests(r);
      setBookings(b);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function cancel(id) {
    try {
      await apiFetch(`/bookings/${id}/cancel`, { token, method: 'PATCH' });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <p className="muted">Loading...</p>;

  return (
    <section className="list-page">
      <h1>My requests</h1>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <h2>Borrow requests</h2>
      {requests.length === 0 ? (
        <p className="muted">
          No borrow requests yet. <Link to="/reading-list">Go to your reading list</Link>.
        </p>
      ) : (
        <ul className="list-items">
          {requests.map((r) => (
            <li key={r.id} className="list-item">
              <div>
                <strong>{r.book?.title}</strong>
                <div className="muted small">
                  Requested {formatDateTime(r.requestedAt)}
                  {r.dueDate ? ` · Due ${formatDateTime(r.dueDate)}` : ''}
                  {r.fineAmount > 0 ? ` · Fine ${formatMoney(r.fineAmount)}` : ''}
                </div>
              </div>
              <span className={`status-pill status-${r.status.toLowerCase()}`}>{r.status}</span>
            </li>
          ))}
        </ul>
      )}

      <h2>Space bookings</h2>
      {bookings.length === 0 ? (
        <p className="muted">
          No bookings yet. <Link to="/book-space">Book a space</Link>.
        </p>
      ) : (
        <ul className="list-items">
          {bookings.map((b) => (
            <li key={b.id} className="list-item">
              <div>
                <strong>{b.space?.name}</strong>
                <div className="muted small">
                  {formatDateTime(b.startTime)} to {formatDateTime(b.endTime)}
                </div>
              </div>
              <div className="row-actions">
                <span className={`status-pill status-${b.status.toLowerCase()}`}>{b.status}</span>
                {b.status === 'CONFIRMED' && (
                  <button type="button" className="button-secondary" onClick={() => cancel(b.id)}>
                    Cancel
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
