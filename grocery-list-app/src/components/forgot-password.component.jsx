import React, { useState } from "react";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import { Link } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import UserDataService from "../services/user.service";
import "../scss/login-register.scss";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const generateError = (err) => toast.error(err, { position: "top-right" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      return generateError("Email requis");
    }
    setSubmitting(true);
    try {
      await UserDataService.forgotPassword({ email });
      setSent(true);
      toast.success(
        "Si un compte existe avec cet email, un lien de réinitialisation a été envoyé.",
        { position: "top-right" }
      );
    } catch (err) {
      console.error(err);
      generateError("Erreur réseau, réessayez");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container ">
      <div className="row d-flex justify-content-center ">
        <div className="col-sm-12 col-md-8 col-lg-6 mt-3 form-container px-4 px-md-5 py-4 d-flex flex-column">
          <h2 className="mt-2 mb-1 text-center">Mot de passe oublié</h2>
          <p className="form-subtitle text-center mb-4">
            On vous envoie un lien de réinitialisation
          </p>
          {sent ? (
            <p className="text-center mb-0">
              Si un compte existe avec cet email, un email contenant un lien de
              réinitialisation a été envoyé.
            </p>
          ) : (
            <>
              <Form onSubmit={handleSubmit}>
                <Form.Group controlId="email" className="mb-3">
                  <Form.Label>Email</Form.Label>
                  <Form.Control
                    type="email"
                    placeholder="vous@exemple.com"
                    name="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </Form.Group>
                <div className="d-grid gap-2">
                  <Button
                    variant="primary"
                    type="submit"
                    className="mt-3 mb-2"
                    disabled={submitting}
                  >
                    Envoyer le lien de réinitialisation
                  </Button>
                </div>
              </Form>
              <div className="auth-links">
                <Link to="/login">Retour à la connexion</Link>
              </div>
            </>
          )}
        </div>
      </div>
      <ToastContainer />
    </div>
  );
}
