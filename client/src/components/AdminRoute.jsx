import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Only logged-in librarians may open admin pages.
export default function AdminRoute({ children }) {
  const { token, user } = useAuth();
  if (!token) return <Navigate to="/login" replace state={{ from: '/admin/borrow-requests' }} />;
  if (user?.role !== 'LIBRARIAN') {
    return (
      <div className="state-box state-box--error">
        <h2>Librarians only</h2>
        <p>You do not have access to this page.</p>
      </div>
    );
  }
  return children;
}
