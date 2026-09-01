import React, { useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { ToastContainer } from "react-toastify";
// Bootstrap est fourni via la chaîne SCSS (src/scss/main.scss) pour permettre
// la personnalisation des variables. On n'importe donc PAS le CSS compilé ici
// (il écraserait les surcharges de thème).
import "react-toastify/dist/ReactToastify.css";

import { useAuth } from "./context/AuthContext";

import SiteNavbar from "./components/reusable/navbar.component";
import Products from "./components/products";
import AislesList from "./components/aisles";
import Lists from "./components/lists/Lists";
import List from "./components/list";
import Magasins from "./components/magasins/Magasins";
import Magasin from "./components/magasin";
import ListTest from "./components/listTest.component";
import Home from "./components/home.component";
import PrivateRoute from "./components/privateRoute.component";
import AdminRoute from "./components/adminRoute.component";
import Login from "./components/login.component";
import Register from "./components/register.component";
import ForgotPassword from "./components/forgot-password.component";
import ResetPassword from "./components/reset-password.component";
import VerifyEmail from "./components/verify-email.component";
import Account from "./components/account.component";
import Admin from "./components/admin.component";

// Routes publiques qui ne nécessitent pas d'attendre verify()
const PUBLIC_ROUTES = [
  "/",
  "/login",
  "/register",
  "/list-testing",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
];

export default function App() {
  const { loading, authenticated, verify, user } = useAuth();
  const location = useLocation();

  useEffect(() => {
    verify();
  }, [verify]);

  // Skip le loading pour les routes publiques (améliore l'UX si Render.com démarre lentement)
  const isPublicRoute = PUBLIC_ROUTES.some(route =>
    location.pathname === route || location.pathname.startsWith(route + "/")
  );

  if (loading && !isPublicRoute) {
    return <div className="p-4">Chargement…</div>;
  }

  return (
    <>
      <SiteNavbar />

      <Routes>
        <Route path={"/login/:accountCreated?"} element={<Login />} />
        <Route path={"/register"} element={<Register />} />
        <Route path={"/forgot-password"} element={<ForgotPassword />} />
        <Route path={"/reset-password"} element={<ResetPassword />} />
        <Route path={"/verify-email"} element={<VerifyEmail />} />
        <Route path={"/list-testing"} element={<ListTest />} />
        <Route path={"/"} element={<Home />} />

        <Route element={<PrivateRoute authenticated={authenticated} />}>
          <Route path={"/lists"} element={<Lists userId={user?._id} />} />
          <Route path={"/lists/:id"} element={<List userId={user?._id} />} />
          <Route path={"/magasins"} element={<Magasins userId={user?._id} />} />
          <Route path={"/aisles"} element={<AislesList userId={user?._id} />} />
          <Route path={"/products"} element={<Products userId={user?._id} />} />
          <Route
            path={"/magasin/:id"}
            element={<Magasin userId={user?._id} />}
          />
          <Route path={"/account"} element={<Account />} />
        </Route>

        <Route
          element={
            <AdminRoute authenticated={authenticated} isAdmin={user?.isAdmin} />
          }
        >
          <Route path={"/admin"} element={<Admin />} />
        </Route>
      </Routes>

      <ToastContainer limit={3} autoClose={2500} />
    </>
  );
}
