const DEFAULT_API_BASE_URL = '/api'

export function getCheckoutReturnUrls(origin = window.location.origin) {
  const appOrigin = new URL(origin).origin

  return {
    success_url:
      `${appOrigin}/?payment=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appOrigin}/?payment=cancelled`,
  }
}

export async function createCheckoutSession({
  token,
  apiBaseUrl = DEFAULT_API_BASE_URL,
  successUrl,
  cancelUrl,
}) {
  if (!token) {
    throw new Error('Authentication token is required')
  }

  const returnUrls = getCheckoutReturnUrls()
  const response = await fetch(
    `${apiBaseUrl.replace(/\/+$/, '')}/payment/create-checkout-session`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        success_url: successUrl || returnUrls.success_url,
        cancel_url: cancelUrl || returnUrls.cancel_url,
      }),
    }
  )

  let result
  try {
    result = await response.json()
  } catch {
    throw new Error('Payment service returned an invalid response')
  }

  if (!response.ok) {
    throw new Error(result.error || 'Could not create checkout session')
  }

  if (typeof result.checkout_url !== 'string' || !result.checkout_url) {
    throw new Error('Payment service did not return a checkout URL')
  }

  return result
}

export async function redirectToStripeCheckout(options) {
  const result = await createCheckoutSession(options)
  const checkoutUrl = new URL(result.checkout_url)

  if (checkoutUrl.protocol !== 'https:') {
    throw new Error('Stripe checkout URL must use HTTPS')
  }

  window.location.assign(checkoutUrl.href)
}

export function getCheckoutReturnInfo(search = window.location.search) {
  const params = new URLSearchParams(search)
  const payment = params.get('payment')

  if (payment === 'success') {
    return {
      status: 'success_redirect',
      sessionId: params.get('session_id'),
    }
  }

  if (payment === 'cancelled') {
    return {
      status: 'cancelled',
      sessionId: null,
    }
  }

  return null
}
