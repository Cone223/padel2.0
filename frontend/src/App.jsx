import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'

import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Home from './pages/Home'
import Canchas from './pages/Canchas'
import CanchaDetalle from './pages/CanchaDetalle'
import Torneos from './pages/Torneos'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Pricing from './pages/Pricing'
import Ganadores from './pages/Ganadores'



function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-light flex flex-col">
          <Navbar />
          <main className="flex-grow">
            <Routes>
              <Route path="/ganadores" element={<Ganadores />} />
              <Route path="/" element={<Home />} />
              <Route path="/canchas" element={<Canchas />} />
              <Route path="/cancha/:id" element={<CanchaDetalle />} />
              <Route path="/torneos" element={<Torneos />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/pricing" element={<Pricing />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </Router>
    </AuthProvider>
  )
}

export default App