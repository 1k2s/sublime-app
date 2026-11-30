// Orquestrador do formulário de paciente em 3 etapas com prévia lateral
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AddressStep } from "@/domain/patient/components/wizard/AddressStep";
import { ConfirmationStep } from "@/domain/patient/components/wizard/ConfirmationStep";
import { PatientPreviewCard } from "@/domain/patient/components/wizard/PatientPreviewCard";
import { PersonalDataStep } from "@/domain/patient/components/wizard/PersonalDataStep";
import { fullPatientSchema, toPatientPayload } from "@/domain/patient/schemas/patientSchema";
import { useProviders } from "@/domain/provider/api/useProviders";
import { Card } from "@/shared/components/Card";
import { Stepper } from "@/shared/components/Stepper";
import { applyApiFieldErrors } from "@/shared/http/apiFieldErrors";
import { useTourActions } from "@/shared/tour/useTourActions";
import { formatDate } from "@/shared/utils/date";
import { maskCep, maskCpf, maskPhone } from "@/shared/utils/masks";
import styles from "@/domain/patient/components/wizard/PatientWizard.module.css";

const STEPS = [
  { number: 1, title: "Dados pessoais", description: "Identificação do paciente" },
  { number: 2, title: "Endereço", description: "Onde o paciente mora" },
  { number: 3, title: "Confirmação", description: "Revise e salve" },
];

const STEP_1_FIELDS = new Set(["name", "cpf", "birthDate", "phone", "email", "referringProviderId"]);
const STEP_2_FIELDS = new Set(["cep", "street", "numberHouse", "complement", "city"]);

// Mapeia nomes de campos do ProblemDetail (ex: "address.cep") para os campos do formulário
function normalizeApiFieldName(apiField) {
  if (apiField.startsWith("address.")) {
    return apiField.slice("address.".length);
  }
  return apiField;
}

function toFormValues(patient) {
  return {
    name: patient?.name ?? "",
    cpf: patient?.cpf ? maskCpf(patient.cpf) : "",
    birthDate: patient?.birthDate ? formatDate(patient.birthDate) : "",
    phone: patient?.phone ? maskPhone(patient.phone) : "",
    email: patient?.email ?? "",
    referringProviderId: patient?.referringProviderId ? String(patient.referringProviderId) : "",
    cep: patient?.address?.cep ? maskCep(patient.address.cep) : "",
    street: patient?.address?.street ?? "",
    numberHouse: patient?.address?.numberHouse ?? "",
    complement: patient?.address?.complement ?? "",
    city: patient?.address?.city ?? "",
    addressRequired: Boolean(patient?.address),
  };
}

export function PatientWizard({
  initialData = null,
  isSubmitting = false,
  onCancel,
  onSubmit,
}) {
  const [currentStep, setCurrentStep] = useState(1);
  const isEditing = Boolean(initialData?.id);
  const active = isEditing ? Boolean(initialData.active) : true;

  const { data: allProviders = [] } = useProviders();

  // Permite atribuir prestador ativo ou manter o prestador atual mesmo que tenha sido inativado
  const availableProviders = allProviders.filter(
    (provider) => provider.active || provider.id === initialData?.referringProviderId
  );

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    trigger,
    getValues,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(fullPatientSchema),
    mode: "onBlur",
    defaultValues: toFormValues(initialData),
  });

  const formValues = useWatch({ control });

  const selectedProvider = availableProviders.find(
    (p) => String(p.id) === String(formValues.referringProviderId)
  );
  const referringProviderName =
    selectedProvider?.name ??
    (String(initialData?.referringProviderId ?? "") === String(formValues.referringProviderId ?? "")
      ? initialData?.referringProviderName
      : null);

  async function handleNextFromStep1() {
    const isValid = await trigger([
      "name",
      "cpf",
      "birthDate",
      "phone",
      "email",
      "referringProviderId",
    ]);
    if (isValid) {
      setCurrentStep(2);
    }
  }

  async function handleNextFromStep2() {
    const isValid = await trigger(["cep", "street", "numberHouse", "complement", "city"]);
    if (isValid) {
      setCurrentStep(3);
    }
  }

  // Erro da API: a page chama no onError. Marca os campos e volta para a primeira etapa com erro
  function applyApiErrors(error) {
    const fields = applyApiFieldErrors(error, setError, normalizeApiFieldName);
    if (fields.some((field) => STEP_1_FIELDS.has(field))) {
      setCurrentStep(1);
    } else if (fields.some((field) => STEP_2_FIELDS.has(field))) {
      setCurrentStep(2);
    }
  }

  function showForm({ values, step }) {
    reset(values);
    setCurrentStep(step);
  }

  useTourActions("patients.form", {
    captureState: () => ({ values: getValues(), step: currentStep }),
    restoreState: showForm,
    preparations: {
      fillForm: ({ values, step }) => showForm({ values: { ...toFormValues(null), ...values }, step }),
    },
  });

  const handleSave = handleSubmit((values) => {
    const payload = toPatientPayload(values);
    onSubmit?.(payload, { applyApiErrors });
  });

  return (
    <div className={styles.wizardWrapper}>
      <Stepper steps={STEPS} currentStep={currentStep} className={styles.stepperSpacing} />

      <div className={styles.twoColumnGrid}>
        <Card className={styles.mainFormCard} data-tour="patient-form">
          {currentStep === 1 && (
            <PersonalDataStep
              register={register}
              control={control}
              errors={errors}
              setValue={setValue}
              providers={availableProviders}
              onCancel={onCancel}
              onNext={handleNextFromStep1}
            />
          )}

          {currentStep === 2 && (
            <AddressStep
              register={register}
              control={control}
              errors={errors}
              setValue={setValue}
              onBack={() => setCurrentStep(1)}
              onNext={handleNextFromStep2}
            />
          )}

          {currentStep === 3 && (
            <ConfirmationStep
              formData={formValues}
              active={active}
              referringProviderName={referringProviderName}
              isEditing={isEditing}
              isSubmitting={isSubmitting}
              onBack={() => setCurrentStep(2)}
              onSubmit={handleSave}
            />
          )}
        </Card>

        <div className={styles.previewColumn}>
          <PatientPreviewCard
            formData={formValues}
            active={active}
            referringProviderName={referringProviderName}
          />
        </div>
      </div>
    </div>
  );
}
