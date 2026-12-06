import React from "react";
import { Text, View } from "react-native";
import CartaoAgendamento from "../components/CartaoAgendamento";
import CaixaVazia from "../components/CaixaVazia";
import styles from "../styles/clinicaPortalStyles";

export default function ClinicaAgendamentosScreen({
  agendamentos,
  aoCancelar,
}) {
  const ordenados = [...agendamentos].sort((a, b) => {
    const dataA = `${a.data_agendamento} ${a.horario_agendamento}`;
    const dataB = `${b.data_agendamento} ${b.horario_agendamento}`;
    return dataB.localeCompare(dataA);
  });

  return (
    <>
      <View style={styles.pageHeading}>
        <Text style={styles.pageTitle}>Agendamentos</Text>
        <Text style={styles.pageSubtitle}>Consultas dos médicos vinculados à clínica</Text>
      </View>
      {ordenados.length ? (
        ordenados.map((item) => (
          <CartaoAgendamento
            key={item.id_agendamento}
            agendamento={item}
            onCancelar={aoCancelar}
          />
        ))
      ) : (
        <CaixaVazia texto="Nenhum agendamento encontrado." />
      )}
    </>
  );
}
