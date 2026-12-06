// O login do paciente. A senha provisória (o acesso recém-criado pela clínica) leva ao primeiro
// acesso; o login de alguém da equipe é recusado (a equipe usa o sistema web)
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { StyleSheet, Text } from "react-native";
import { Button } from "@/shared/components/Button";
import { PasswordField } from "@/shared/components/PasswordField";
import { TextField } from "@/shared/components/TextField";
import { colors, fontSize } from "@/shared/theme/theme";
import { useLogin } from "../api/useAuthMutations";
import { AuthLayout } from "../components/AuthLayout";
import { useSession } from "../context/useSession";
import { isPatientSession } from "../roles";
import { loginSchema } from "../schemas/authSchemas";

const STAFF_MESSAGE = "Este app é para os pacientes da clínica. A equipe usa o sistema web.";

export function LoginScreen() {
  const router = useRouter();
  const { signIn, startFirstAccess } = useSession();
  const { mutate: login, isPending } = useLogin();
  const [errorMessage, setErrorMessage] = useState(null);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });

  function onSubmit(credentials) {
    setErrorMessage(null);
    login(credentials, {
      onSuccess: (session) => {
        if (!isPatientSession(session)) {
          setErrorMessage(STAFF_MESSAGE);
          return;
        }
        signIn(session);
      },
      onError: (error) => {
        if (error.response?.data?.firstAccessRequired === true) {
          startFirstAccess({ email: credentials.email, provisionalPassword: credentials.password });
          router.push("/first-access");
          return;
        }
        setErrorMessage(error.message);
      },
    });
  }

  return (
    <AuthLayout title="Que bom ter você aqui">
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextField
              label="E-mail"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.email?.message}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="username"
            />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <PasswordField
              label="Senha"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.password?.message}
              autoComplete="password"
              textContentType="password"
              onSubmitEditing={handleSubmit(onSubmit)}
            />
          )}
        />
        {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
        <Button label="Entrar" onPress={handleSubmit(onSubmit)} isLoading={isPending} shape="pill" />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  error: { fontSize: fontSize.small, color: colors.danger },
});
