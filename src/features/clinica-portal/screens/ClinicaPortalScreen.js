import React from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import AppHeader from "../../../shared/components/AppHeader";
import { colors } from "../../../shared/theme/colors";
import { useClinicaPortal } from "../context/ClinicaPortalContext";
import styles from "../styles/clinicaPortalStyles";
import ClinicaAgendaScreen from "./ClinicaAgendaScreen";
import ClinicaAgendamentosScreen from "./ClinicaAgendamentosScreen";
import ClinicaDisponibilidadeScreen from "./ClinicaDisponibilidadeScreen";
import ClinicaMedicosScreen from "./ClinicaMedicosScreen";
import ClinicaPerfilScreen from "./ClinicaPerfilScreen";
import ClinicaVisaoGeralScreen from "./ClinicaVisaoGeralScreen";

export default function ClinicaPortalScreen({ telaAtiva, navigation }) {
  const {
    clinica,
    medicos,
    agendamentos,
    carregando,
    atualizando,
    erro,
    editandoPerfil,
    salvandoPerfil,
    erroPerfil,
    sucessoPerfil,
    formPerfil,
    setFormPerfil,
    carregarDados,
    abrirEdicaoPerfil,
    salvarPerfil,
    cancelarEdicaoPerfil,
    cancelarAgendamento,
  } = useClinicaPortal();

  const tela = telaAtiva || "ClinicaVisaoGeral";

  return (
    <View style={styles.container}>
      <AppHeader
        telaAtiva={tela}
        onNavigate={(rota) => navigation?.navigate?.(rota)}
      />
      <KeyboardAvoidingView
        style={styles.keyboardAvoiding}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={styles.portalScroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={atualizando}
              onRefresh={() => carregarDados(true)}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
        >
          {erro ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{erro}</Text>
            </View>
          ) : null}
          {carregando && !clinica ? (
            <ActivityIndicator
              color={colors.primary}
              size="large"
              style={styles.pageLoader}
            />
          ) : (
            <>
              {tela === "ClinicaVisaoGeral" ? (
                <ClinicaVisaoGeralScreen
                  clinica={clinica}
                  medicos={medicos}
                  agendamentos={agendamentos}
                  carregando={carregando}
                  navegar={(rota) => navigation?.navigate?.(rota)}
                />
              ) : null}
              {tela === "ClinicaAgenda" ? (
                <ClinicaAgendaScreen agendamentos={agendamentos} />
              ) : null}
              {tela === "ClinicaAgendamentos" ? (
                <ClinicaAgendamentosScreen
                  agendamentos={agendamentos}
                  aoCancelar={cancelarAgendamento}
                />
              ) : null}
              {tela === "ClinicaMedicos" ? (
                <ClinicaMedicosScreen
                  medicos={medicos}
                  nomeClinica={clinica?.User?.nome || clinica?.nome}
                />
              ) : null}
              {tela === "ClinicaDisponibilidade" ? (
                <ClinicaDisponibilidadeScreen medicos={medicos} />
              ) : null}
              {tela === "ClinicaPerfil" ? (
                <ClinicaPerfilScreen
                  clinica={clinica}
                  erroPerfil={erroPerfil}
                  sucessoPerfil={sucessoPerfil}
                  editandoPerfil={editandoPerfil}
                  formPerfil={formPerfil}
                  setFormPerfil={setFormPerfil}
                  salvandoPerfil={salvandoPerfil}
                  onEditar={abrirEdicaoPerfil}
                  onSalvar={salvarPerfil}
                  onCancelar={cancelarEdicaoPerfil}
                />
              ) : null}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
