import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CheckCheck,
  Copy,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Signal,
  Video,
  VideoOff,
  Wifi,
  WifiOff,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

// PeerJS is loaded via CDN script tag
declare const Peer: any;

type CallStatus = "idle" | "calling" | "connected" | "incoming";

export default function VideoCallApp() {
  const [myId, setMyId] = useState<string>("");
  const [remoteId, setRemoteId] = useState("");
  const [status, setStatus] = useState<CallStatus>("idle");
  const [isCopied, setIsCopied] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [peerReady, setPeerReady] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  const peerRef = useRef<any>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const currentCallRef = useRef<any>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  const handleCallEnded = useCallback(() => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
    setStatus("idle");
    currentCallRef.current = null;
    toast.info("Call ended.");
  }, []);

  // Init local camera
  const initMedia = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      setHasPermission(true);
    } catch {
      setHasPermission(false);
      toast.error(
        "Camera/microphone access denied. Please check your browser permissions.",
      );
    }
  }, []);

  // Init PeerJS
  useEffect(() => {
    initMedia();

    // Wait for PeerJS to load from CDN
    const initPeer = () => {
      if (typeof Peer === "undefined") {
        setTimeout(initPeer, 200);
        return;
      }
      const peer = new Peer();
      peerRef.current = peer;

      peer.on("open", (id: string) => {
        setMyId(id);
        setPeerReady(true);
      });

      peer.on("call", (call: any) => {
        setStatus("incoming");
        if (localStreamRef.current) {
          call.answer(localStreamRef.current);
        }
        currentCallRef.current = call;

        call.on("stream", (remoteStream: MediaStream) => {
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = remoteStream;
          }
          setStatus("connected");
          toast.success("Connected!");
        });

        call.on("close", () => {
          handleCallEnded();
        });

        call.on("error", () => {
          handleCallEnded();
          toast.error("Call error occurred.");
        });
      });

      peer.on("error", (err: any) => {
        toast.error(`Connection error: ${err.type}`);
        setPeerReady(false);
      });
    };

    initPeer();

    return () => {
      if (peerRef.current) {
        peerRef.current.destroy();
      }
      if (localStreamRef.current) {
        for (const t of localStreamRef.current.getTracks()) {
          t.stop();
        }
      }
    };
  }, [initMedia, handleCallEnded]);

  const connectToPeer = useCallback(() => {
    if (!remoteId.trim()) {
      toast.error("Please enter your friend's Peer ID.");
      return;
    }
    if (!localStreamRef.current) {
      toast.error("Camera not ready yet.");
      return;
    }
    if (!peerRef.current) return;

    setStatus("calling");
    const call = peerRef.current.call(remoteId.trim(), localStreamRef.current);
    currentCallRef.current = call;

    call.on("stream", (remoteStream: MediaStream) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
      }
      setStatus("connected");
      toast.success("Connected!");
    });

    call.on("close", () => {
      handleCallEnded();
    });

    call.on("error", () => {
      handleCallEnded();
      toast.error("Could not connect to peer. Check the ID and try again.");
    });
  }, [remoteId, handleCallEnded]);

  const endCall = useCallback(() => {
    if (currentCallRef.current) {
      currentCallRef.current.close();
    }
    handleCallEnded();
  }, [handleCallEnded]);

  const copyId = useCallback(async () => {
    if (!myId) return;
    await navigator.clipboard.writeText(myId);
    setIsCopied(true);
    toast.success("Peer ID copied!");
    setTimeout(() => setIsCopied(false), 2000);
  }, [myId]);

  const toggleMute = useCallback(() => {
    if (!localStreamRef.current) return;
    for (const t of localStreamRef.current.getAudioTracks()) {
      t.enabled = isMuted;
    }
    setIsMuted((m) => !m);
  }, [isMuted]);

  const toggleVideo = useCallback(() => {
    if (!localStreamRef.current) return;
    for (const t of localStreamRef.current.getVideoTracks()) {
      t.enabled = isVideoOff;
    }
    setIsVideoOff((v) => !v);
  }, [isVideoOff]);

  const statusConfig = {
    idle: {
      label: "Ready",
      color: "bg-muted-foreground",
      dot: "status-dot-idle",
    },
    calling: {
      label: "Calling...",
      color: "bg-yellow-400",
      dot: "status-dot-calling",
    },
    connected: {
      label: "Live",
      color: "bg-primary",
      dot: "status-dot-connected",
    },
    incoming: {
      label: "Incoming...",
      color: "bg-yellow-400",
      dot: "status-dot-calling",
    },
  };

  const currentStatus = statusConfig[status];

  return (
    <div className="noise-bg min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="relative z-10 border-b border-border/50 backdrop-blur-sm bg-card/40">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
              <Signal className="w-4 h-4 text-primary" />
            </div>
            <h1 className="text-lg font-bold tracking-tight">
              Global Video Call
            </h1>
          </div>

          <div
            data-ocid="videocall.status"
            className="flex items-center gap-2 text-sm"
          >
            <span
              className={`w-2 h-2 rounded-full ${currentStatus.color} ${currentStatus.dot}`}
            />
            <span className="text-muted-foreground">{currentStatus.label}</span>
            {peerReady ? (
              <Wifi className="w-3.5 h-3.5 text-primary" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-muted-foreground" />
            )}
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 flex-1 flex flex-col max-w-6xl w-full mx-auto px-4 py-6 gap-6">
        {/* Controls Panel */}
        <motion.section
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="bg-card/60 backdrop-blur-md border border-border/60 rounded-2xl p-4 shadow-lg"
        >
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            {/* My ID */}
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground mb-1.5 font-medium uppercase tracking-widest">
                Your Peer ID
              </p>
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-muted/50 border border-border rounded-lg px-3 py-2 font-mono text-sm text-foreground truncate">
                  <span data-ocid="videocall.my_id">
                    {myId || (
                      <span className="text-muted-foreground animate-pulse">
                        Generating...
                      </span>
                    )}
                  </span>
                </div>
                <Button
                  data-ocid="videocall.copy_button"
                  variant="outline"
                  size="sm"
                  onClick={copyId}
                  disabled={!myId}
                  className="shrink-0 border-border/60 hover:bg-primary/10 hover:border-primary/40 hover:text-primary transition-colors"
                >
                  {isCopied ? (
                    <CheckCheck className="w-4 h-4 text-primary" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>

            <div className="hidden sm:block w-px h-12 bg-border/50" />

            {/* Friend's ID + call */}
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground mb-1.5 font-medium uppercase tracking-widest">
                Friend&apos;s Peer ID
              </p>
              <div className="flex items-center gap-2">
                <Input
                  data-ocid="videocall.remote_id.input"
                  placeholder="Paste their ID here..."
                  value={remoteId}
                  onChange={(e) => setRemoteId(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && status === "idle") connectToPeer();
                  }}
                  disabled={status !== "idle"}
                  className="font-mono text-sm bg-muted/50 border-border/60 focus:border-primary/60 focus:ring-primary/30"
                />
                {status === "idle" || status === "calling" ? (
                  <Button
                    data-ocid="videocall.call_button"
                    onClick={connectToPeer}
                    disabled={status === "calling" || !peerReady}
                    className="shrink-0 bg-primary text-primary-foreground hover:bg-primary/80 transition-colors shadow-lg shadow-primary/20"
                  >
                    <PhoneCall className="w-4 h-4 mr-1.5" />
                    {status === "calling" ? "Calling..." : "Call"}
                  </Button>
                ) : (
                  <Button
                    data-ocid="videocall.end_call_button"
                    onClick={endCall}
                    variant="destructive"
                    className="shrink-0 shadow-lg shadow-destructive/20"
                  >
                    <PhoneOff className="w-4 h-4 mr-1.5" />
                    End
                  </Button>
                )}
              </div>
            </div>
          </div>
        </motion.section>

        {/* Video Grid */}
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-[minmax(280px,1fr)_minmax(280px,1fr)] gap-4 auto-rows-[minmax(240px,1fr)]">
          {/* Local Video */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className={`relative rounded-2xl overflow-hidden bg-card border border-border/50 ${
              status === "connected" ? "video-connected" : ""
            }`}
          >
            <video
              data-ocid="videocall.local_video"
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className={`w-full h-full object-cover transition-opacity duration-300 ${
                isVideoOff ? "opacity-0" : "opacity-100"
              }`}
            >
              <track kind="captions" />
            </video>

            <AnimatePresence>
              {isVideoOff && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex items-center justify-center bg-card"
                >
                  <div className="text-center">
                    <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-3 flex items-center justify-center">
                      <VideoOff className="w-7 h-7 text-muted-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground">Camera off</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {hasPermission === false && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex items-center justify-center bg-card"
                >
                  <div className="text-center px-4">
                    <div className="w-16 h-16 rounded-full bg-destructive/10 mx-auto mb-3 flex items-center justify-center">
                      <VideoOff className="w-7 h-7 text-destructive" />
                    </div>
                    <p className="text-sm text-destructive font-medium">
                      Camera access denied
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Check browser permissions
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Bottom controls */}
            <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/70 to-transparent">
              <div className="flex items-center justify-between">
                <Badge
                  variant="secondary"
                  className="text-xs bg-black/40 backdrop-blur-sm border-white/10 text-white/80"
                >
                  You
                </Badge>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={toggleMute}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                      isMuted
                        ? "bg-destructive/80 text-white"
                        : "bg-black/40 backdrop-blur-sm text-white/80 hover:bg-black/60"
                    }`}
                  >
                    {isMuted ? (
                      <MicOff className="w-3.5 h-3.5" />
                    ) : (
                      <Mic className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={toggleVideo}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                      isVideoOff
                        ? "bg-destructive/80 text-white"
                        : "bg-black/40 backdrop-blur-sm text-white/80 hover:bg-black/60"
                    }`}
                  >
                    {isVideoOff ? (
                      <VideoOff className="w-3.5 h-3.5" />
                    ) : (
                      <Video className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Remote Video */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.2 }}
            className={`relative rounded-2xl overflow-hidden bg-card border border-border/50 ${
              status === "connected" ? "video-connected" : ""
            }`}
          >
            <video
              data-ocid="videocall.remote_video"
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            >
              <track kind="captions" />
            </video>

            <AnimatePresence>
              {status !== "connected" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col items-center justify-center bg-card gap-4"
                >
                  {status === "calling" || status === "incoming" ? (
                    <>
                      <motion.div
                        animate={{ scale: [1, 1.1, 1] }}
                        transition={{
                          duration: 1.2,
                          repeat: Number.POSITIVE_INFINITY,
                        }}
                        className="w-20 h-20 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center"
                      >
                        <PhoneCall className="w-8 h-8 text-primary" />
                      </motion.div>
                      <p className="text-muted-foreground text-sm font-medium">
                        {status === "calling"
                          ? "Calling..."
                          : "Incoming call..."}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="w-20 h-20 rounded-full bg-muted/50 border border-border flex items-center justify-center">
                        <Video className="w-8 h-8 text-muted-foreground" />
                      </div>
                      <div className="text-center px-6">
                        <p className="text-foreground font-medium text-sm mb-1">
                          No remote feed
                        </p>
                        <p className="text-muted-foreground text-xs leading-relaxed">
                          Enter a friend&apos;s Peer ID above and press Call
                        </p>
                      </div>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/70 to-transparent">
              <div className="flex items-center justify-between">
                <Badge
                  variant="secondary"
                  className="text-xs bg-black/40 backdrop-blur-sm border-white/10 text-white/80"
                >
                  {status === "connected" ? "Remote" : "Waiting..."}
                </Badge>
                {status === "connected" && (
                  <Button
                    data-ocid="videocall.end_call_button"
                    size="sm"
                    variant="destructive"
                    onClick={endCall}
                    className="h-7 text-xs px-2.5 shadow-lg"
                  >
                    <PhoneOff className="w-3 h-3 mr-1" />
                    End Call
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        </div>

        {/* How to use */}
        <AnimatePresence>
          {status === "idle" && peerReady && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.3 }}
              className="bg-muted/30 border border-border/40 rounded-xl p-4"
            >
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest mb-3">
                How it works
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm text-muted-foreground">
                <div className="flex gap-2.5 items-start">
                  <span className="text-primary font-bold shrink-0">01</span>
                  <span>Share your Peer ID with a friend</span>
                </div>
                <div className="flex gap-2.5 items-start">
                  <span className="text-primary font-bold shrink-0">02</span>
                  <span>Enter their Peer ID in the field above</span>
                </div>
                <div className="flex gap-2.5 items-start">
                  <span className="text-primary font-bold shrink-0">03</span>
                  <span>Press Call — connection is peer-to-peer</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border/30 py-4">
        <p className="text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()}. Built with ♥ using{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
            target="_blank"
            rel="noreferrer"
            className="text-primary hover:underline"
          >
            caffeine.ai
          </a>
        </p>
      </footer>
    </div>
  );
}
