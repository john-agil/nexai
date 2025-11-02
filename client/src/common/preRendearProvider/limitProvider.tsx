import { useEffect } from "react";
import socket from "../../socket/socketInstance";
import { getToken } from "../../utils/Session";
import { updateSessionLimit } from "../../utils/limitSession";
import { limitStore } from "../../zustand/limitStore";
import { useUserStore } from "../../zustand/userDetailsStore";

const RealTimeUserDataProvider = () => {
  const userData = useUserStore((state) => state.userData);
  const email = userData?.email;
  const token = getToken();
  const setLimitData = limitStore((state) => state.setUserData);

  useEffect(() => {
    if (!token) return;
    socket.emit("join-topic-rooms", email);
    socket.on("userUpdated", (payload) => {
      console.log("🔁 Real-time update received:", payload);
      setLimitData(payload);
      updateSessionLimit(payload);
    });

    return () => {
      socket.off("userUpdated");
    };
  }, [token]);

  return null;
};

export default RealTimeUserDataProvider;
