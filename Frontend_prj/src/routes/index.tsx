import { createBrowserRouter } from 'react-router-dom'
import Home from '../pages/Home.tsx'
import Login from '../pages/Login.tsx'
import Users from '../pages/Users.tsx'
import ProtectedRoute from '../components/ProtectedRoute.tsx'
import PublicRoute from '../components/PublicRoute.tsx'
import MainLayout from '../layouts/MainLayout.tsx'

const router = createBrowserRouter([
  { 
    path: '/', 
    element: (
      <ProtectedRoute>
        <MainLayout>
          <Home />
        </MainLayout>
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
  { 
    path: '/users', 
    element: (
      <ProtectedRoute>
        <MainLayout>
          <Users />
        </MainLayout>
      </ProtectedRoute>
    )
  },
])

export default router