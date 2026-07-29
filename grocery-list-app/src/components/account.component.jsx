import React, { useState } from "react";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import { useNavigate } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import { FaRegTrashAlt } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import UserDataService from "../services/user.service";
import PasswordInput from "./reusable/PasswordInput";
import PasswordRules from "./reusable/PasswordRules";
import extractPasswordError from "../utils/extractPasswordError";
import "../scss/login-register.scss";

export default function Account() {
  const navigate = useNavigate();
  const { user, logoutLocal } = useAuth();

  const [values, setValues] = useState({
    currentPassword: "",
    newPassword: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);

  const generateError = (err) => toast.error(err, { position: "top-right" });

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!values.currentPassword || !values.newPassword) {
      return generateError("Veuillez remplir les deux champs");
    }
    setSubmitting(true);
    try {
      const { data } = await UserDataService.changePassword(values);
      if (data?.changed) {
        toast.success("Mot de passe changé avec succès", {
          position: "top-right",
        });
        setValues({ currentPassword: "", newPassword: "" });
      } else {
        const passwordError = extractPasswordError(data?.errors);
        const currentPasswordError = Array.isArray(data?.errors)
          ? null
          : data?.errors?.currentPassword;
        if (passwordError) generateError(passwordError);
        else if (currentPasswordError) generateError(currentPasswordError);
        else generateError("Une erreur est survenue, réessayez");
      }
    } catch (err) {
      const errors = err?.response?.data?.errors;
      if (errors) {
        const passwordError = extractPasswordError(errors);
        const currentPasswordError = Array.isArray(errors)
          ? null
          : errors.currentPassword;
        if (passwordError) generateError(passwordError);
        else if (currentPasswordError) generateError(currentPasswordError);
        else generateError("Une erreur est survenue, réessayez");
      } else {
        console.error(err);
        generateError("Erreur réseau, réessayez");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== "SUPPRIMER") return;
    setDeleting(true);
    try {
      await UserDataService.deleteMyAccount();
      logoutLocal();
      navigate("/login", { replace: true });
    } catch (err) {
      console.error(err);
      generateError("Erreur lors de la suppression du compte, réessayez");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="container">
      <div className="row d-flex justify-content-center">
        <div className="col-sm-12 col-md-8 col-lg-6 mt-3 form-container px-4 px-md-5 py-4 d-flex flex-column">
          <h2 className="mb-1">Mon compte</h2>
          {user?.username && (
            <p className="account-username mb-4">{user.username}</p>
          )}

          <Form onSubmit={handleChangePassword}>
            <div className="section-title">Changer de mot de passe</div>
            <Form.Group controlId="currentPassword" className="mb-3">
              <Form.Label>
                Mot de passe actuel <span className="text-danger">*</span>
              </Form.Label>
              <PasswordInput
                controlId="currentPassword"
                placeholder="Mot de passe actuel"
                name="currentPassword"
                autoComplete="current-password"
                value={values.currentPassword}
                onChange={(e) =>
                  setValues({ ...values, [e.target.name]: e.target.value })
                }
              />
            </Form.Group>
            <Form.Group controlId="newPassword">
              <Form.Label>
                Nouveau mot de passe <span className="text-danger">*</span>
              </Form.Label>
              <PasswordInput
                controlId="newPassword"
                placeholder="Nouveau mot de passe"
                name="newPassword"
                autoComplete="new-password"
                value={values.newPassword}
                onChange={(e) =>
                  setValues({ ...values, [e.target.name]: e.target.value })
                }
              />
              <PasswordRules password={values.newPassword} />
            </Form.Group>
            <div className="d-grid gap-2">
              <Button
                variant="primary"
                type="submit"
                className="mt-3 mb-2"
                disabled={submitting}
              >
                Mettre à jour le mot de passe
              </Button>
            </div>
          </Form>

          <hr className="my-4" />

          <div className="danger-zone">
            <h4>Supprimer mon compte</h4>
            <p>
              Cette action est définitive. Vos listes, produits, rayons et
              magasins seront supprimés. Pour confirmer, tapez{" "}
              <b>SUPPRIMER</b> ci-dessous.
            </p>
            <Form.Control
              type="text"
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder="SUPPRIMER"
              autoComplete="off"
              aria-label="Tapez SUPPRIMER pour confirmer"
            />
            <Button
              variant="outline-danger"
              onClick={handleDeleteAccount}
              disabled={deleting || deleteConfirm !== "SUPPRIMER"}
            >
              <FaRegTrashAlt className="me-2" />
              Supprimer mon compte
            </Button>
          </div>
        </div>
      </div>

      <ToastContainer />
    </div>
  );
}
