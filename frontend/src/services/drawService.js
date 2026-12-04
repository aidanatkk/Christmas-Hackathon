import { api } from './api'

export const getExclusions = id => api.get('/groups/' + id + '/exclusions')
export const addExclusion = (id, userId, excludedId) =>
  api.post('/groups/' + id + '/exclusions', { user_id: userId, excluded_user_id: excludedId })
export const removeExclusion = (id, exclusionId) => api.del('/groups/' + id + '/exclusions/' + exclusionId)
export const runDraw = id => api.post('/groups/' + id + '/draw')
export const getDrawStatus = id => api.get('/groups/' + id + '/draw-status')
export const getMyRecipient = id => api.get('/groups/' + id + '/my-recipient')
export const getReveal = id => api.get('/groups/' + id + '/reveal')
