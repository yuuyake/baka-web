import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ToastProvider } from "@/components/ui/use-toast";
import Home from "@/pages/Home";
import Search from "@/pages/Search";
import AnimeDetail from "@/pages/AnimeDetail";
import Player from "@/pages/Player";
import Watchlist from "@/pages/Watchlist";
import History from "@/pages/History";
import Settings from "@/pages/Settings";
import System from "@/pages/System";

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/anime/:provider/:aid" element={<AnimeDetail />} />
          <Route path="/player/:provider/:aid/:epId" element={<Player />} />
          <Route path="/watchlist" element={<Watchlist />} />
          <Route path="/history" element={<History />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/system" element={<System />} />
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
