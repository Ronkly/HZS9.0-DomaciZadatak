import { useContext } from 'react'
import BasketContext from './BasketContext'

export function useBasket() {
  return useContext(BasketContext)
}
