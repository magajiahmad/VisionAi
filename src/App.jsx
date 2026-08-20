import React, { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import useAuthStore from './store/authStore'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import DashboardPage from './pages/DashboardPage'
import DetectPage from './pages/DetectPage'
import TrainPage from './pages/TrainPage'
import HistoryPage from './pages/HistoryPage'
import EvaluatePage from './pages/EvaluatePage'
import Layout from './components/Layout'
import './index.css'

function PrivateRoute({ children }) {
  const token = useAuthStore(s => s.token)
  return token ? children : <Navigate to="/login" replace />
}

function PublicRoute({ children }) {
  const token = useAuthStore(s => s.token)
  return token ? <Navigate to="/dashboard" replace /> : children
}

export default function App() {
  const { token, loadProfile } = useAuthStore()
  useEffect(() => { if (token) loadProfile() }, [token])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login"  element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/signup" element={<PublicRoute><SignupPage /></PublicRoute>} />
        <Route element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route path="/"          element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/detect"    element={<DetectPage />} />
          <Route path="/train"     element={<TrainPage />} />
          <Route path="/history"   element={<HistoryPage />} />
          <Route path="/evaluate"  element={<EvaluatePage />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}