// A confirmação ao sair do sistema (o botão do menu). Vai para o body por portal: o menu tem
// overflow e transform, que prenderiam o modal dentro dele
import { createPortal } from "react-dom";
import { LogOut } from "lucide-react";
import { Button } from "@/shared/components/Button";
import { Modal } from "@/shared/components/Modal";
import styles from "./SignOutDialog.module.css";

export function SignOutDialog({ onConfirm, onCancel }) {
  return createPortal(
    <Modal
      icon={LogOut}
      title="Sair do sistema?"
      onClose={onCancel}
      footer={
        <div className={styles.actions}>
          <Button variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            Sair
          </Button>
        </div>
      }
    >
      <p className={styles.text}>Para entrar de novo, use o seu e-mail e a sua senha.</p>
    </Modal>,
    document.body
  );
}
