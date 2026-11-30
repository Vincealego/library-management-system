import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../api.js';

export default function ReadingListPage() {
  const { items, removeBook, clearList } = useReadingList();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Sends the whole reading list to the API as borrow requests.
  async function requestToBorrow() {
    if (!token) {
      navigate('/login', { state: { from: '/reading-list' } });
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await apiFetch('/borrow-requests', {
        token,
        method: 'POST',
        body: { bookIds: items.map((b) => b.id) },
      });
      clearList();
      navigate('/my-requests');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="list-page">
      <div className="list-page__head">
        <h1>My reading list</h1>
        {items.length > 0 && (
          <button type="button" className="button-secondary" onClick={clearList}>
            Clear list
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="state-box">
          <h2>Your reading list is empty</h2>
          <p>Save books from the catalog and they will show up here.</p>
          <Link to="/">Browse the catalog</Link>
        </div>
      ) : (
        <ul className="list-items">
          {items.map((book) => (
            <li key={book.id} className="list-item">
              <div>
                <Link to={`/books/${book.id}`}>
                  <strong>{book.title}</strong>
                </Link>
                <div className="muted small">
                  {book.author}
                  {book.genre ? ` · ${book.genre}` : ''}
                </div>
              </div>
              <button type="button" className="button-secondary" onClick={() => removeBook(book.id)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {items.length > 0 && (
        <button type="button" onClick={requestToBorrow} disabled={submitting}>
          {submitting ? 'Sending...' : `Request to borrow (${items.length})`}
        </button>
      )}
    </section>
  );
}
