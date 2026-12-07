import { Navigate } from 'react-router'
import { useBasket } from '../useBasket'

function AdminRoute({ children }) {
  const { session } = useBasket()
  return session?.user?.admin ? children : <Navigate to="/prijava" replace />
}

export default AdminRoute
