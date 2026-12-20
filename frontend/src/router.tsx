import { createBrowserRouter } from "react-router";
import { PublicOnly, RequireAuth } from "./auth/RouteGuards";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import RegisterPage from "./pages/RegisterPage";

export const router = createBrowserRouter([
  {
    element: <RequireAuth />,
    children: [{ path: "/", element: <HomePage /> }],
  },
  {
    element: <PublicOnly />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
]);
