import { useReadingList } from '../context/ReadingListContext.jsx';

export default function AddToListButton({ book, compact = false }) {
  const { has, addBook, removeBook } = useReadingList();
  const saved = has(book.id);

  return (
    <button
      type="button"
      className={saved ? 'button-secondary' : ''}
      aria-pressed={saved}
      onClick={() => (saved ? removeBook(book.id) : addBook(book))}
    >
      {saved ? (compact ? 'Remove' : 'Remove from reading list') : compact ? 'Save' : 'Add to reading list'}
    </button>
  );
}
