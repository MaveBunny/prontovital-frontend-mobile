import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../../shared/theme/colors";
import {
  formatarData,
  formatarHora,
  statusAgendamento,
} from "../utils/clinicaPortalUtils";
import styles from "../styles/clinicaPortalStyles";

export default function CartaoAgendamento({
  agendamento,
  onCancelar,
  mostrarData = true,
}) {
  const status = statusAgendamento(agendamento.status);
  const cancelado = status === "Cancelado";
  const paciente = agendamento.Paciente?.User?.nome || "Paciente";
  const medico = agendamento.Profissional?.User?.nome || "Médico";
  const especialidade = agendamento.Profissional?.Especialidade?.nome;

  return (
    <View style={styles.appointmentCard}>
      <View style={styles.appointmentTop}>
        <View style={styles.appointmentTime}>
          <Text style={styles.appointmentHour}>
            {formatarHora(agendamento.horario_agendamento)}
          </Text>
          {mostrarData ? (
            <Text style={styles.appointmentDate}>
              {formatarData(agendamento.data_agendamento)}
            </Text>
          ) : null}
        </View>
        <Text
          style={[
            styles.statusPill,
            cancelado ? styles.statusCancelled : styles.statusConfirmed,
          ]}
        >
          {status}
        </Text>
      </View>
      <Text style={styles.appointmentPatient}>{paciente}</Text>
      <Text style={styles.appointmentDetail}>
        {medico}
        {especialidade ? ` · ${especialidade}` : ""}
      </Text>
      {!cancelado && onCancelar ? (
        <TouchableOpacity
          style={styles.textAction}
          onPress={() => onCancelar(agendamento)}
          accessibilityRole="button"
        >
          <Ionicons name="close-circle-outline" size={17} color={colors.error} />
          <Text style={styles.textActionDanger}>Cancelar agendamento</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
