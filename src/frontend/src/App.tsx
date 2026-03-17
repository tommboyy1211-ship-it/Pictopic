import { Toaster } from "@/components/ui/sonner";
import VideoCallApp from "./components/VideoCallApp";

export default function App() {
  return (
    <>
      <VideoCallApp />
      <Toaster position="top-right" />
    </>
  );
}
