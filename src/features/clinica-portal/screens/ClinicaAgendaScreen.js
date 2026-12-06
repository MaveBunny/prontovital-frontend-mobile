import React, { useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../../shared/theme/colors";
import CartaoAgendamento from "../components/CartaoAgendamento";
import CaixaVazia from "../components/CaixaVazia";
import {
  dataIso,
  diasDoCalendario,
  DIAS_SEMANA,
  formatarData,
  statusAgendamento,
  tituloMes,
} from "../utils/clinicaPortalUtils";
import styles from "../styles/clinicaPortalStyles";

export default function ClinicaAgendaScreen({ agendamentos }) {
  const [modo, setModo] = useState("Semana");
  const [diaSelecionado, setDiaSelecionado] = useState(new Date());
  const dias = useMemo(
    () => diasDoCalendario(diaSelecionado, modo),
    [diaSelecionado, modo],
  );
  const isoSelecionado = dataIso(diaSelecionado);
  const agendamentosDoDia = agendamentos
    .filter((item) => String(item.data_agendamento).slice(0, 10) === isoSelecionado)
    .sort((a, b) =>
      String(a.horario_agendamento).localeCompare(String(b.horario_agendamento)),
    );

  function moverPeriodo(direcao) {
    const proxima = new Date(diaSelecionado);
    if (modo === "Semana") {
      proxima.setDate(proxima.getDate() + direcao * 7);
    } else {
      const diaDoMes = proxima.getDate();
      proxima.setDate(1);
      proxima.setMonth(proxima.getMonth() + direcao);
      proxima.setDate(
        Math.min(
          diaDoMes,
          new Date(proxima.getFullYear(), proxima.getMonth() + 1, 0).getDate(),
        ),
      );
    }
    setDiaSelecionado(proxima);
  }

  return (
    <>
      <View style={styles.pageHeading}>
        <Text style={styles.pageTitle}>Agenda / Calendário</Text>
        <Text style={styles.pageSubtitle}>Consultas agendadas pelos pacientes</Text>
      </View>
      <View style={styles.segmentRow}>
        {["Semana", "Mês"].map((item) => (
          <TouchableOpacity
            key={item}
            style={[styles.segmentButton, modo === item && styles.segmentButtonActive]}
            onPress={() => setModo(item)}
          >
            <Text style={[styles.segmentText, modo === item && styles.segmentTextActive]}>
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.calendarCard}>
        <View style={styles.calendarNav}>
          <TouchableOpacity onPress={() => moverPeriodo(-1)} accessibilityLabel="Período anterior">
            <Ionicons name="chevron-back" size={22} color={colors.textMuted} />
          </TouchableOpacity>
          <Text style={styles.calendarTitle}>{tituloMes(diaSelecionado)}</Text>
          <TouchableOpacity onPress={() => moverPeriodo(1)} accessibilityLabel="Próximo período">
            <Ionicons name="chevron-forward" size={22} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
        <View style={styles.calendarGrid}>
          {DIAS_SEMANA.map((dia) => (
            <Text key={dia} style={styles.calendarWeekday}>{dia}</Text>
          ))}
          {dias.map((dia) => {
            const isoDia = dataIso(dia);
            const selecionado = isoDia === isoSelecionado;
            const doMes = dia.getMonth() === diaSelecionado.getMonth();
            const temAgendamento = agendamentos.some(
              (item) =>
                String(item.data_agendamento).slice(0, 10) === isoDia &&
                statusAgendamento(item.status) !== "Cancelado",
            );
            return (
              <TouchableOpacity
                key={isoDia}
                style={styles.calendarDay}
                onPress={() => setDiaSelecionado(dia)}
                accessibilityRole="button"
                accessibilityLabel={formatarData(isoDia)}
              >
                <View style={[styles.calendarDayNumber, selecionado && styles.calendarDaySelected]}>
                  <Text
                    style={[
                      styles.calendarDayText,
                      !doMes && styles.calendarDayOutside,
                      selecionado && styles.calendarDayTextSelected,
                    ]}
                  >
                    {dia.getDate()}
                  </Text>
                </View>
                {temAgendamento ? <View style={styles.calendarDot} /> : <View style={styles.calendarDotSpace} />}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
      <Text style={styles.sectionTitle}>
        Consultas de {formatarData(isoSelecionado)}
      </Text>
      {agendamentosDoDia.length ? (
        agendamentosDoDia.map((item) => (
          <CartaoAgendamento
            key={item.id_agendamento}
            agendamento={item}
            mostrarData={false}
          />
        ))
      ) : (
        <CaixaVazia texto="Nenhuma consulta agendada para este dia." />
      )}
    </>
  );
}
