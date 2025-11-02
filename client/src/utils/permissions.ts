import { toast } from "react-toastify";

export const checkPermission = (action: string = "perform this action") => {   
  toast.error(`Not permitted to ${action}`);
  return false; // not allowed
};