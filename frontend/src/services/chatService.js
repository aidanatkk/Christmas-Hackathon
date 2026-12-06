import { api } from './api'

export const getChats = id => api.get('/groups/' + id + '/chats')
export const getMessages = (id, chatId) => api.get('/groups/' + id + '/chats/' + chatId + '/messages')
export const sendMessage = (id, chatId, content) =>
  api.post('/groups/' + id + '/chats/' + chatId + '/messages', { content })
