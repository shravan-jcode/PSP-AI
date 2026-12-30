import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useGetMeQuery } from "./authApi";
import { setUser, clearUser } from "./authSlice";

// Restores the logged-in user from the JWT cookie on first load / refresh.
// Nothing renders until we know whether there is a session, otherwise the
// protected routes would bounce a logged-in user to /login on every refresh.
export default function AuthLoader({ children }) {
  const dispatch = useDispatch();
  const initialized = useSelector((state) => state.auth.initialized);
  const { data, isSuccess, isError } = useGetMeQuery();

  useEffect(() => {
    if (isSuccess && data?.user) {
      dispatch(setUser(data.user));
    } else if (isError || (isSuccess && !data?.user)) {
      dispatch(clearUser());
    }
  }, [isSuccess, isError, data, dispatch]);

  if (!initialized) return null;

  return children;
}
