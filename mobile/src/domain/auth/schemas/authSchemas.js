// O formato dos formulários de login e de primeiro acesso. Só o formato: quem decide é a API. A senha
// forte é a mesma do @StrongPassword do backend e do web (frontend/src/domain/auth/schemas/passwordRule.js):
// no mínimo 8 caracteres, com letra maiúscula, minúscula, número e caractere especial
import { z } from "zod";

const MIN_PASSWORD_LENGTH = 8;

function isStrongPassword(value) {
  return (
    [...value].length >= MIN_PASSWORD_LENGTH &&
    /\p{Lu}/u.test(value) &&
    /\p{Ll}/u.test(value) &&
    /\p{N}/u.test(value) &&
    /[^\p{L}\p{N}\s]/u.test(value)
  );
}

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Informe o e-mail").email("E-mail inválido"),
  password: z.string().min(1, "Informe a senha"),
});

export const firstAccessSchema = z
  .object({
    newPassword: z
      .string()
      .refine(
        isStrongPassword,
        `A nova senha deve ter no mínimo ${MIN_PASSWORD_LENGTH} caracteres, com letra maiúscula, letra minúscula, número e caractere especial`
      ),
    confirmation: z.string(),
  })
  .refine((values) => values.newPassword === values.confirmation, {
    message: "As senhas não conferem",
    path: ["confirmation"],
  });
