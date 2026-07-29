import React, { useState, useEffect, useMemo } from "react";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import { useAuth } from "../context/AuthContext";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import UserDataService from "../services/user.service";
import PasswordInput from "./reusable/PasswordInput";
import "../scss/login-register.scss";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { authenticated, setAuthenticated, verify } = useAuth();

  const [values, setValues] = useState({ email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState(null);
  const [resending, setResending] = useState(false);

  const query = useMemo(
    () => new URLSearchParams(location.search),
    [location.search],
  );
  const isAccountCreated = query.get("accountCreated") === "true";

  // Redirige vers /lists si l'utilisateur est déjà connecté
  useEffect(() => {
    if (authenticated) {
      navigate("/lists", { replace: true });
    }
  }, [authenticated, navigate]);

  useEffect(() => {
    if (isAccountCreated) {
      toast.success("Compte créé avec succès, connectez-vous !", {
        position: "top-right",
      });
    }
  }, [isAccountCreated]);

  const generateError = (err) => toast.error(err, { position: "top-right" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!values.email || !values.password) {
      return generateError("Email et mot de passe requis");
    }
    setSubmitting(true);
    setUnverifiedEmail(null);
    try {
      const { data } = await UserDataService.login(values);
      if (data?.logged) {
        setAuthenticated(data.user);
        navigate("/lists", { replace: true });
        setTimeout(() => {
          verify?.();
        }, 0);
      } else if (data?.unverified) {
        setUnverifiedEmail(values.email);
        generateError(
          data?.errors?.verification || "Compte non vérifié, vérifiez votre boîte mail"
        );
      } else if (data?.errors) {
        const { email, password } = data.errors;
        if (email) generateError(email);
        if (password) generateError(password);
      } else {
        generateError("Identifiants invalides");
      }
    } catch (err) {
      if (err?.response?.data?.unverified) {
        setUnverifiedEmail(values.email);
        generateError(
          err.response.data?.errors?.verification ||
            "Compte non vérifié, vérifiez votre boîte mail"
        );
      } else if (
        (err?.response?.status === 401 || err?.response?.status === 403) &&
        err?.response?.data?.errors
      ) {
        const { email, password } = err.response.data.errors;
        if (email) generateError(email);
        else if (password) generateError(password);
        else generateError("Identifiants invalides");
      } else {
        console.error(err);
        generateError("Erreur réseau, réessayez");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!unverifiedEmail) return;
    setResending(true);
    try {
      await UserDataService.resendVerification({ email: unverifiedEmail });
      toast.success(
        "Si un compte existe et n'est pas vérifié, un email a été envoyé.",
        { position: "top-right" }
      );
    } catch (err) {
      console.error(err);
      generateError("Erreur réseau, réessayez");
    } finally {
      setResending(false);
    }
  };
  return (
    <div className="container ">
      <div className="row d-flex justify-content-center ">
        <div className="col-sm-12 col-md-8 col-lg-6 mt-3 form-container px-5 py-4 d-flex flex-column">
          <div className="img-container">
            <img src="./logo192.png" alt="" />
          </div>
          <h2 className="mt-4 mb-5 text-center">Se connecter</h2>
          <Form onSubmit={(e) => handleSubmit(e)}>
            <Form.Group controlId="email" className="mb-3">
              <Form.Label>
                Adresse email <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="email"
                placeholder="Ex: philippe@grues-passion.fr"
                name="email"
                autoComplete="email"
                values={values.email}
                onChange={(e) =>
                  setValues({ ...values, [e.target.name]: e.target.value })
                }
              />
            </Form.Group>
            <Form.Group controlId="password">
              <Form.Label>
                Mot de passe <span className="text-danger">*</span>
              </Form.Label>
              <PasswordInput
                controlId="password"
                placeholder="Mot de passe"
                name="password"
                autoComplete="current-password"
                value={values.password}
                onChange={(e) =>
                  setValues({ ...values, [e.target.name]: e.target.value })
                }
              />
            </Form.Group>
            <div className="d-grid gap-1">
              <Button variant="primary" type="submit" className="mt-4 mb-2">
                Se connecter
              </Button>
            </div>
          </Form>
          {unverifiedEmail && (
            <div className="d-grid gap-2 mt-2">
              <Button
                variant="outline-secondary"
                onClick={handleResendVerification}
                disabled={resending}
              >
                Renvoyer l'email de vérification
              </Button>
            </div>
          )}
          <Form.Text muted>
            <p className="text-center">
              <Link to="/forgot-password">Mot de passe oublié ?</Link>
            </p>
            <p className="mt-4 text-center">
              Pas encore de compte ? <Link to="/register">Inscrivez-vous.</Link>
            </p>
          </Form.Text>
        </div>
      </div>
      <ToastContainer />
    </div>
  );
}
