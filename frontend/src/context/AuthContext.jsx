import React, { createContext, useState, useContext, useEffect } from 'react'
import { authApi } from '../api/usersApi'

const AuthContext = createContext()

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [token, setToken] = useState(localStorage.getItem('token'))

  useEffect(() => {
    if (token) {
      getUserProfile()
    } else {
      setLoading(false)
    }
  }, [token])

  const login = async (email, password) => {
    try {
      const response = await authApi.login(email, password)
      const { token, data } = response.data
      
      localStorage.setItem('token', token)
      setToken(token)
      setUser(data.user)
      
      return { success: true, user: data.user }
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.message || 'Error al iniciar sesión' 
      }
    }
  }

  const register = async (userData) => {
    try {
      const response = await authApi.register(userData)
      const { token, data } = response.data
      
      localStorage.setItem('token', token)
      setToken(token)
      setUser(data.user)
      
      return { success: true, user: data.user }
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.message || 'Error al registrar usuario' 
      }
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    setToken(null)
    setUser(null)
  }

  const updateProfile = async (profileData) => {
    try {
      const response = await authApi.updateProfile(profileData)
      setUser(response.data.data.user)
      return { success: true, user: response.data.data.user }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Error al actualizar perfil'
      }
    }
  }

  const changePassword = async (passwordData) => {
    try {
      await authApi.changePassword(passwordData)
      return { success: true }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Error al cambiar contraseña'
      }
    }
  }

  const forgotPassword = async (email) => {
    try {
      await authApi.forgotPassword(email)
      return { success: true }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Error al procesar solicitud'
      }
    }
  }

  const resetPassword = async (token, passwordData) => {
    try {
      await authApi.resetPassword(token, passwordData)
      return { success: true }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Error al resetear contraseña'
      }
    }
  }

  const getUserProfile = async () => {
    try {
      const response = await authApi.getProfile()
      setUser(response.data.data.user)
    } catch (error) {
      console.error('Error obteniendo perfil:', error)
      logout()
    } finally {
      setLoading(false)
    }
  }

  const value = {
    user,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    forgotPassword,
    resetPassword,
    loading,
    isAuthenticated: !!user,
    isOwner: user?.role === 'owner',
    isAdmin: user?.role === 'admin'
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}