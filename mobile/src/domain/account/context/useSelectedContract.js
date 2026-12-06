import { useContext } from "react";
import { SelectedContractContext } from "./SelectedContractContext";

export function useSelectedContract() {
  const context = useContext(SelectedContractContext);
  if (!context) {
    throw new Error("useSelectedContract precisa estar dentro do SelectedContractProvider.");
  }
  return context;
}
