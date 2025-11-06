// frontend/src/pages/Canchas.jsx
import React, { useState, useEffect } from 'react'
import { courtsApi } from '../api/courtsApi'
import CourtCard from '../components/CourtCard'

const Canchas = () => {
  const [courts, setCourts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({
    courtType: '',
    sort: 'rating'
  })

  useEffect(() => {
    fetchCourts()
  }, [filters])

  const fetchCourts = async () => {
    try {
      setLoading(true)
      const response = await courtsApi.getAll(filters)
      setCourts(response.data.data.courts)
    } catch (error) {
      setError('Error al cargar las canchas')
      console.error('Error fetching courts:', error)
    } finally {
      setLoading(false)
    }
  }

  const courtTypes = [
    { value: '', label: 'Todos los tipos' },
    { value: 'cristal', label: 'Cristal' },
    { value: 'hormigon', label: 'Hormigón' },
    { value: 'cesped artificial', label: 'Césped Artificial' }
  ]

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg max-w-md mx-auto">
              {error}
            </div>
            <button
              onClick={fetchCourts}
              className="mt-4 bg-green-500 hover:bg-green-600 text-white font-medium py-2 px-4 rounded-lg transition-colors"
            >
              Reintentar
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Nuestras Canchas
            </h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Descubre las mejores canchas de pádel gestionadas con nuestra plataforma profesional.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          
          {/* Sidebar - Filtros Simplificados */}
          <div className="lg:w-64">
            <div className="card p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Filtros</h3>
              
              {/* Filtro por Tipo de Cancha */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tipo de Cancha
                </label>
                <select 
                  value={filters.courtType}
                  onChange={(e) => setFilters(prev => ({ ...prev, courtType: e.target.value }))}
                  className="w-full input-field"
                >
                  {courtTypes.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              

              {/* Botón Limpiar Filtros */}
              <button
                onClick={() => setFilters({ courtType: '', sort: 'rating' })}
                className="w-full mt-4 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium py-2 px-4 rounded-lg transition-colors"
              >
                Limpiar Filtros
              </button>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1">
            {/* Resultados */}
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                {courts.length} {courts.length === 1 ? 'cancha encontrada' : 'canchas encontradas'}
              </h2>
              {filters.courtType && (
                <p className="text-gray-600 text-sm mt-1">
                  Filtrado por: {courtTypes.find(t => t.value === filters.courtType)?.label}
                </p>
              )}
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(6)].map((_, index) => (
                  <div key={index} className="card animate-pulse">
                    <div className="h-48 bg-gray-300 rounded-t-lg"></div>
                    <div className="p-4 space-y-3">
                      <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-300 rounded w-1/2"></div>
                      <div className="h-3 bg-gray-300 rounded w-2/3"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : courts.length === 0 ? (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No se encontraron canchas</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Intenta ajustar tus filtros de búsqueda.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {courts.map((court) => (
                  <CourtCard key={court._id} court={court} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Canchas