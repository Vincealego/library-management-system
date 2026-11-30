import { Link, Route, Routes } from 'react-router-dom';
import { ReadingListProvider } from './context/ReadingListContext.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import HomePage from './pages/HomePage.jsx';
import BookDetail from './pages/BookDetail.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ReadingListPage from './pages/ReadingListPage.jsx';
import SpaceBookingPage from './pages/SpaceBookingPage.jsx';
import MyRequestsPage from './pages/MyRequestsPage.jsx';
import AdminRoute from './components/AdminRoute.jsx';
import AdminBorrowRequestsPage from './pages/admin/AdminBorrowRequestsPage.jsx';
import AdminBookingsPage from './pages/admin/AdminBookingsPage.jsx';

export default function App() {
  return (
    <ReadingListProvider>
      <Navbar />

      <main className="container">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/books/:id" element={<BookDetail />} />
          <Route path="/reading-list" element={<ReadingListPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/book-space"
            element={
              <ProtectedRoute>
                <SpaceBookingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-requests"
            element={
              <ProtectedRoute>
                <MyRequestsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/borrow-requests"
            element={
              <AdminRoute>
                <AdminBorrowRequestsPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/bookings"
            element={
              <AdminRoute>
                <AdminBookingsPage />
              </AdminRoute>
            }
          />
          <Route
            path="*"
            element={
              <div className="state-box">
                <h2>Page not found</h2>
                <p>
                  <Link to="/">Back to the catalog</Link>
                </p>
              </div>
            }
          />
        </Routes>
      </main>
    </ReadingListProvider>
  );
}
