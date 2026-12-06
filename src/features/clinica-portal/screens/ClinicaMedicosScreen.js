import React from "react";
import { Text, View } from "react-native";
import CaixaVazia from "../components/CaixaVazia";
import { iniciaisNome } from "../utils/clinicaPortalUtils";
import styles from "../styles/clinicaPortalStyles";

export default function ClinicaMedicosScreen({ medicos, nomeClinica }) {
  return (
    <>
      <View style={styles.pageHeading}>
        <Text style={styles.pageTitle}>Médicos</Text>
        <Text style={styles.pageSubtitle}>
          {nomeClinica
            ? `Profissionais vinculados a ${nomeClinica}.`
            : "Profissionais vinculados à clínica."}
        </Text>
      </View>
      {medicos.length ? (
        medicos.map((medico) => {
          const crm = medico.uf_registro && medico.registro_profissional
            ? `${medico.uf_registro}-${medico.registro_profissional}`
            : medico.registro_profissional || "Não informado";
          const nome = medico.User?.nome || "Médico";
          return (
            <View key={medico.id_profissional} style={styles.doctorCard}>
              <View style={styles.doctorAvatar}>
                <Text style={styles.doctorInitials}>{iniciaisNome(nome)}</Text>
              </View>
              <View style={styles.doctorInfo}>
                <Text style={styles.doctorName}>{nome}</Text>
                <Text style={styles.doctorDetail}>CRM: {crm}</Text>
                <Text style={styles.doctorSpecialty}>
                  {medico.Especialidade?.nome || "Especialidade não informada"}
                </Text>
              </View>
              <Text style={styles.activePill}>Ativo</Text>
            </View>
          );
        })
      ) : (
        <CaixaVazia texto="Nenhum médico vinculado a esta clínica." />
      )}
    </>
  );
}
