import React, { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { dashboardApi } from '../api/dashboardApi'
import { bookingsApi } from '../api/bookingsApi'
import { courtsApi } from '../api/courtsApi'
import StatCard from '../components/StatCard'
import BookingCard from '../components/BookingCard'
import CourtCard from '../components/CourtCard'
import SubscriptionManagement from '../components/SubscriptionManagement'
import QuickActions from '../components/QuickActions'
import { Link } from 'react-router-dom'

const Dashboard = () => {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('overview')
  const [stats, setStats] = useState(null)
  const [revenueData, setRevenueData] = useState([])
  const [activities, setActivities] = useState([])
  const [myBookings, setMyBookings] = useState([])
  const [myCourts, setMyCourts] = useState([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('month')

  useEffect(() => {
    fetchDashboardData()
  }, [period])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      const [statsResponse, activitiesResponse, revenueResponse] = await Promise.all([
        dashboardApi.getStats(period),
        dashboardApi.getActivities(),
        user.role !== 'user' ? dashboardApi.getRevenueChart() : Promise.resolve({ data: { revenueChart: [] } })
      ])
      
      setStats(statsResponse.data.data.stats)
      setActivities(activitiesResponse.data.data.activities)
      setRevenueData(revenueResponse.data.data.revenueChart || [])
      
      if (user.role === 'user') {
        const bookingsResponse = await bookingsApi.getMyBookings({ limit: 5 })
        setMyBookings(bookingsResponse.data.data.bookings)
      } else if (user.role === 'owner') {
        const [bookingsResponse, courtsResponse] = await Promise.all([
          bookingsApi.getCourtBookings({ limit: 5 }),
          courtsApi.getMyCourts()
        ])
        setMyBookings(bookingsResponse.data.data.bookings)
        setMyCourts(courtsResponse.data.data.courts)
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStatusUpdate = async (bookingId, newStatus) => {
    try {
      if (user.role === 'user') {
        await bookingsApi.cancel(bookingId)
      } else {
        await bookingsApi.updateStatus(bookingId, { status: newStatus })
      }
      fetchDashboardData()
    } catch (error) {
      console.error('Error updating booking status:', error)
    }
  }

  const renderAdminOverview = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Usuarios"
          value={stats?.totalUsers || 0}
          change={stats?.userGrowth}
          icon={<UsersIcon />}
          color="blue"
        />
        <StatCard
          title="Canchas Activas"
          value={stats?.totalCourts || 0}
          change={stats?.newCourts}
          icon={<CourtIcon />}
          color="green"
        />
        <StatCard
          title="Reservas Totales"
          value={stats?.totalBookings || 0}
          icon={<BookingIcon />}
          color="purple"
        />
        <StatCard
          title="Ingresos Totales"
          value={`$${stats?.totalRevenue?.toLocaleString() || 0}`}
          icon={<RevenueIcon />}
          color="yellow"
        />
      </div>

      <QuickActions />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="text-lg font-semibold mb-4">Ingresos Mensuales</h3>
          <div className="h-64">
            {revenueData.length > 0 ? (
              <div className="space-y-4">
                {revenueData.map((item, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">{item.month}</span>
                    <div className="flex items-center space-x-4">
                      <span className="text-sm font-medium">${item.revenue}</span>
                      <div className="w-32 bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-green-600 h-2 rounded-full"
                          style={{ width: `${(item.revenue / Math.max(...revenueData.map(r => r.revenue))) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-500">
                No hay datos de ingresos
              </div>
            )}
          </div>
        </div>

        <div className="card p-6">
          <h3 className="text-lg font-semibold mb-4">Actividades Recientes</h3>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {activities.map((activity, index) => (
              <div key={index} className="flex items-start space-x-3 pb-3 border-b border-gray-200 last:border-b-0">
                <div className={`w-2 h-2 mt-2 rounded-full ${
                  activity.type === 'booking' ? 'bg-blue-500' :
                  activity.type === 'user' ? 'bg-green-500' : 'bg-purple-500'
                }`}/>
                <div className="flex-1">
                  <p className="text-sm text-gray-900">{activity.message}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(activity.timestamp).toLocaleDateString('es-ES', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )

  const renderOwnerOverview = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Mis Canchas"
          value={stats?.totalCourts || 0}
          icon={<CourtIcon />}
          color="blue"
        />
        <StatCard
          title="Reservas Totales"
          value={stats?.totalBookings || 0}
          icon={<BookingIcon />}
          color="purple"
        />
        <StatCard
          title="Ingresos Mensuales"
          value={`$${stats?.monthlyRevenue?.toLocaleString() || 0}`}
          icon={<RevenueIcon />}
          color="green"
        />
        <StatCard
          title="Reservas Pendientes"
          value={stats?.pendingBookings || 0}
          icon={<PendingIcon />}
          color="yellow"
        />
      </div>

      <QuickActions />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="text-lg font-semibold mb-4">Canchas Más Populares</h3>
          <div className="space-y-3">
            {stats?.popularCourts?.map((court, index) => (
              <div key={index} className="flex justify-between items-center py-2 border-b border-gray-200 last:border-b-0">
                <span className="font-medium">{court.courtName}</span>
                <div className="text-sm text-gray-600">
                  {court.bookings} reservas · ${court.revenue}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6">
          <h3 className="text-lg font-semibold mb-4">Reservas Recientes</h3>
          <div className="space-y-3">
            {myBookings.slice(0, 5).map(booking => (
              <BookingCard
                key={booking._id}
                booking={booking}
                showUser={true}
                onStatusUpdate={handleStatusUpdate}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )

  const renderUserOverview = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Reservas Totales"
          value={stats?.totalBookings || 0}
          icon={<BookingIcon />}
          color="blue"
        />
        <StatCard
          title="Próximas Reservas"
          value={stats?.upcomingBookings || 0}
          icon={<UpcomingIcon />}
          color="green"
        />
        <StatCard
          title="Total Gastado"
          value={`$${stats?.totalSpent?.toLocaleString() || 0}`}
          icon={<RevenueIcon />}
          color="purple"
        />
        <StatCard
          title="Cancha Favorita"
          value={stats?.favoriteCourt?.courtName || 'Ninguna'}
          icon={<FavoriteIcon />}
          color="yellow"
        />
      </div>

      <QuickActions />

      <div className="card p-6">
        <h3 className="text-lg font-semibold mb-4">Tus Próximas Reservas</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {myBookings.filter(b => b.status === 'pending' || b.status === 'confirmed').map(booking => (
            <BookingCard
              key={booking._id}
              booking={booking}
              onStatusUpdate={handleStatusUpdate}
            />
          ))}
        </div>
        {myBookings.filter(b => b.status === 'pending' || b.status === 'confirmed').length === 0 && (
          <p className="text-gray-500 text-center py-4">No tienes reservas próximas</p>
        )}
      </div>
    </div>
  )

  const renderTabContent = () => {
    if (loading) {
      return <div className="card p-8 animate-pulse">Cargando...</div>
    }

    switch (activeTab) {
      case 'overview':
        if (user.role === 'admin') return renderAdminOverview()
        if (user.role === 'owner') return renderOwnerOverview()
        return renderUserOverview()

      case 'bookings':
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-900">Tus Reservas</h2>
            <div className="grid grid-cols-1 gap-4">
              {myBookings.map(booking => (
                <BookingCard
                  key={booking._id}
                  booking={booking}
                  onStatusUpdate={handleStatusUpdate}
                />
              ))}
            </div>
          </div>
        )

      case 'courts':
        return (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">Mis Canchas</h2>
              <button className="btn-primary">
                Agregar Cancha
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {myCourts.map(court => (
                <CourtCard key={court._id} court={court}/>
              ))}
            </div>
          </div>
        )

      case 'subscription':
        return user.role === 'owner' ? (
          <SubscriptionManagement />
        ) : (
          <div className="card p-8 text-center">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">
              Gestión de Suscripción
            </h3>
            <p className="text-gray-600 mb-6">
              Esta función está disponible solo para dueños de canchas.
            </p>
            <Link to="/pricing" className="btn-primary">
              Ver Planes
            </Link>
          </div>
        )

      case 'profile':
        return (
          <div className="card p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Mi Perfil</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-semibold mb-4">Información Personal</h3>
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-gray-600">Nombre</label>
                    <p className="text-gray-900">{user?.name}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Email</label>
                    <p className="text-gray-900">{user?.email}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Teléfono</label>
                    <p className="text-gray-900">{user?.phone || 'No especificado'}</p>
                  </div>
                </div>
              </div>
              
              {user.role === 'owner' && user.businessName && (
                <div>
                  <h3 className="text-lg font-semibold mb-4">Información del Negocio</h3>
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium text-gray-600">Nombre del Negocio</label>
                      <p className="text-gray-900">{user.businessName}</p>
                    </div>
                    {user.taxId && (
                      <div>
                        <label className="text-sm font-medium text-gray-600">CUIT</label>
                        <p className="text-gray-900">{user.taxId}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Dashboard {user.role === 'admin' ? 'Administrador' : user.role === 'owner' ? 'Dueño' : 'Personal'}
          </h1>
          <p className="text-gray-600 mt-2">
            Bienvenido de vuelta, {user.name}
          </p>
        </div>

        <div className="card mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8">
              {['overview', 'bookings', 'profile'].map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab
                      ? 'border-primary text-primary'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {tab === 'overview' && 'Resumen'}
                  {tab === 'bookings' && 'Reservas'}
                  {tab === 'profile' && 'Perfil'}
                </button>
              ))}
              
              {user.role === 'owner' && (
                <button
                  onClick={() => setActiveTab('subscription')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === 'subscription'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Suscripción
                </button>
              )}
              
              {user.role === 'owner' && (
                <button
                  onClick={() => setActiveTab('courts')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === 'courts'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Mis Canchas
                </button>
              )}
            </nav>
          </div>

          {activeTab === 'overview' && (
            <div className="px-6 py-4 border-b border-gray-200">
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="input-field w-auto"
              >
                <option value="day">Hoy</option>
                <option value="week">Esta Semana</option>
                <option value="month">Este Mes</option>
                <option value="year">Este Año</option>
              </select>
            </div>
          )}

          <div className="p-6">
            {renderTabContent()}
          </div>
        </div>
      </div>
    </div>
  )
}

// Iconos para las StatCards
const UsersIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"/>
  </svg>
)

const CourtIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
  </svg>
)

const BookingIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
  </svg>
)

const RevenueIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"/>
  </svg>
)

const PendingIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
  </svg>
)

const UpcomingIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
  </svg>
)

const FavoriteIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
  </svg>
)

export default Dashboard