import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function ReadingListPage() {
  const { items, removeBook, clearList } = useReadingList();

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
    </section>
  );
}
