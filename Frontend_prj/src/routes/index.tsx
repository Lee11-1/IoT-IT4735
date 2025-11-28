import { createBrowserRouter } from 'react-router-dom'
import Home from '../pages/Home.tsx'
import Login from '../pages/Login.tsx'
import Signup from '../pages/Signup.tsx'
import ProtectedRoute from '../components/ProtectedRoute.tsx'
import PublicRoute from '../components/PublicRoute.tsx'

const router = createBrowserRouter([
  { 
    path: '/', 
    element: (
      <ProtectedRoute>
        <Home />
      </ProtectedRoute>
    )
  },
  { 
    path: '/login', 
    element: (
      <PublicRoute>
        <Login />
      </PublicRoute>
    )
  },
  { path: '/signup', element: <Signup /> },
])

export default router
