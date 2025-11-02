import { useEffect } from "react";
import axiosInstance from "../../utils/baseUrl";
import { getToken } from "../../utils/Session";
import { updateSessionUser } from "../../utils/userSession";
import { useUserStore } from "../../zustand/userDetailsStore";

const UserDataProvider = () => {
  const token = getToken();

  const setUserData = useUserStore((state) => state.setUserData);

  useEffect(() => {
    if (!token) return;

    const headers = { headers: { token } };

    axiosInstance
      .get("/getUserDetails", headers)
      .then((res) => {
        const data = res.data.data;
        setUserData(data);
        updateSessionUser(data);
      })
      .catch((err) => {
        console.error("❌ Failed to fetch user data:", err);
      });
  }, []);

  return null;
};

export default UserDataProvider;
