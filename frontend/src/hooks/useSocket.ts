import { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { useAuth } from "./useAuth";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:3001";

let globalSocket: Socket | null = null;
let globalToken: string | null = null;

export function useSocket(projectId?: string) {
  const { token } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(globalSocket);

  useEffect(() => {
    if (!token) {
      if (globalSocket) {
        globalSocket.disconnect();
        globalSocket = null;
        globalToken = null;
        setSocket(null);
      }
      return;
    }

    if (!globalSocket || globalToken !== token) {
      globalSocket?.disconnect();
      globalToken = token;
      globalSocket = io(SOCKET_URL, {
        auth: { token },
        reconnection: true,
      });
    }

    setSocket(globalSocket);

    const joinRoom = () => {
      if (projectId && globalSocket?.connected) {
        globalSocket.emit("join:project", projectId);
      }
    };

    if (projectId) {
      if (globalSocket.connected) {
        globalSocket.emit("join:project", projectId);
      }
      globalSocket.on("connect", joinRoom);
    }

    return () => {
      if (projectId) {
        globalSocket?.off("connect", joinRoom);
        globalSocket?.emit("leave:project", projectId);
      }
    };
  }, [projectId, token]);

  return socket;
}
