import { Navigate } from 'react-router-dom'
import { isAuthenticated, getUserInfo } from '../services/auth'

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string [];
}

export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const user = getUserInfo();

  if (!isAuthenticated() || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === 'driver') {
      return <Navigate to="/driver/dashboard" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}


