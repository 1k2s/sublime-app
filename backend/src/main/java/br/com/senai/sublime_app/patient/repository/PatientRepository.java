package br.com.senai.sublime_app.patient.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import br.com.senai.sublime_app.patient.domain.PatientEntity;

public interface PatientRepository extends JpaRepository<PatientEntity, Long> {

    // Checagem prévia de CPF no cadastro. A garantia real é o unique da coluna;
    // este método só permite devolver uma mensagem clara em vez de um erro do banco.
    boolean existsByCpf(String cpf);

    // Mesma checagem na atualização, ignorando o próprio paciente (senão editar
    // sem trocar o CPF seria rejeitado).
    boolean existsByCpfAndIdNot(String cpf, Long id);

    // O paciente do usuário logado no app (o vínculo é único)
    Optional<PatientEntity> findByUserId(Long userId);

    // Pacientes que podem ser atendidos (tela de lançamento), por nome
    List<PatientEntity> findByActiveTrueOrderByNameAsc();

    // Listagem com o prestador de origem junto (EntityGraph): a resposta mostra o nome dele, e
    // sem isso seria uma consulta por prestador distinto (N+1). Mesmo precedente do
    // PlanRepository.findAll
    @Override
    @EntityGraph(attributePaths = "referringProvider")
    List<PatientEntity> findAll();
}
