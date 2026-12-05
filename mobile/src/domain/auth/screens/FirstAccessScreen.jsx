// O primeiro acesso: o paciente troca a senha provisória (criada pela clínica) pela dele. O e-mail e
// a provisória vêm do login, na memória da sessão; sem eles (o app reaberto nesta tela), volta ao login
import { zodResolver } from "@hookform/resolvers/zod";
import { Redirect } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { StyleSheet, Text } from "react-native";
import { Button } from "@/shared/components/Button";
import { PasswordField } from "@/shared/components/PasswordField";
import { colors, fontSize } from "@/shared/theme/theme";
import { useFirstAccess } from "../api/useAuthMutations";
import { AuthLayout } from "../components/AuthLayout";
import { useSession } from "../context/useSession";
import { firstAccessSchema } from "../schemas/authSchemas";

export function FirstAccessScreen() {
  const { signIn, pendingFirstAccess } = useSession();
  const { mutate: completeFirstAccess, isPending } = useFirstAccess();
  const [errorMessage, setErrorMessage] = useState(null);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(firstAccessSchema), defaultValues: { newPassword: "", confirmation: "" } });

  if (!pendingFirstAccess) {
    return <Redirect href="/login" />;
  }

  function onSubmit({ newPassword }) {
    setErrorMessage(null);
    completeFirstAccess(
      { ...pendingFirstAccess, newPassword },
      {
        onSuccess: signIn,
        onError: (error) => setErrorMessage(error.message),
      }
    );
  }

  return (
    <AuthLayout title="Defina a sua senha" subtitle={pendingFirstAccess.email}>
        <Text style={styles.text}>
          Este é o seu primeiro acesso. Crie uma senha com pelo menos 8 caracteres, letras maiúsculas e minúsculas,
          um número e um caractere especial.
        </Text>
        <Controller
          control={control}
          name="newPassword"
          render={({ field: { onChange, onBlur, value } }) => (
            <PasswordField
              label="Nova senha"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.newPassword?.message}
              textContentType="newPassword"
            />
          )}
        />
        <Controller
          control={control}
          name="confirmation"
          render={({ field: { onChange, onBlur, value } }) => (
            <PasswordField
              label="Confirme a nova senha"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.confirmation?.message}
              textContentType="newPassword"
              onSubmitEditing={handleSubmit(onSubmit)}
            />
          )}
        />
        {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
        <Button label="Salvar e entrar" onPress={handleSubmit(onSubmit)} isLoading={isPending} shape="pill" />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSize.small, color: colors.text, lineHeight: 20 },
  error: { fontSize: fontSize.small, color: colors.danger },
});
