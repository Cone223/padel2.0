import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { courtsApi } from '../api/courtsApi'
import CourtCard from '../components/CourtCard'
import BookingForm from '../components/BookingForm'

const CanchaDetalle = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  
  const [court, setCourt] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showBookingForm, setShowBookingForm] = useState(false)
  const [activeTab, setActiveTab] = useState('info')

  useEffect(() => {
    fetchCourt()
  }, [id])

  const fetchCourt = async () => {
    try {
      const response = await courtsApi.getById(id)
      setCourt(response.data.data.court)
    } catch (error) {
      setError('Error al cargar la cancha')
      console.error('Error fetching court:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleBookingSuccess = (booking) => {
    setShowBookingForm(false)
    navigate('/dashboard?tab=bookings')
    // Aquí podrías mostrar un modal de éxito
  }

  const handleBookClick = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/cancha/${id}` } })
      return
    }
    setShowBookingForm(true)
  }

  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, index) => (
      <svg
        key={index}
        className={`w-5 h-5 ${index < rating ? 'text-yellow-400' : 'text-gray-300'}`}
        fill="currentColor"
        viewBox="0 0 20 20"
      >
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>
    ))
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="card p-8 animate-pulse">
            <div className="h-64 bg-gray-300 rounded-lg mb-6"></div>
            <div className="space-y-4">
              <div className="h-8 bg-gray-300 rounded w-3/4"></div>
              <div className="h-4 bg-gray-300 rounded w-1/2"></div>
              <div className="h-4 bg-gray-300 rounded w-2/3"></div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !court) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg max-w-md mx-auto">
              {error || 'Cancha no encontrada'}
            </div>
            <button
              onClick={() => navigate('/buscar')}
              className="mt-4 btn-primary"
            >
              Volver a Búsqueda
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {showBookingForm ? (
        <div className="py-8">
          <BookingForm
            court={court}
            onBookingSuccess={handleBookingSuccess}
            onCancel={() => setShowBookingForm(false)}
          />
        </div>
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="card overflow-hidden mb-8">
            <div className="relative h-64 md:h-80">
              <img
                src={court.images && court.images.length > 0 ? court.images[0] : '/default-court.jpg'}
                alt={court.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
              <div className="absolute bottom-4 left-6 text-white">
                <h1 className="text-3xl md:text-4xl font-bold mb-2">{court.name}</h1>
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-1">
                    {renderStars(court.rating || 0)}
                    <span className="ml-1 text-lg">
                      {court.rating || 'Nuevo'}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    </svg>
                    <span>{court.address?.city}, {court.address?.street}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <p className="text-3xl font-bold text-primary mb-2">
                    ${court.pricePerHour} <span className="text-lg text-gray-600 font-normal">/ hora</span>
                  </p>
                  <p className="text-gray-600">{court.description}</p>
                </div>
                
                <button
                  onClick={handleBookClick}
                  className="btn-primary text-lg px-8 py-3"
                  disabled={!court.isActive}
                >
                  {!court.isActive ? 'No Disponible' : 'Reservar Ahora'}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Contenido Principal */}
            <div className="lg:col-span-2">
              {/* Tabs */}
              <div className="card mb-6">
                <div className="border-b border-gray-200">
                  <nav className="flex space-x-8">
                    {['info', 'reviews', 'availability'].map(tab => (
                      <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`py-4 px-1 border-b-2 font-medium text-sm ${
                          activeTab === tab
                            ? 'border-primary text-primary'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                      >
                        {tab === 'info' && 'Información'}
                        {tab === 'reviews' && `Reseñas (${court.reviews?.length || 0})`}
                        {tab === 'availability' && 'Disponibilidad'}
                      </button>
                    ))}
                  </nav>
                </div>

                <div className="p-6">
                  {/* Información */}
                  {activeTab === 'info' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-lg font-semibold mb-3">Características</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="flex items-center">
                            <svg className="w-5 h-5 text-gray-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span>Horario: {court.operatingHours?.open} - {court.operatingHours?.close}</span>
                          </div>
                          <div className="flex items-center">
                            <svg className="w-5 h-5 text-gray-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                            <span>Tipo: {court.courtType}</span>
                          </div>
                        </div>
                      </div>

                      {court.facilities && court.facilities.length > 0 && (
                        <div>
                          <h3 className="text-lg font-semibold mb-3">Instalaciones</h3>
                          <div className="flex flex-wrap gap-2">
                            {court.facilities.map((facility, index) => (
                              <span
                                key={index}
                                className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800"
                              >
                                {facility}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      <div>
                        <h3 className="text-lg font-semibold mb-3">Ubicación</h3>
                        <p className="text-gray-600">
                          {court.address?.street && `${court.address.street}, `}
                          {court.address?.city && `${court.address.city}, `}
                          {court.address?.state && `${court.address.state}`}
                        </p>
                        {/* Aquí iría el mapa */}
                        <div className="mt-4 h-48 bg-gray-200 rounded-lg flex items-center justify-center">
                          <p className="text-gray-500">Mapa de ubicación</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Reviews */}
                  {activeTab === 'reviews' && (
                    <div>
                      {court.reviews && court.reviews.length > 0 ? (
                        <div className="space-y-4">
                          {court.reviews.map((review, index) => (
                            <div key={index} className="border-b border-gray-200 pb-4 last:border-b-0">
                              <div className="flex items-center mb-2">
                                <div className="flex items-center space-x-1 mr-4">
                                  {renderStars(review.rating)}
                                </div>
                                <span className="font-semibold">{review.user?.name}</span>
                                <span className="text-gray-500 text-sm ml-4">
                                  {new Date(review.createdAt).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="text-gray-700">{review.comment}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                          </svg>
                          <h3 className="mt-2 text-sm font-medium text-gray-900">No hay reseñas</h3>
                          <p className="mt-1 text-sm text-gray-500">
                            Sé el primero en dejar una reseña para esta cancha.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Disponibilidad */}
                  {activeTab === 'availability' && (
                    <div>
                      <p className="text-gray-600 mb-4">
                        Selecciona una fecha en el formulario de reserva para ver la disponibilidad horaria.
                      </p>
                      <button
                        onClick={handleBookClick}
                        className="btn-primary"
                      >
                        Ver Disponibilidad y Reservar
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Propietario */}
              <div className="card p-6">
                <h3 className="text-lg font-semibold mb-4">Propietario</h3>
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gray-300 rounded-full flex items-center justify-center">
                    <span className="text-gray-600 font-semibold">
                      {court.owner?.name?.charAt(0) || 'P'}
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold">{court.owner?.name}</p>
                    <p className="text-sm text-gray-600">{court.owner?.email}</p>
                    {court.owner?.phone && (
                      <p className="text-sm text-gray-600">{court.owner.phone}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Canchas Similares (placeholder) */}
              <div className="card p-6">
                <h3 className="text-lg font-semibold mb-4">Canchas Similares</h3>
                <p className="text-gray-600 text-sm">
                  Próximamente: canchas similares en la misma zona.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default CanchaDetalle