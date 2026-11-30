import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function Navbar() {
  const { user, token, logout } = useAuth();
  const { count } = useReadingList();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="site-header">
      <nav className="container nav" aria-label="Main">
        <Link to="/" className="brand">
          Library Catalog
        </Link>

        <div className="nav__links">
          <NavLink to="/" end>
            Catalog
          </NavLink>
          <NavLink to="/reading-list">
            Reading list <span className="count-badge" aria-label={`${count} books in reading list`}>{count}</span>
          </NavLink>
          <NavLink to="/book-space">Book a space</NavLink>
          {token && <NavLink to="/my-requests">My requests</NavLink>}
          {user?.role === 'LIBRARIAN' && (
            <>
              <NavLink to="/admin/borrow-requests">Admin: Borrowing</NavLink>
              <NavLink to="/admin/bookings">Admin: Bookings</NavLink>
            </>
          )}
        </div>

        <div className="nav__auth">
          {token ? (
            <>
              <span className="muted small">Hi, {user?.name ?? 'reader'}</span>
              <button type="button" className="button-secondary" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink to="/register">Register</NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
