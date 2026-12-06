import React from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { colors } from "../../../shared/theme/colors";
import CartaoAgendamento from "../components/CartaoAgendamento";
import CaixaVazia from "../components/CaixaVazia";
import CartaoMetrica from "../components/CartaoMetrica";
import {
  dataIso,
  statusAgendamento,
} from "../utils/clinicaPortalUtils";
import styles from "../styles/clinicaPortalStyles";

export default function ClinicaVisaoGeralScreen({
  clinica,
  medicos,
  agendamentos,
  carregando,
  navegar,
}) {
  const hoje = dataIso();
  const mesAtual = hoje.slice(0, 7);
  const ativos = agendamentos.filter(
    (item) => statusAgendamento(item.status) !== "Cancelado",
  );
  const recentes = [...agendamentos]
    .sort((a, b) => {
      const dataA = new Date(a.createdAt || a.data_agendamento).getTime();
      const dataB = new Date(b.createdAt || b.data_agendamento).getTime();
      return dataB - dataA;
    })
    .slice(0, 5);
  const confirmados = ativos.filter(
    (item) => statusAgendamento(item.status) === "Confirmado",
  ).length;
  const nome = clinica?.User?.nome || clinica?.nome || "Clínica";

  return (
    <>
      <View style={styles.pageHeading}>
        <Text style={styles.pageTitle}>Visão Geral</Text>
        <Text style={styles.pageSubtitle}>{nome}</Text>
      </View>
      <View style={styles.metricGrid}>
        <CartaoMetrica
          titulo="Agendamentos hoje"
          valor={ativos.filter((item) => String(item.data_agendamento).slice(0, 10) === hoje).length}
          icone="calendar-outline"
          cor="#EFF6FF"
        />
        <CartaoMetrica
          titulo="Médicos vinculados"
          valor={medicos.length}
          icone="people-outline"
          cor="#ECFDF5"
        />
        <CartaoMetrica
          titulo="Confirmados"
          valor={confirmados}
          icone="checkmark-circle-outline"
          cor="#F0FDF4"
        />
        <CartaoMetrica
          titulo="Total no período"
          valor={agendamentos.filter((item) => String(item.data_agendamento).slice(0, 7) === mesAtual).length}
          icone="stats-chart-outline"
          cor="#FEF3C7"
        />
      </View>
      <View style={styles.sectionHeadingRow}>
        <Text style={styles.sectionTitle}>Agendamentos recentes</Text>
        <TouchableOpacity onPress={() => navegar("ClinicaAgendamentos")}>
          <Text style={styles.linkText}>Ver todos</Text>
        </TouchableOpacity>
      </View>
      {carregando ? (
        <ActivityIndicator color={colors.primary} style={styles.inlineLoader} />
      ) : recentes.length ? (
        recentes.map((item) => (
          <CartaoAgendamento key={item.id_agendamento} agendamento={item} />
        ))
      ) : (
        <CaixaVazia texto="Ainda não há agendamentos para esta clínica." />
      )}
    </>
  );
}
