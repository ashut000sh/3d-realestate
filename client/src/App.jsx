// The only place screens are wired to URLs. To add a screen:
// 1) add its path to constants/routes.js  2) create pages/<Name>/<Name>.jsx  3) add a <Route> here.
// Big screens are imported with lazy() so their code (Leaflet maps, three.js, Socket.IO)
// only downloads when someone opens them. The first page opens fast.
import { Suspense, lazy } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { ROLES } from "@realestate/shared";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import Loader from "./components/Loader.jsx";
import RequireAuth from "./components/RequireAuth.jsx";
import { ROUTES } from "./constants/routes.js";
import { useTrail } from "./hooks/useGoBack.js";
import DashboardLayout from "./layouts/DashboardLayout.jsx";
import MainLayout from "./layouts/MainLayout.jsx";
import Splash from "./pages/Splash/Splash.jsx";
import Onboarding from "./pages/Onboarding/Onboarding.jsx";
import Signup from "./pages/Signup/Signup.jsx";
import Login from "./pages/Login/Login.jsx";
import Otp from "./pages/Otp/Otp.jsx";
import ForgotPassword from "./pages/ForgotPassword/ForgotPassword.jsx";
import Home from "./pages/Home/Home.jsx";
import NotFound from "./pages/NotFound/NotFound.jsx";

const Search = lazy(() => import("./pages/Search/Search.jsx"));
const Listing = lazy(() => import("./pages/Listing/Listing.jsx"));
const Tour = lazy(() => import("./pages/Tour/Tour.jsx"));
const Compare = lazy(() => import("./pages/Compare/Compare.jsx"));
const Mortgage = lazy(() => import("./pages/Mortgage/Mortgage.jsx"));
const Booking = lazy(() => import("./pages/Booking/Booking.jsx"));
const Chat = lazy(() => import("./pages/Chat/Chat.jsx"));
const Saved = lazy(() => import("./pages/Saved/Saved.jsx"));
const MyBookings = lazy(() => import("./pages/MyBookings/MyBookings.jsx"));
const MyListings = lazy(() => import("./pages/MyListings/MyListings.jsx"));
const ScanRequest = lazy(() => import("./pages/ScanRequest/ScanRequest.jsx"));
const PaymentReturn = lazy(() => import("./pages/PaymentReturn/PaymentReturn.jsx"));
const StillAvailable = lazy(() => import("./pages/StillAvailable/StillAvailable.jsx"));
const Account = lazy(() => import("./pages/Account/Account.jsx"));
const About = lazy(() => import("./pages/About/About.jsx"));
const Help = lazy(() => import("./pages/Help/Help.jsx"));
const Contact = lazy(() => import("./pages/Contact/Contact.jsx"));
const Privacy = lazy(() => import("./pages/Privacy/Privacy.jsx"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard/AdminDashboard.jsx"));

export default function App() {
  const { pathname } = useLocation();
  useTrail();
  return (
    // A crash on one page shows a friendly message; a new page starts fresh
    <ErrorBoundary key={pathname}>
      <Suspense fallback={<Loader fullScreen />}>
        <Routes>
          {/* Full-screen pages, no navbar */}
          <Route path={ROUTES.SPLASH} element={<Splash />} />
          <Route path={ROUTES.ONBOARDING} element={<Onboarding />} />
          <Route path={ROUTES.SIGNUP} element={<Signup />} />
          <Route path={ROUTES.LOGIN} element={<Login />} />
          <Route path={ROUTES.OTP} element={<Otp />} />
          <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPassword />} />
          <Route path={ROUTES.TOUR} element={<Tour />} />

          {/* Pages that show the navbar */}
          <Route element={<MainLayout />}>
            <Route path={ROUTES.HOME} element={<Home />} />
            <Route path={ROUTES.SEARCH} element={<Search />} />
            <Route path={ROUTES.LISTING} element={<Listing />} />
            <Route path={ROUTES.COMPARE} element={<Compare />} />
            <Route path={ROUTES.MORTGAGE} element={<Mortgage />} />
            <Route path={ROUTES.BOOKING} element={<Booking />} />
            <Route path={ROUTES.STILL_AVAILABLE} element={<StillAvailable />} />
            <Route path={ROUTES.ABOUT} element={<About />} />
            <Route path={ROUTES.HELP} element={<Help />} />
            <Route path={ROUTES.CONTACT} element={<Contact />} />
            <Route path={ROUTES.PRIVACY} element={<Privacy />} />
            <Route
              path={ROUTES.CHAT}
              element={
                <RequireAuth>
                  <Chat />
                </RequireAuth>
              }
            />
            <Route
              path={ROUTES.PAYMENT_RETURN}
              element={
                <RequireAuth>
                  <PaymentReturn />
                </RequireAuth>
              }
            />

            {/* The user's own pages, with a navigation beside them */}
            <Route
              element={
                <RequireAuth>
                  <DashboardLayout />
                </RequireAuth>
              }
            >
              <Route path={ROUTES.MY_BOOKINGS} element={<MyBookings />} />
              <Route path={ROUTES.SAVED} element={<Saved />} />
              <Route path={ROUTES.ACCOUNT} element={<Account />} />
            </Route>
            <Route
              element={
                <RequireAuth role={ROLES.SELLER}>
                  <DashboardLayout />
                </RequireAuth>
              }
            >
              <Route path={ROUTES.MY_LISTINGS} element={<MyListings />} />
              <Route path={ROUTES.SCAN_REQUEST} element={<ScanRequest />} />
            </Route>
            <Route
              element={
                <RequireAuth role={ROLES.ADMIN}>
                  <DashboardLayout />
                </RequireAuth>
              }
            >
              <Route path={ROUTES.ADMIN} element={<AdminDashboard />} />
            </Route>

            <Route path={ROUTES.NOT_FOUND} element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
