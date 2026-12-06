const BASE = '/api'

export async function apiFetch(path, { method = 'GET', body, token } = {}) {
  let response
  try {
    response = await fetch(BASE + path, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Backend nije dostupan. Proveri da li je Flask pokrenut.')
  }
  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }
  if (!response.ok) {
    if (data?.error) throw new Error(data.error)
    if (response.status === 404) {
      throw new Error('Backend ruta nije dostupna (404). Pokreni Flask ili proveri Vite proxy.')
    }
    throw new Error(`Greška servera (${response.status})`)
  }
  return data
}

export async function syncBasket(token, entries) {
  const current = await apiFetch('/basket', { token })
  const serverIds = current.items.map((item) => item.item_id)
  const localIds = entries.map((item) => item.item_id)
  for (const id of serverIds.filter((id) => !localIds.includes(id))) {
    await apiFetch('/basket/remove', { method: 'DELETE', token, body: { item_id: id } })
  }
  for (const item of entries.filter((entry) => !serverIds.includes(entry.item_id))) {
    await apiFetch('/basket/add', { method: 'POST', token, body: { item_id: item.item_id } })
  }
}