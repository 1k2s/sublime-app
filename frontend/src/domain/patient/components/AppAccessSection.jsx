// O acesso do paciente ao app, no detalhe do paciente: a situação ("Liberado" ou "Sem acesso") e o
// "Criar acesso", com a senha provisória. Quem decide é a API: a tela só evita o clique que daria
// erro (sem e-mail ou inativo). Ver "Acesso ao app" em Patient, no domain-model
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Info, Smartphone } from "lucide-react";
import { Badge } from "@/shared/components/Badge";
import { Button } from "@/shared/components/Button";
import { FormField } from "@/shared/components/FormField";
import { PasswordInput } from "@/shared/components/PasswordInput";
import { applyApiFieldErrors } from "@/shared/http/apiFieldErrors";
import { appAccessSchema } from "../schemas/appAccessSchema";
import styles from "./AppAccessSection.module.css";

// O motivo de não poder criar o acesso; nulo = pode
function blockedReason(patient) {
  if (!patient.active) return "Reative o paciente para criar o acesso.";
  if (!patient.email) return "Cadastre um e-mail para criar o acesso.";
  return null;
}

// onGrant(password, { applyApiErrors, onSuccess }): a page chama a API
export function AppAccessSection({ patient, isSubmitting = false, onGrant }) {
  const [isCreating, setIsCreating] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(appAccessSchema), defaultValues: { password: "" } });

  const reason = blockedReason(patient);

  function close() {
    reset();
    setIsCreating(false);
  }

  function submit(values) {
    onGrant?.(values.password, {
      applyApiErrors: (error) => applyApiFieldErrors(error, setError),
      onSuccess: close,
    });
  }

  return (
    <>
      <div className={styles.row}>
        <span className={styles.status}>
          <Smartphone size={16} className={styles.icon} aria-hidden />
          {patient.appAccess ? (
            <>
              <Badge variant="active">Liberado</Badge>
              <span className={styles.detail}>Login: {patient.email}</span>
            </>
          ) : (
            <Badge variant="neutral">Sem acesso</Badge>
          )}
        </span>

        {!patient.appAccess && onGrant && !isCreating && (
          <span className={styles.action}>
            {reason && <span className={styles.reason}>{reason}</span>}
            <Button variant="secondary" onClick={() => setIsCreating(true)} disabled={Boolean(reason)}>
              Criar acesso
            </Button>
          </span>
        )}
      </div>

      {isCreating && (
        <form className={styles.box} onSubmit={handleSubmit(submit)} noValidate>
          <div className={styles.info}>
            <Info size={18} className={styles.infoIcon} aria-hidden />
            <span>
              O login é o e-mail do cadastro (<strong>{patient.email}</strong>). No primeiro acesso pelo app, o
              paciente troca a senha provisória por uma senha pessoal.
            </span>
          </div>

          <FormField label="Senha provisória" htmlFor="appAccessPassword" error={errors.password?.message}>
            <PasswordInput
              id="appAccessPassword"
              autoComplete="new-password"
              placeholder="8+ caracteres, maiúscula, minúscula, número e especial"
              invalid={Boolean(errors.password)}
              {...register("password")}
            />
          </FormField>

          <div className={styles.actions}>
            <Button variant="outline" onClick={close} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button type="submit" loading={isSubmitting}>
              Criar acesso
            </Button>
          </div>
        </form>
      )}
    </>
  );
}
