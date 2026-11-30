import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../api.js';

const today = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

const EMPTY = { spaceId: '', date: '', startTime: '', endTime: '' };

export default function SpaceBookingPage() {
  const { token } = useAuth();
  const [spaces, setSpaces] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // The list of rooms comes from the API (GET /spaces).
  useEffect(() => {
    apiFetch('/spaces')
      .then(setSpaces)
      .catch(() => setError('Could not load the list of spaces.'));
  }, []);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  function validate() {
    if (!form.spaceId || !form.date || !form.startTime || !form.endTime) return 'Please fill in every field.';
    if (form.date < today()) return 'Please choose today or a future date.';
    if (form.endTime <= form.startTime) return 'End time must be after the start time.';
    return '';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setConfirmation(null);
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      // Combine the date and time inputs into full timestamps for the API.
      const startTime = new Date(`${form.date}T${form.startTime}`).toISOString();
      const endTime = new Date(`${form.date}T${form.endTime}`).toISOString();
      await apiFetch('/bookings', {
        token,
        method: 'POST',
        body: { spaceId: Number(form.spaceId), startTime, endTime },
      });
      const space = spaces.find((s) => String(s.id) === String(form.spaceId));
      setConfirmation({ ...form, spaceName: space?.name ?? 'the space' });
      setForm(EMPTY);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="form-card" onSubmit={handleSubmit} noValidate>
      <h1>Book a space</h1>

      <label className="field">
        <span>Space</span>
        <select value={form.spaceId} onChange={update('spaceId')} required>
          <option value="">Choose a space</option>
          {spaces.map((space) => (
            <option key={space.id} value={space.id}>
              {space.name} (up to {space.capacity})
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Date</span>
        <input type="date" min={today()} value={form.date} onChange={update('date')} required />
      </label>

      <div className="field-row">
        <label className="field">
          <span>Start time</span>
          <input type="time" value={form.startTime} onChange={update('startTime')} required />
        </label>
        <label className="field">
          <span>End time</span>
          <input type="time" value={form.endTime} onChange={update('endTime')} required />
        </label>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {confirmation && (
        <p className="form-success" role="status">
          Booked {confirmation.spaceName} on {confirmation.date}, {confirmation.startTime} to {confirmation.endTime}.
        </p>
      )}

      <button type="submit" disabled={submitting}>
        {submitting ? 'Submitting...' : 'Submit booking'}
      </button>
    </form>
  );
}
