import { createBrowserRouter } from 'react-router-dom'
import Home from '../views/Home.tsx'
import Login from '../views/Login.tsx'
import Signup from '../views/Signup.tsx'

const router = createBrowserRouter([
  { path: '/', element: <Home /> },
  { path: '/login', element: <Login /> },
  { path: '/signup', element: <Signup /> },
])

export default router
