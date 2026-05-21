import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useUserStore } from "./store/userStore";
import { useRoomStore } from "./store/roomStore";
import { Landing } from "./pages/Landing";
import { CreateRoom } from "./pages/CreateRoom";
import { RoomView } from "./pages/RoomView";

function App() {
  const hydrateUser = useUserStore((s) => s.hydrate);
  const hydrateRoom = useRoomStore((s) => s.hydrate);

  useEffect(() => {
    hydrateUser();
    hydrateRoom();
  }, [hydrateUser, hydrateRoom]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/room/create" element={<CreateRoom />} />
        <Route path="/room/:code" element={<RoomView />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
