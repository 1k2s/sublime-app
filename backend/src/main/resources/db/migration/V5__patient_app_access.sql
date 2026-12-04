-- O acesso do paciente ao app: o usuário dele, opcional (NULL = sem acesso), e um usuário por
-- paciente. Ver "Acesso ao app" em Patient, no docs/domain-model.md.
ALTER TABLE patient
    ADD COLUMN user_id BIGINT NULL,
    ADD CONSTRAINT uk_patient_user UNIQUE (user_id),
    ADD CONSTRAINT fk_patient_user FOREIGN KEY (user_id) REFERENCES `user` (id);
