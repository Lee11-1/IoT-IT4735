import { Navigate } from 'react-router-dom'
import { isAuthenticated } from '../services/auth'

interface PublicRouteProps {
  children: React.ReactNode
}

export default function PublicRoute({ children }: PublicRouteProps) {
  // Nếu đã đăng nhập, redirect về home
  if (isAuthenticated()) {
    return <Navigate to="/" replace />
  }
  
  return <>{children}</>
}

