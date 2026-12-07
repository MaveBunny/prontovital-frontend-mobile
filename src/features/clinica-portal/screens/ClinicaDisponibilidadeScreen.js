import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../../shared/theme/colors";
import {
  criarHorariosMedico,
  listarHorariosMedico,
} from "../services/clinicaPortalService";
import CaixaVazia from "../components/CaixaVazia";
import {
  DIAS_COMPLETOS,
  formatarHora,
  mensagemErro,
  minutosHora,
  OPCOES_HORARIO,
} from "../utils/clinicaPortalUtils";
import styles from "../styles/clinicaPortalStyles";

function SeletorDisponibilidade({
  label,
  value,
  options,
  onChange,
  placeholder,
}) {
  const [aberto, setAberto] = useState(false);
  const valorSelecionado = options.find(
    (opcao) => String(opcao.value) === String(value),
  );

  return (
    <View style={styles.availabilityFieldGroup}>
      <Text style={styles.availabilityFieldLabel}>{label}</Text>
      <TouchableOpacity
        style={styles.availabilityDropdown}
        onPress={() => setAberto(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${valorSelecionado?.label || placeholder}`}
      >
        <Text
          style={[
            styles.availabilityDropdownText,
            !valorSelecionado && styles.availabilityDropdownPlaceholder,
          ]}
        >
          {valorSelecionado?.label || placeholder}
        </Text>
        <Ionicons name="chevron-down" size={22} color={colors.textPlaceholder} />
      </TouchableOpacity>
      {aberto ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setAberto(false)}
        >
          <View style={styles.selectorModalBackdrop}>
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              onPress={() => setAberto(false)}
              accessibilityLabel="Fechar opções"
            />
            <View style={styles.selectorModalCard}>
              <Text style={styles.selectorModalTitle}>Selecione {label.toLowerCase()}</Text>
              <ScrollView style={styles.selectorOptions}>
                {options.map((opcao) => {
                  const selecionada = String(opcao.value) === String(value);
                  return (
                    <TouchableOpacity
                      key={String(opcao.value)}
                      style={[
                        styles.selectorOption,
                        selecionada && styles.selectorOptionSelected,
                      ]}
                      onPress={() => {
                        onChange(opcao.value);
                        setAberto(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.selectorOptionText,
                          selecionada && styles.selectorOptionTextSelected,
                        ]}
                      >
                        {opcao.label}
                      </Text>
                      {selecionada ? (
                        <Ionicons name="checkmark" size={20} color={colors.primary} />
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

export default function ClinicaDisponibilidadeScreen({ medicos }) {
  const [idMedico, setIdMedico] = useState(
    medicos[0] ? String(medicos[0].id_profissional) : "",
  );
  const [horarios, setHorarios] = useState([]);
  const [dia, setDia] = useState(null);
  const [inicio, setInicio] = useState("08:00");
  const [fim, setFim] = useState("17:00");
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!medicos.some((item) => String(item.id_profissional) === idMedico)) {
      setIdMedico(medicos[0] ? String(medicos[0].id_profissional) : "");
    }
  }, [medicos, idMedico]);

  const carregarHorarios = useCallback(async () => {
    if (!idMedico) {
      setHorarios([]);
      return;
    }
    setCarregando(true);
    setErro("");
    try {
      setHorarios(await listarHorariosMedico(idMedico));
    } catch (error) {
      setErro(mensagemErro(error, "Não foi possível carregar os horários."));
    } finally {
      setCarregando(false);
    }
  }, [idMedico]);

  useEffect(() => {
    carregarHorarios();
  }, [carregarHorarios]);

  async function adicionarHorario() {
    setErro("");
    if (dia === null) {
      setErro("Selecione o dia da semana.");
      return;
    }
    if (
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(inicio) ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(fim) ||
      minutosHora(inicio) >= minutosHora(fim)
    ) {
      setErro("Informe horários válidos; o fim deve ser depois do início.");
      return;
    }

    setSalvando(true);
    try {
      await criarHorariosMedico(idMedico, {
        dias_da_semana: [dia],
        horario_abertura: inicio,
        horario_fechamento: fim,
      });
      setDia(null);
      await carregarHorarios();
    } catch (error) {
      setErro(mensagemErro(error, "Não foi possível adicionar o horário."));
    } finally {
      setSalvando(false);
    }
  }

  const medicoSelecionado = medicos.find(
    (item) => String(item.id_profissional) === idMedico,
  );
  const nomeMedico = medicoSelecionado?.User?.nome || "médico";
  const opcoesDia = DIAS_COMPLETOS.map((nome, valor) => ({ label: nome, value: valor }));
  const opcoesInicio = OPCOES_HORARIO.slice(0, -1).map((horario) => ({
    label: horario,
    value: horario,
  }));
  const opcoesFim = OPCOES_HORARIO.filter(
    (horario) => minutosHora(horario) > minutosHora(inicio),
  ).map((horario) => ({ label: horario, value: horario }));

  function alterarInicio(novoInicio) {
    setInicio(novoInicio);
    if (minutosHora(fim) <= minutosHora(novoInicio)) {
      const proximoHorario = OPCOES_HORARIO.find(
        (horario) => minutosHora(horario) > minutosHora(novoInicio),
      );
      if (proximoHorario) setFim(proximoHorario);
    }
  }

  return (
    <>
      <View style={styles.availabilityHeading}>
        <Text style={styles.availabilityTitle}>Disponibilidade dos Médicos</Text>
        <Text style={styles.availabilitySubtitle}>
          Configure os horários de atendimento de cada médico desta clínica.
        </Text>
      </View>
      {!medicos.length ? (
        <CaixaVazia texto="Vincule um médico à clínica para configurar horários." />
      ) : (
        <>
          <View style={styles.availabilityDoctorSelector}>
            {medicos.map((medico) => (
              <TouchableOpacity
                key={medico.id_profissional}
                style={[
                  styles.availabilityDoctorOption,
                  String(medico.id_profissional) === idMedico &&
                    styles.availabilityDoctorOptionSelected,
                ]}
                onPress={() => setIdMedico(String(medico.id_profissional))}
              >
                <Text
                  style={[
                    styles.availabilityDoctorOptionText,
                    String(medico.id_profissional) === idMedico &&
                      styles.availabilityDoctorOptionTextSelected,
                  ]}
                >
                  {medico.User?.nome || "Médico"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.availabilityFormCard}>
            <Text style={styles.availabilityFormTitle}>
              ADICIONAR HORÁRIO — {nomeMedico.toUpperCase()}
            </Text>
            <SeletorDisponibilidade
              label="Dia da semana"
              value={dia}
              options={opcoesDia}
              onChange={setDia}
              placeholder="Escolha um dia"
            />
            <SeletorDisponibilidade
              label="Início"
              value={inicio}
              options={opcoesInicio}
              onChange={alterarInicio}
              placeholder="Escolha o início"
            />
            <SeletorDisponibilidade
              label="Fim"
              value={fim}
              options={opcoesFim}
              onChange={setFim}
              placeholder="Escolha o fim"
            />
            {erro ? <Text style={styles.errorText}>{erro}</Text> : null}
            <TouchableOpacity
              style={[styles.availabilityAddButton, salvando && styles.buttonDisabled]}
              onPress={adicionarHorario}
              disabled={salvando}
            >
              {salvando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="add" size={24} color="#FFFFFF" />
                  <Text style={styles.availabilityAddButtonText}>Adicionar horário</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
          <Text style={styles.availabilityScheduleHeading}>
            HORÁRIOS DE {nomeMedico.toUpperCase()}
          </Text>
          {carregando ? (
            <ActivityIndicator color={colors.primary} style={styles.inlineLoader} />
          ) : horarios.length ? (
            horarios.map((horario) => (
              <View key={horario.id_horario} style={styles.availabilityScheduleCard}>
                <View style={styles.scheduleInfo}>
                  <Text style={styles.scheduleDay}>
                    {DIAS_COMPLETOS[horario.dia_da_semana] || "Dia não informado"}
                  </Text>
                  <Text style={styles.scheduleTime}>
                    {formatarHora(horario.horario_abertura)} – {formatarHora(horario.horario_fechamento)}
                  </Text>
                </View>
                <View style={styles.availabilityStatusRow}>
                  <Text style={styles.availabilityActivePill}>Ativo</Text>
                </View>
              </View>
            ))
          ) : (
            <CaixaVazia texto="Este médico ainda não tem horários cadastrados." />
          )}
        </>
      )}
    </>
  );
}
