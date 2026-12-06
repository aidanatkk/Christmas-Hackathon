import { api } from './api'

export const listGroups = () => api.get('/groups')
export const createGroup = body => api.post('/groups', body)
export const joinGroup = code => api.post('/groups/join', { invite_code: code })
export const getGroup = id => api.get('/groups/' + id)
export const updateGroup = (id, body) => api.patch('/groups/' + id, body)
export const leaveGroup = id => api.post('/groups/' + id + '/leave')
export const getMembers = id => api.get('/groups/' + id + '/members')
