import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/shared/components/Button";
import { PageHeader } from "@/shared/components/PageHeader";
import { useTourActions } from "@/shared/tour/useTourActions";
import { showError } from "@/shared/utils/alert";
import {
  useActivateUser,
  useCreateUser,
  useDeactivateUser,
  useUpdateUser,
  useUsers,
} from "../api/useUsers";
import { UserFilters } from "../components/UserFilters";
import { UserTable } from "../components/UserTable";
import { UserFormModal } from "../components/UserFormModal";
import { UserDetailsModal } from "../components/UserDetailsModal";
import { filterUsers } from "../filterUsers";
import styles from "./UserPage.module.css";

const INITIAL_STATE = {
  search: "",
  role: "ALL",
  status: "ACTIVE",
  selectedUserId: null,
  form: null,
};

export function UserPage() {
  const [search, setSearch] = useState(INITIAL_STATE.search);
  const [role, setRole] = useState(INITIAL_STATE.role);
  const [status, setStatus] = useState(INITIAL_STATE.status);
  const [selectedUserId, setSelectedUserId] = useState(INITIAL_STATE.selectedUserId);
  // null = fechado; { user: null } = cadastro; { user } = edição
  const [form, setForm] = useState(INITIAL_STATE.form);

  const { data: users = [], isLoading, isError } = useUsers();
  const createUserMutation = useCreateUser();
  const updateUserMutation = useUpdateUser();
  const deactivateUserMutation = useDeactivateUser();
  const activateUserMutation = useActivateUser();

  const visibleUsers = filterUsers(users, { search, role, status });
  // Lido da lista: depois de inativar ou reativar, o modal mostra o estado novo
  const selectedUser = users.find((user) => user.id === selectedUserId) ?? null;
  const isSubmitting = createUserMutation.isPending || updateUserMutation.isPending;
  const isTogglingStatus = deactivateUserMutation.isPending || activateUserMutation.isPending;

  function showState(state) {
    setSearch(state.search);
    setRole(state.role);
    setStatus(state.status);
    setSelectedUserId(state.selectedUserId);
    setForm(state.form);
  }

  useTourActions("users", {
    captureState: () => ({ search, role, status, selectedUserId, form }),
    restoreState: showState,
    preparations: {
      cleanScreen: () => showState(INITIAL_STATE),
    },
  });

  function openEdit(user) {
    setSelectedUserId(null);
    setForm({ user });
  }

  function handleSave(payload, { applyApiErrors }) {
    const options = {
      onSuccess: () => setForm(null),
      onError: (error) => {
        applyApiErrors?.(error);
        showError(error.message);
      },
    };

    if (form?.user) {
      updateUserMutation.mutate({ id: form.user.id, data: payload }, options);
    } else {
      createUserMutation.mutate(payload, options);
    }
  }

  function handleToggleStatus(user) {
    const mutation = user.active ? deactivateUserMutation : activateUserMutation;
    mutation.mutate(user.id, { onError: (error) => showError(error.message) });
  }

  return (
    <div className={styles.pageContainer}>
      <PageHeader
        className={styles.pageHeader}
        title="Usuários"
        description="Gerencie os acessos ao sistema: e-mail, senha e perfil."
        action={
          <Button onClick={() => setForm({ user: null })} data-tour="user-new">
            <Plus size={18} /> Novo usuário
          </Button>
        }
      />

      <UserFilters
        search={search}
        onSearchChange={setSearch}
        role={role}
        onRoleChange={setRole}
        status={status}
        onStatusChange={setStatus}
      />

      <UserTable
        users={visibleUsers}
        isLoading={isLoading}
        isError={isError}
        hasRecords={users.length > 0}
        selectedUserId={selectedUserId}
        onViewDetails={(user) => setSelectedUserId(user.id)}
      />

      <UserDetailsModal
        user={selectedUser}
        isTogglingStatus={isTogglingStatus}
        onEdit={openEdit}
        onToggleStatus={handleToggleStatus}
        onClose={() => setSelectedUserId(null)}
      />

      {form && (
        <UserFormModal
          user={form.user}
          isSubmitting={isSubmitting}
          onSubmit={handleSave}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}
