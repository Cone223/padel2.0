// frontend/src/pages/Home.jsx (VERSIÓN CORREGIDA)
import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const Home = () => {
  const { isAuthenticated, user } = useAuth()

  const features = [
    {
      id: 1,
      title: "Reserva tu Turno",
      description: "Encuentra y reserva canchas disponibles en tiempo real",
      icon: "📅",
      color: "from-green-500 to-green-600",
      textColor: "text-green-600",
      buttonColor: "bg-green-500 hover:bg-green-600",
      link: "/canchas"
    },
    {
      id: 2,
      title: "Participa en Torneos",
      description: "Inscríbete en competencias y demuestra tu talento",
      icon: "🏆",
      color: "from-blue-500 to-blue-600",
      textColor: "text-blue-600",
      buttonColor: "bg-blue-500 hover:bg-blue-600",
      link: "/torneos"
    },
    {
      id: 3,
      title: "Consulta el Ranking",
      description: "Sigue tu progreso y compite por los primeros puestos",
      icon: "📊",
      color: "from-orange-500 to-orange-600",
      textColor: "text-orange-600",
      buttonColor: "bg-orange-500 hover:bg-orange-600",
      link: "/ganadores"
    }
  ]

  const stats = [
    { number: "50+", label: "Clubs Activos" },
    { number: "200+", label: "Canchas" },
    { number: "15k+", label: "Reservas Mensuales" },
    { number: "95%", label: "Satisfacción" }
  ]

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-green-500 via-green-600 to-blue-600 text-white overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-black/10"></div>
        
        {/* Hero Content - SIN NAVEGACIÓN */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32">
          <div className="text-center">
            <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
              Encuentra tu cancha
              <span className="block text-green-200">de pádel ideal</span>
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-green-100 max-w-3xl mx-auto leading-relaxed">
              La plataforma líder para reservar canchas, organizar torneos y seguir tu progreso en el mundo del pádel
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {isAuthenticated ? (
                <Link to="/canchas" className="bg-white text-green-600 hover:bg-gray-100 font-semibold py-4 px-8 rounded-xl transition-all duration-300 text-lg shadow-lg hover:shadow-xl">
                  Buscar Canchas
                </Link>
              ) : (
                <>
                  <Link to="/register" className="bg-white text-green-600 hover:bg-gray-100 font-semibold py-4 px-8 rounded-xl transition-all duration-300 text-lg shadow-lg hover:shadow-xl">
                    Comenzar Ahora
                  </Link>
                  <Link to="/canchas" className="border-2 border-white text-white hover:bg-white hover:text-green-600 font-semibold py-4 px-8 rounded-xl transition-all duration-300 text-lg">
                    Ver Canchas
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Wave Divider */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg className="w-full h-12 text-white" viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z" opacity=".25" fill="currentColor"></path>
            <path d="M0,0V15.81C13,36.92,27.64,56.86,47.69,72.05,99.41,111.27,165,111,224.58,91.58c31.15-10.15,60.09-26.07,89.67-39.8,40.92-19,84.73-46,130.83-49.67,36.26-2.85,70.9,9.42,98.6,31.56,31.77,25.39,62.32,62,103.63,73,40.44,10.79,81.35-6.69,119.13-24.28s75.16-39,116.92-43.05c59.73-5.85,113.28,22.88,168.9,38.84,30.2,8.66,59,6.17,87.09-7.5,22.43-10.89,48-26.93,60.65-49.24V0Z" opacity=".5" fill="currentColor"></path>
            <path d="M0,0V5.63C149.93,59,314.09,71.32,475.83,42.57c43-7.64,84.23-20.12,127.61-26.46,59-8.63,112.48,12.24,165.56,35.4C827.93,77.22,886,95.24,951.2,90c86.53-7,172.46-45.71,248.8-84.81V0Z" fill="currentColor"></path>
          </svg>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Todo lo que necesitas
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Una experiencia completa diseñada para jugadores y clubs de pádel
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feature) => (
              <div key={feature.id} className="group relative">
                <div className="relative bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 p-8 border border-gray-100 group-hover:scale-105 group-hover:border-green-200">
                  <div className={`w-20 h-20 rounded-2xl bg-gradient-to-r ${feature.color} flex items-center justify-center text-3xl mb-6 mx-auto shadow-lg`}>
                    {feature.icon}
                  </div>
                  <h3 className={`text-2xl font-bold text-center mb-4 ${feature.textColor}`}>
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 text-center mb-6 leading-relaxed">
                    {feature.description}
                  </p>
                  <div className="text-center">
                    <Link
                      to={feature.link}
                      className={`inline-flex items-center ${feature.buttonColor} text-white font-medium py-3 px-6 rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl`}
                    >
                      Explorar
                      <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Resto del código permanece igual... */}
      {/* Stats Section, CTA Section, Footer */}
    </div>
  )
}

export default Home