import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }
  

  return (
    <nav className="bg-white shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-sm">P</span>
              </div>
              <span className="text-xl font-bold text-dark">PadelFinder</span>
            </Link>
          </div>

          {/* Menú principal */}
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/" className="text-dark hover:text-primary transition-colors">
              Inicio
            </Link>
            <Link to="/canchas" className="text-dark hover:text-primary transition-colors">
              Canchas
            </Link>
            <Link to="/torneos" className="text-dark hover:text-primary transition-colors">
              Torneos
            </Link>
            <Link to="/ganadores" className="text-dark hover:text-primary transition-colors">
              Ganadores
            </Link>
          </div>

          {/* Menú usuario */}
          <div className="hidden md:flex items-center space-x-4">
            {isAuthenticated ? (
              <>
                <Link to="/dashboard" className="text-dark hover:text-primary transition-colors">
                  Mi Cuenta
                </Link>
                <button
                  onClick={handleLogout}
                  className="btn-secondary"
                >
                  Cerrar Sesión
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-dark hover:text-primary transition-colors">
                  Iniciar Sesión
                </Link>
                <Link to="/register" className="btn-primary">
                  Registrarse
                </Link>
              </>
            )}
          </div>

          {/* Menú móvil */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-dark hover:text-primary"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>

        {/* Menú móvil desplegable */}
        {isMenuOpen && (
          <div className="md:hidden py-4 border-t border-gray-200">
            <div className="flex flex-col space-y-4">
              <Link to="/" className="text-dark hover:text-primary" onClick={() => setIsMenuOpen(false)}>
                Inicio
              </Link>
              <Link to="/canchas" className="text-dark hover:text-primary" onClick={() => setIsMenuOpen(false)}>
                Canchas
              </Link>
              <Link to="/torneos" className="text-dark hover:text-primary" onClick={() => setIsMenuOpen(false)}>
                Torneos
              </Link>
              <Link to="/pricing" className="text-dark hover:text-primary" onClick={() => setIsMenuOpen(false)}>
                Para Clubs
              </Link>
              
              {isAuthenticated ? (
                <>
                  <Link to="/dashboard" className="text-dark hover:text-primary" onClick={() => setIsMenuOpen(false)}>
                    Mi Cuenta
                  </Link>
                  <button
                    onClick={() => {
                      handleLogout();
                      setIsMenuOpen(false);
                    }}
                    className="btn-secondary text-left"
                  >
                    Cerrar Sesión
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="text-dark hover:text-primary" onClick={() => setIsMenuOpen(false)}>
                    Iniciar Sesión
                  </Link>
                  <Link to="/register" className="btn-primary text-center" onClick={() => setIsMenuOpen(false)}>
                    Registrarse
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}

export default Navbar