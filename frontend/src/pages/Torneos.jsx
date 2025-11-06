import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'

const Torneos = () => {
  const [tournaments, setTournaments] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')

  useEffect(() => {
    loadTournaments()
  }, [])

  const loadTournaments = async () => {
    try {
      // Simular carga de torneos de clubs
      setTimeout(() => {
        setTournaments([
          {
            id: '1',
            name: 'Torneo Anual Club Norte',
            description: 'Competencia anual para socios del club con grandes premios',
            startDate: '2024-12-15T10:00:00',
            category: 'intermedio',
            entryFee: 5000,
            court: { name: 'Club Norte' },
            currentParticipants: 15,
            maxParticipants: 32,
            organizer: 'Club Norte'
          },
          {
            id: '2',
            name: 'Copa Invierno Club Centro',
            description: 'Torneo de invierno para todas las categorías',
            startDate: '2024-12-20T09:00:00',
            category: 'principiante',
            entryFee: 3000,
            court: { name: 'Club Centro' },
            currentParticipants: 8,
            maxParticipants: 16,
            organizer: 'Club Centro'
          },
          {
            id: '3',
            name: 'Torneo Premium Masters',
            description: 'Exclusivo para jugadores avanzados del club premium',
            startDate: '2024-12-25T14:00:00',
            category: 'avanzado',
            entryFee: 8000,
            court: { name: 'Club Premium' },
            currentParticipants: 12,
            maxParticipants: 16,
            organizer: 'Club Premium'
          }
        ])
        setLoading(false)
      }, 1000)
    } catch (error) {
      console.error('Error cargando torneos:', error)
      setLoading(false)
    }
  }

  const filteredTournaments = tournaments.filter(tournament =>
    filter ? tournament.category === filter : true
  )

  const getCategoryColor = (category) => {
    const colors = {
      principiante: 'bg-green-100 text-green-800',
      intermedio: 'bg-yellow-100 text-yellow-800',
      avanzado: 'bg-red-100 text-red-800'
    }
    return colors[category] || 'bg-gray-100 text-gray-800'
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando torneos...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
            Torneos de Clubs
          </h1>
          <p className="text-xl text-gray-600">
            Competencias organizadas por nuestros clubs asociados
          </p>
        </div>

        {/* Filtros */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex flex-wrap gap-4 justify-center">
            <button
              onClick={() => setFilter('')}
              className={`px-4 py-2 rounded-lg font-medium ${
                filter === ''
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => setFilter('principiante')}
              className={`px-4 py-2 rounded-lg font-medium ${
                filter === 'principiante'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Principiantes
            </button>
            <button
              onClick={() => setFilter('intermedio')}
              className={`px-4 py-2 rounded-lg font-medium ${
                filter === 'intermedio'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Intermedios
            </button>
            <button
              onClick={() => setFilter('avanzado')}
              className={`px-4 py-2 rounded-lg font-medium ${
                filter === 'avanzado'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Avanzados
            </button>
          </div>
        </div>

        {/* Lista de Torneos */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredTournaments.map((tournament) => (
            <div key={tournament.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-200">
              <div className="h-48 bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center">
                <span className="text-white text-2xl font-bold text-center px-4">
                  {tournament.name}
                </span>
              </div>

              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getCategoryColor(tournament.category)}`}>
                    {tournament.category}
                  </span>
                  <span className="text-2xl font-bold text-green-600">
                    ${tournament.entryFee}
                  </span>
                </div>

                <h3 className="text-xl font-semibold text-gray-800 mb-2">
                  {tournament.name}
                </h3>
                <p className="text-gray-600 mb-4">
                  {tournament.description}
                </p>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center text-sm text-gray-500">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
                    </svg>
                    {tournament.organizer}
                  </div>

                  <div className="flex items-center text-sm text-gray-500">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                    </svg>
                    {new Date(tournament.startDate).toLocaleDateString('es-ES')}
                  </div>

                  <div className="flex items-center text-sm text-gray-500">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"/>
                    </svg>
                    {tournament.currentParticipants}/{tournament.maxParticipants} participantes
                  </div>
                </div>

                <div className="flex gap-3">
                  <button className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200">
                    Inscribirse
                  </button>
                  <Link
                    to={`/torneos/${tournament.id}`}
                    className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-2 px-4 rounded-lg transition-colors duration-200 text-center"
                  >
                    Ver Más
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        {filteredTournaments.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">🏆</div>
            <h3 className="text-xl font-semibold text-gray-600 mb-2">No se encontraron torneos</h3>
            <p className="text-gray-500">Intenta con otra categoría</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default Torneos