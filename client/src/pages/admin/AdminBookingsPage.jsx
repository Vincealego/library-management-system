import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { apiFetch, formatDateTime } from '../../api.js';

export default function AdminBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setBookings(await apiFetch('/bookings', { token }));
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

  return (
    <section className="list-page">
      <h1>All space bookings</h1>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <p className="muted">Loading...</p>
      ) : bookings.length === 0 ? (
        <div className="state-box">
          <h2>No bookings yet</h2>
        </div>
      ) : (
        <ul className="list-items">
          {bookings.map((b) => (
            <li key={b.id} className="list-item">
              <div>
                <strong>{b.space?.name}</strong>
                <div className="muted small">
                  {formatDateTime(b.startTime)} to {formatDateTime(b.endTime)} · {b.user?.name} ({b.user?.email})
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
