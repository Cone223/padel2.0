import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { tournamentsApi } from '../api/tournamentsApi'

const TorneoDetalle = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const [tournament, setTournament] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [registering, setRegistering] = useState(false)

  useEffect(() => {
    fetchTournament()
  }, [id])

  const fetchTournament = async () => {
    try {
      setLoading(true)
      const response = await tournamentsApi.getById(id)
      setTournament(response.data.data.tournament)
    } catch (error) {
      console.error('Error cargando torneo:', error)
      setError('Torneo no encontrado')
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/torneos/${id}` } })
      return
    }

    try {
      setRegistering(true)
      await tournamentsApi.register(id)
      // Recargar datos del torneo
      fetchTournament()
      alert('¡Inscripción exitosa!')
    } catch (error) {
      alert(error.response?.data?.message || 'Error al inscribirse')
    } finally {
      setRegistering(false)
    }
  }

  const handleUnregister = async () => {
    if (!confirm('¿Estás seguro de que quieres cancelar tu inscripción?')) {
      return
    }

    try {
      await tournamentsApi.unregister(id)
      fetchTournament()
      alert('Inscripción cancelada')
    } catch (error) {
      alert(error.response?.data?.message || 'Error al cancelar inscripción')
    }
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getCategoryColor = (category) => {
    const colors = {
      principiante: 'bg-green-100 text-green-800',
      intermedio: 'bg-yellow-100 text-yellow-800',
      avanzado: 'bg-red-100 text-red-800'
    }
    return colors[category] || 'bg-gray-100 text-gray-800'
  }

  const isRegistered = user && tournament?.participants?.some(
    participant => participant.user._id === user.id || participant.user === user.id
  )

  const isFull = tournament?.currentParticipants >= tournament?.maxParticipants
  const registrationClosed = tournament?.registrationDeadline && 
    new Date() > new Date(tournament.registrationDeadline)

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando torneo...</p>
        </div>
      </div>
    )
  }

  if (error || !tournament) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg max-w-md mx-auto">
              {error || 'Torneo no encontrado'}
            </div>
            <button
              onClick={() => navigate('/torneos')}
              className="mt-4 btn-primary"
            >
              Volver a Torneos
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="card overflow-hidden mb-8">
          <div className="relative h-64 bg-gradient-to-br from-green-500 to-green-700">
            {tournament.image ? (
              <img 
                src={tournament.image} 
                alt={tournament.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex items-center justify-center h-full">
                <span className="text-white text-3xl font-bold text-center px-4">
                  {tournament.name}
                </span>
              </div>
            )}
            
            <div className="absolute bottom-4 left-6 text-white">
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-white bg-opacity-20 ${getCategoryColor(tournament.category)}`}>
                {tournament.category}
              </span>
            </div>
          </div>

          <div className="p-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  {tournament.name}
                </h1>
                <p className="text-gray-600 text-lg">{tournament.description}</p>
              </div>
              
              <div className="text-right">
                <div className="text-3xl font-bold text-primary mb-2">
                  ${tournament.entryFee}
                </div>
                {!tournament.isActive && (
                  <span className="px-3 py-1 rounded-full text-sm font-medium bg-gray-500 text-white">
                    Inactivo
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Información principal */}
          <div className="lg:col-span-2">
            <div className="card p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Información del Torneo</h2>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between py-3 border-b border-gray-200">
                  <span className="font-medium text-gray-700">Fecha y Hora</span>
                  <span>{formatDate(tournament.startDate)}</span>
                </div>

                <div className="flex items-center justify-between py-3 border-b border-gray-200">
                  <span className="font-medium text-gray-700">Lugar</span>
                  <span>{tournament.court?.name}</span>
                </div>

                <div className="flex items-center justify-between py-3 border-b border-gray-200">
                  <span className="font-medium text-gray-700">Participantes</span>
                  <span>
                    {tournament.currentParticipants} / {tournament.maxParticipants}
                    {isFull && <span className="ml-2 text-red-600 font-medium">(COMPLETO)</span>}
                  </span>
                </div>

                {tournament.prize && (
                  <div className="flex items-center justify-between py-3 border-b border-gray-200">
                    <span className="font-medium text-gray-700">Premio</span>
                    <span className="text-yellow-600 font-semibold">{tournament.prize}</span>
                  </div>
                )}

                {tournament.rules && (
                  <div className="py-3">
                    <h3 className="font-medium text-gray-700 mb-2">Reglas</h3>
                    <p className="text-gray-600">{tournament.rules}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Participantes */}
            {tournament.participants && tournament.participants.length > 0 && (
              <div className="card p-6 mt-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Participantes ({tournament.participants.length})</h3>
                <div className="space-y-3">
                  {tournament.participants.map((participant, index) => (
                    <div key={index} className="flex items-center justify-between py-2 border-b border-gray-200 last:border-b-0">
                      <div>
                        <span className="font-medium">{participant.user?.name}</span>
                        {participant.partner?.name && (
                          <span className="text-gray-600 ml-2">+ {participant.partner.name}</span>
                        )}
                      </div>
                      <span className="text-sm text-gray-500">
                        {new Date(participant.registeredAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar - Acciones */}
          <div className="space-y-6">
            <div className="card p-6">
              <h3 className="text-lg font-semibold mb-4">Acciones</h3>
              
              {registrationClosed && (
                <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-3 py-2 rounded-lg text-sm mb-4">
                  Inscripciones cerradas
                </div>
              )}

              {isFull && !registrationClosed && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm mb-4">
                  Torneo completo
                </div>
              )}

              {isRegistered ? (
                <div className="space-y-3">
                  <div className="bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded-lg text-sm">
                    ✅ Estás inscrito en este torneo
                  </div>
                  <button
                    onClick={handleUnregister}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200"
                  >
                    Cancelar Inscripción
                  </button>
                </div>
              ) : isAuthenticated && !isFull && !registrationClosed && tournament.isActive ? (
                <button
                  onClick={handleRegister}
                  disabled={registering}
                  className="w-full btn-primary py-3 disabled:opacity-50"
                >
                  {registering ? 'Inscribiendo...' : 'Inscribirse en el Torneo'}
                </button>
              ) : !isAuthenticated ? (
                <Link
                  to="/login"
                  className="w-full btn-primary py-3 text-center block"
                >
                  Iniciar Sesión para Inscribirse
                </Link>
              ) : (
                <button
                  disabled
                  className="w-full bg-gray-400 text-white font-medium py-3 px-4 rounded-lg cursor-not-allowed"
                >
                  No Disponible
                </button>
              )}

              <Link
                to={`/cancha/${tournament.court?._id}`}
                className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-3 px-4 rounded-lg transition-colors duration-200 text-center block mt-3"
              >
                Ver Cancha
              </Link>
            </div>

            {/* Información de contacto */}
            <div className="card p-6">
              <h3 className="text-lg font-semibold mb-4">Organizador</h3>
              <div className="space-y-2">
                <p className="font-medium">{tournament.organizer?.name}</p>
                <p className="text-gray-600 text-sm">{tournament.organizer?.email}</p>
                {tournament.organizer?.phone && (
                  <p className="text-gray-600 text-sm">{tournament.organizer.phone}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default TorneoDetalle