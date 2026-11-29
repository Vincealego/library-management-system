import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const API_URL = import.meta.env.VITE_API_URL;

export const SPACES = [
  'Quiet Study Room A',
  'Quiet Study Room B',
  'Group Study Room',
  'Computer Lab',
  'Meeting Room',
];

const today = () => new Date().toISOString().slice(0, 10);

export default function SpaceBookingPage() {
  const { token } = useAuth();
  const [form, setForm] = useState({ space: '', date: '', startTime: '', endTime: '' });
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  function validate() {
    if (!form.space || !form.date || !form.startTime || !form.endTime) return 'Please fill in every field.';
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
      const res = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      if (res.status === 401) throw new Error('Your session has expired. Please log in again.');
      if (res.status === 404) {
        throw new Error('The booking endpoint is not available on the API yet. Your request was not saved.');
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((Array.isArray(data.message) ? data.message.join(', ') : data.message) || 'Booking failed.');
      }
      setConfirmation({ ...form });
      setForm({ space: '', date: '', startTime: '', endTime: '' });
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
        <select value={form.space} onChange={update('space')} required>
          <option value="">Choose a space</option>
          {SPACES.map((space) => (
            <option key={space} value={space}>
              {space}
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
          Booked {confirmation.space} on {confirmation.date}, {confirmation.startTime} to {confirmation.endTime}.
        </p>
      )}

      <button type="submit" disabled={submitting}>
        {submitting ? 'Submitting...' : 'Submit booking'}
      </button>
    </form>
  );
}
