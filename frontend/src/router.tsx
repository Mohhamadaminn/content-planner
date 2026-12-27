import { createBrowserRouter } from "react-router";
import { PublicOnly, RequireAuth } from "./auth/RouteGuards";
import AppLayout from "./layout/AppLayout";
import BoardPage from "./pages/BoardPage";
import CalendarPage from "./pages/CalendarPage";
import CategoriesPage from "./categories/CategoriesPage";
import DashboardPage from "./pages/DashboardPage";
import IdeasPage from "./ideas/IdeasPage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import OnboardingPage from "./pages/OnboardingPage";
import RegisterPage from "./pages/RegisterPage";
import ProfilePage from "./pages/ProfilePage";
import SettingsPage from "./pages/SettingsPage";

export const router = createBrowserRouter([
  {
    element: <RequireAuth />,
    children: [
      { path: "/onboarding", element: <OnboardingPage /> },
      {
        element: <AppLayout />,
        children: [
          { path: "/", element: <DashboardPage /> },
          { path: "/board", element: <BoardPage />, handle: { nav: "rail" } },
          { path: "/ideas", element: <IdeasPage /> },
          { path: "/calendar", element: <CalendarPage /> },
          { path: "/profile", element: <ProfilePage /> },
          { path: "/settings", element: <SettingsPage /> },
          { path: "/categories", element: <CategoriesPage /> },
        ],
      },
    ],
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
