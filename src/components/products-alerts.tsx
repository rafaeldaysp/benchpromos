'use client'

import { gql, useSuspenseQuery } from '@apollo/client'

import {
  type Cashback,
  type Category,
  type Coupon,
  type Discount,
  type Product,
} from '@/types'
import { ProductAlertCard } from './product-alert-card'

const GET_PRODUCTS_ALERTS = gql`
  query GetProductsAlerts {
    userAlerts {
      subscribedProducts {
        price
        product {
          id
          name
          slug
          imageUrl
          category {
            slug
          }
          deals {
            price
            availability
            coupon {
              discount
              maximumDiscount
              availability
            }
            cashback {
              value
            }
            discounts {
              id
              discount
              label
              description
            }
            saleId
          }
        }
      }
    }
  }
`
interface ProductsAlertsProps {
  token?: string
}
export function ProductsAlerts({ token }: ProductsAlertsProps) {
  const { data } = useSuspenseQuery<{
    userAlerts: {
      subscribedProducts: {
        price: number
        product: Pick<Product, 'id' | 'imageUrl' | 'slug' | 'name'> & {
          category: Pick<Category, 'slug'>
          deals: {
            price: number
            availability: boolean
            coupon: Coupon
            cashback: Cashback
            discounts: Discount[]
          }[]
        }
      }[]
    }
  }>(GET_PRODUCTS_ALERTS, {
    context: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  })
  const productsAlerts = data?.userAlerts?.subscribedProducts ?? []
  return (
    <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2 ">
      {productsAlerts.map((productAlert) => (
        <ProductAlertCard
          key={productAlert.product.id}
          product={productAlert.product}
          subscribedPrice={productAlert.price}
        />
      ))}
    </div>
  )
}
