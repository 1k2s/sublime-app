// O contrato acompanhado no app, o mesmo nas abas, na lista de pagamentos e no detalhe: começa no
// vigente e muda pela aba Contratos. As opções são os contratos da conta (vigentes e encerrados, como a
// API devolve) e, se houver, os avulsos
import { createContext, useMemo, useState } from "react";
import { useMyAccount } from "../api/accountApi";
import { contractTitle, getContractStatus } from "../display/accountLabels";

export const SelectedContractContext = createContext(null);

export const SINGLE_SESSION_KEY = "single";

function optionsOf(account) {
  if (!account) return [];
  const contracts = account.contracts.map((contract) => ({
    key: `contract-${contract.contractId}`,
    kind: "contract",
    contractId: contract.contractId,
    contract,
    label: `${contractTitle(contract.planName, contract.amendmentNumber)} · ${getContractStatus(contract.contractStatus).label.toLowerCase()}`,
  }));
  const single = account.singleSession
    ? [{ key: SINGLE_SESSION_KEY, kind: "single", contractId: null, singleSession: account.singleSession, label: "Avulsos" }]
    : [];
  return [...contracts, ...single];
}

// Sem escolha (ou a escolhida sumiu da conta): o vigente; sem vigente, o primeiro
function defaultOption(options) {
  return options.find((option) => option.contract?.contractStatus === "CURRENT") ?? options[0] ?? null;
}

export function SelectedContractProvider({ children }) {
  const accountQuery = useMyAccount();
  const [chosenKey, setChosenKey] = useState(null);

  const value = useMemo(() => {
    const options = optionsOf(accountQuery.data);
    const selected = options.find((option) => option.key === chosenKey) ?? defaultOption(options);
    return { accountQuery, options, selected, select: setChosenKey };
  }, [accountQuery, chosenKey]);

  return <SelectedContractContext.Provider value={value}>{children}</SelectedContractContext.Provider>;
}
