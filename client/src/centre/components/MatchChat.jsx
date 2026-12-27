// The fan chat of one Match Centre match. Every match has its own room, so messages never mix.
import { useState } from 'react';
import { Login } from '../../components/Account.jsx';
import Chat from '../../components/Chat.jsx';
import Floating from '../../components/Floating.jsx';
import { useAccount } from '../../lib/account.js';
import { useChatRoom } from '../../lib/useChatRoom.js';

export default function MatchChat({ id, title }) {
  const room = useChatRoom(id); const { user, logIn, logOut } = useAccount(); const [open, setOpen] = useState(false);
  return (
    <>
      <Chat m={room} matchId={id} title={title} user={user} needLogin={() => setOpen(true)} onLogOut={logOut} />
      <Floating onReaction={room.onReaction} />
      <Login open={open} onClose={() => setOpen(false)} onUser={logIn} />
    </>);
}
