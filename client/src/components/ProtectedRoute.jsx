import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'
import { PageSpinner } from './Spinner.jsx'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const { t } = useLanguage()
  const location = useLocation()

  if (loading) return <PageSpinner label={t('common.loading')} />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return children
}
