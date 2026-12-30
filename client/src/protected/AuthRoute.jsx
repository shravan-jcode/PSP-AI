import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";

// For pages that need any logged-in user (e.g. the profile page)
const AuthRoute = () => {
  const { user, isAuthenticated } = useSelector((state) => state.auth);

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

export default AuthRoute;
