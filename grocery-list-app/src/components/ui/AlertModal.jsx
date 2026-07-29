import React, { useState, useEffect } from "react";
import { Modal, Button, Form } from "react-bootstrap";

export default function AlertModal({
  show,
  title,
  message,
  confirmButtonText,
  variant = "primary",
  onClose,
  onConfirm,
  // Confirmation par saisie : si fourni, l'utilisateur doit taper exactement
  // ce texte pour activer le bouton de confirmation (actions irréversibles).
  requireText,
}) {
  const [confirmValue, setConfirmValue] = useState("");

  // Réinitialise le champ à chaque ouverture/fermeture
  useEffect(() => {
    if (!show) setConfirmValue("");
  }, [show]);

  const confirmDisabled = requireText ? confirmValue !== requireText : false;

  return (
    <Modal show={show} onHide={onClose}>
      <Modal.Header closeButton>
        <Modal.Title>
          <b>{title}</b>
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {message}
        {requireText && (
          <Form.Group className="mt-3" controlId="confirmText">
            <Form.Label className="text-small">
              Tapez <b>{requireText}</b> pour confirmer :
            </Form.Label>
            <Form.Control
              type="text"
              value={confirmValue}
              onChange={(e) => setConfirmValue(e.target.value)}
              placeholder={requireText}
              autoComplete="off"
            />
          </Form.Group>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button variant={`outline-${variant}`} onClick={onClose}>
          Annuler
        </Button>
        <Button variant={variant} onClick={onConfirm} disabled={confirmDisabled}>
          {confirmButtonText}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
