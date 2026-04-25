import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppLayout } from "@/components/layout/app-layout";
import { ImageGenerationPage } from "@/pages/image-generation";
import { VideoGenerationPage } from "@/pages/video-generation";
import { HistoryPage } from "@/pages/history";
import { SettingsPage } from "@/pages/settings";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<ImageGenerationPage />} />
          <Route path="/video" element={<VideoGenerationPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
