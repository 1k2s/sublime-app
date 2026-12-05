import { useMutation } from "@tanstack/react-query";
import { completeFirstAccess, login } from "./authApi";

export function useLogin() {
  return useMutation({ mutationFn: login });
}

export function useFirstAccess() {
  return useMutation({ mutationFn: completeFirstAccess });
}
