import { createBrowserRouter } from 'react-router-dom'
import Home from '../pages/Home.tsx'
import Login from '../pages/Login.tsx'
import Users from '../pages/Users.tsx'
import ProtectedRoute from '../components/ProtectedRoute.tsx'
import PublicRoute from '../components/PublicRoute.tsx'
import MainLayout from '../layouts/MainLayout.tsx'
import AdminBusManager from '../pages/Vehicles.tsx'
import AdminRouteManager from '../pages/Routes.tsx'
import AdminAssignmentManager from '../pages/Assignments.tsx'
import AdminIncidentManager from '../pages/Incident.tsx'
import VehiclePassengers from '../pages/VehiclePassengers.tsx'
import AdminDeviceManager from '../pages/DeviceManager.tsx'
import DriverSchedule from '../pages/DriverSchedule.tsx'
import DriverIncident from '../pages/DriverIncident.tsx'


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
  { 
    path: '/vehicles', 
    element: (
      <ProtectedRoute>
        <MainLayout>
          <AdminBusManager />
        </MainLayout>
      </ProtectedRoute>
    )
  },
  { 
    path: '/routes', 
    element: (
      <ProtectedRoute>
        <MainLayout>
          <AdminRouteManager />
        </MainLayout>
      </ProtectedRoute>
    )
  },
  { 
    path: '/vehicles/:id/:iot_device_id/passenger', 
    element: (
      <ProtectedRoute>
        <MainLayout>
          <VehiclePassengers />
        </MainLayout>
      </ProtectedRoute>
    )
  },
  { 
    path: '/assignments', 
    element: (
      <ProtectedRoute>
        <MainLayout>
          <AdminAssignmentManager />
        </MainLayout>
      </ProtectedRoute>
    )
  },
  { 
    path: '/incidents', 
    element: (
      <ProtectedRoute>
        <MainLayout>
          <AdminIncidentManager />
        </MainLayout>
      </ProtectedRoute>
    )
  },
  { 
    path: '/sensors', 
    element: (
      <ProtectedRoute>
        <MainLayout>
          <AdminDeviceManager />
        </MainLayout>
      </ProtectedRoute>
    )
  },
  {
    path: 'driver/schedule',
    element: (
      <ProtectedRoute>
        <MainLayout>
          <DriverSchedule />
        </MainLayout>
      </ProtectedRoute>
    )
  },
  {
    path: 'driver/incident',
    element: (
      <ProtectedRoute>
        <MainLayout>
          <DriverIncident />
        </MainLayout>
      </ProtectedRoute>
    )
  },

])

export default router