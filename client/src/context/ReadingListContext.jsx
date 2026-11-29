import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { useAuth } from './AuthContext.jsx';

const GUEST_KEY = 'readingList:guest';
const userKey = (user) => `readingList:user:${user.id}`;

export const ADD_BOOK = 'ADD_BOOK';
export const REMOVE_BOOK = 'REMOVE_BOOK';
export const CLEAR_LIST = 'CLEAR_LIST';
const LOAD = 'LOAD'; // internal: swap in a list read from localStorage

export function readingListReducer(state, action) {
  switch (action.type) {
    case ADD_BOOK:
      if (state.items.some((b) => b.id === action.book.id)) return state; // no duplicates
      return { ...state, items: [...state.items, action.book] };
    case REMOVE_BOOK:
      return { ...state, items: state.items.filter((b) => b.id !== action.id) };
    case CLEAR_LIST:
      return { ...state, items: [] };
    case LOAD:
      return { key: action.key, items: action.items };
    default:
      return state;
  }
}

function read(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Stretch: combine a guest's list with the account's saved list, without duplicates.
export function mergeLists(saved, guest) {
  const ids = new Set(saved.map((b) => b.id));
  return [...saved, ...guest.filter((b) => !ids.has(b.id))];
}

const ReadingListContext = createContext(null);

export function ReadingListProvider({ children }) {
  const { user } = useAuth();
  const key = user ? userKey(user) : GUEST_KEY;

  // The state remembers which storage key its items belong to,
  // so a list is never written under the wrong user's key.
  const [state, dispatch] = useReducer(readingListReducer, key, (k) => ({ key: k, items: read(k) }));

  // Persist to localStorage on every change.
  useEffect(() => {
    if (state.key !== key) return;
    try {
      localStorage.setItem(key, JSON.stringify(state.items));
    } catch {
      // storage full or blocked: the list still works for this session
    }
  }, [state, key]);

  // Restore on login/logout. Logging in merges the guest list into the account list.
  useEffect(() => {
    if (state.key === key) return;
    if (user) {
      const merged = mergeLists(read(key), read(GUEST_KEY));
      localStorage.removeItem(GUEST_KEY);
      dispatch({ type: LOAD, key, items: merged });
    } else {
      dispatch({ type: LOAD, key, items: read(key) });
    }
  }, [key, state.key, user]);

  const value = useMemo(
    () => ({
      items: state.items,
      count: state.items.length,
      has: (id) => state.items.some((b) => b.id === id),
      addBook: (book) =>
        dispatch({
          type: ADD_BOOK,
          book: { id: book.id, title: book.title, author: book.author, genre: book.genre?.name ?? null },
        }),
      removeBook: (id) => dispatch({ type: REMOVE_BOOK, id }),
      clearList: () => dispatch({ type: CLEAR_LIST }),
    }),
    [state.items],
  );

  return <ReadingListContext.Provider value={value}>{children}</ReadingListContext.Provider>;
}

export function useReadingList() {
  const ctx = useContext(ReadingListContext);
  if (!ctx) throw new Error('useReadingList must be used inside <ReadingListProvider>');
  return ctx;
}
