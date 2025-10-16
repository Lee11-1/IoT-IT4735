import { createBrowserRouter, Navigate } from 'react-router-dom'
import Login from '../views/Login.tsx'

const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/login" replace /> },
  { path: '/login', element: <Login /> },
])

export default router
