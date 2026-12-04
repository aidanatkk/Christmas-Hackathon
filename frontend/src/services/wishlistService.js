import { api } from './api'

export const getWishlist = id => api.get('/groups/' + id + '/wishlist')
export const updateWishlist = (id, body) => api.patch('/groups/' + id + '/wishlist', body)
export const addItem = (id, item) => api.post('/groups/' + id + '/wishlist/items', item)
export const updateItem = (id, itemId, item) => api.patch('/groups/' + id + '/wishlist/items/' + itemId, item)
export const deleteItem = (id, itemId) => api.del('/groups/' + id + '/wishlist/items/' + itemId)
export const getRecipientWishlist = id => api.get('/groups/' + id + '/recipient-wishlist')
