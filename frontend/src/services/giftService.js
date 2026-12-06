import { api } from './api'

export const getGiftStatus = id => api.get('/groups/' + id + '/gift-status')
export const markPurchased = id => api.patch('/groups/' + id + '/gift-status/purchased')
export const markReceived = id => api.patch('/groups/' + id + '/gift-status/received')
export const getProgress = id => api.get('/groups/' + id + '/progress')
