import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { Protected } from './components/ui'
import Landing from './pages/Landing'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import CreateGroup from './pages/CreateGroup'
import JoinGroup from './pages/JoinGroup'
import JoinLink from './pages/JoinLink'
import GroupPage from './pages/GroupPage'
import Wishlist from './pages/Wishlist'
import Match from './pages/Match'
import Chat from './pages/Chat'
import Settings from './pages/Settings'
import NotFound from './pages/NotFound'

import Wishlists, { RecipientWishlist } from './pages/Wishlists'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Auth mode="login" />} />
      <Route path="/register" element={<Auth mode="register" />} />
      <Route path="/join/:code" element={<JoinLink />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/groups" element={<Dashboard onlyGroups />} />
        <Route path="/groups/new" element={<CreateGroup />} />
        <Route path="/join" element={<JoinGroup />} />
        <Route path="/groups/:id" element={<GroupPage />} />
        <Route path="/groups/:id/wishlist" element={<Wishlist />} />
        <Route path="/groups/:id/match" element={<Match />} />
        <Route path="/groups/:id/chat" element={<Chat />} />
        <Route path="/groups/:id/reveal" element={<Match />} />
        <Route path="/wishlists" element={<Wishlists />} />
        <Route path="/groups/:id/recipient-wishlist" element={<RecipientWishlist />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="/home" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
