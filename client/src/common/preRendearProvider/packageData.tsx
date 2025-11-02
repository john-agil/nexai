
import { useEffect } from "react";
import axiosInstance from "../../utils/baseUrl.ts";
import { getToken } from "../../utils/Session.ts";
import { packageValue } from "../../utils/packageSession.ts";
import { packageStore } from "../../zustand/packageStore.ts";

const PackageDataProvider = () => {
  const setPackageData = packageStore((state) => state.packageData);
  const token = getToken();
  useEffect(() => {
    if (!token) return;

    const headers = { headers: { token } };
    const fetchPackageLimit = async () => {
      try {
        const res = await axiosInstance.get("/totalLimit", headers);
        const data = res.data.data;
        setPackageData(data);
        packageValue(data);
      } catch (error) {
        console.error("❌ Failed to fetch package limit:", error);
      }
    };

    fetchPackageLimit();
  }, [token]);

  return null;
};

export default PackageDataProvider;
