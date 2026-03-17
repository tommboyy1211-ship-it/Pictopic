# Global Video Call

## Current State
New project. No existing code.

## Requested Changes (Diff)

### Add
- PeerJS-based peer-to-peer video call app
- Display user's own Peer ID on load
- Input field to enter a friend's Peer ID
- "Call" button to initiate a call
- Auto-accept incoming calls
- Video grid showing local video (muted) and remote video streams
- Camera and microphone access via getUserMedia

### Modify
N/A

### Remove
N/A

## Implementation Plan
- Install peerjs npm package in frontend
- Create a single-page React app with PeerJS logic
- Show local video feed on load
- Show user's generated Peer ID
- Allow calling another peer by entering their ID
- Display remote video when call connects
- Auto-answer incoming calls
