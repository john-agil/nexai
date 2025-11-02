import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ChatBotProvider } from "./context/ChatBotContext";
import AppRouter from "./routes/AppRouter";
import { ToastContainer } from "react-toastify";
import UserDataProvider from "./common/preRendearProvider/userDetails";
import PackageDataProvider from "./common/preRendearProvider/packageData";
import RealTimeLimitData from "./common/preRendearProvider/limitProvider";
import { GoogleOAuthProvider } from "@react-oauth/google";

const App = () => {
  return (
    <GoogleOAuthProvider clientId="920603061838-2e00pmcdgb9poi9nhc77hrqo9qacspop.apps.googleusercontent.com">
      <BrowserRouter>
        <ChatBotProvider>
          <AuthProvider>
            <AppRouter />
            <UserDataProvider />
            <PackageDataProvider />
            <RealTimeLimitData />
            <ToastContainer position="top-right" autoClose={3000} />
          </AuthProvider>
        </ChatBotProvider>
      </BrowserRouter>
    </GoogleOAuthProvider>
  );
};

export default App;
