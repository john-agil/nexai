import axios from "axios";

const axiosInstance = axios.create({
  baseURL: "https://nexaibackendv01.mernsolution.com/v02",
  headers: {
    "Content-Type": "application/json",
  },
});

export default axiosInstance;
