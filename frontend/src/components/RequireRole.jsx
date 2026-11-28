import { Navigate } from "react-router-dom";

const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
};

const dashboardForRole = (role) => {
  if (role === "admin") return "/admin-dashboard";
  if (role === "student") return "/student-dashboard";
  if (role === "parent") return "/parent-dashboard";
  return "/login";
};

const RequireRole = ({ role, children }) => {
  const token = localStorage.getItem("token");
  const user = getUser();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (role && user.role !== role) {
    return <Navigate to={dashboardForRole(user.role)} replace />;
  }

  return children;
};

export default RequireRole;
