import React from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import AppHeader from "../../../shared/components/AppHeader";
import { colors } from "../../../shared/theme/colors";
import ProfissionalAgenda from "../components/ProfissionalAgenda";
import ProfissionalPerfil from "../components/ProfissionalPerfil";
import { useProfissionalPortal } from "../context/ProfissionalPortalContext";

export default function ProfissionalPortalScreen({ telaAtiva, navigation }) {
  const {
    idProfissional,
    profissional,
    carregandoIdentidade,
    erroIdentidade,
    avisoPerfil,
    recarregarIdentidade,
    agendamentos,
    agendamentosOrdenados,
    agendamentosDoDia,
    carregandoAgendamentos,
    atualizando,
    erroAgendamentos,
    carregarAgendamentos,
    modoCalendario,
    setModoCalendario,
    dataSelecionada,
    setDataSelecionada,
    moverPeriodo,
    diasCalendario,
    isoSelecionado,
    perfilBasico,
    editandoPerfil,
    salvandoPerfil,
    erroPerfil,
    sucessoPerfil,
    formPerfil,
    setFormPerfil,
    abrirEdicaoPerfil,
    salvarPerfil,
    cancelarEdicaoPerfil,
  } = useProfissionalPortal();

  const tela = telaAtiva || "ProfissionalAgenda";
  const erroTela = erroIdentidade || erroAgendamentos;
  const carregandoTela =
    carregandoIdentidade ||
    (Boolean(idProfissional) && carregandoAgendamentos);

  return (
    <View style={styles.container}>
      <AppHeader
        telaAtiva={tela}
        onNavigate={(rota) => navigation?.navigate?.(rota)}
      />
      {tela === "ProfissionalPerfil" ? (
        carregandoIdentidade ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : erroIdentidade ? (
          <View style={styles.pageContent}>
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{erroIdentidade}</Text>
              <TouchableOpacity onPress={recarregarIdentidade}>
                <Text style={styles.retryText}>Tentar novamente</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <KeyboardAvoidingView
            style={styles.keyboardAvoiding}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
            <ProfissionalPerfil
              profissional={profissional}
              perfilBasico={perfilBasico}
              avisoPerfil={avisoPerfil}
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
          </KeyboardAvoidingView>
        )
      ) : carregandoTela ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : erroTela ? (
        <View style={styles.pageContent}>
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{erroTela}</Text>
            <TouchableOpacity
              onPress={() => {
                if (erroIdentidade) {
                  recarregarIdentidade();
                } else {
                  carregarAgendamentos();
                }
              }}
            >
              <Text style={styles.retryText}>Tentar novamente</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <ProfissionalAgenda
          telaAtiva={tela}
          modoCalendario={modoCalendario}
          setModoCalendario={setModoCalendario}
          dataSelecionada={dataSelecionada}
          moverPeriodo={moverPeriodo}
          setDataSelecionada={setDataSelecionada}
          diasCalendario={diasCalendario}
          isoSelecionado={isoSelecionado}
          agendamentos={agendamentos}
          agendamentosDoDia={agendamentosDoDia}
          agendamentosOrdenados={agendamentosOrdenados}
          atualizando={atualizando}
          onRefresh={() => carregarAgendamentos(true)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surfaceInput },
  keyboardAvoiding: { flex: 1 },
  pageContent: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 36 },
  loadingContainer: { flex: 1, alignItems: "center", justifyContent: "center" },
  errorBox: {
    padding: 13,
    backgroundColor: colors.errorBg,
    borderColor: colors.errorBorder,
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 14,
  },
  errorText: { color: colors.error, fontSize: 13, lineHeight: 19 },
  retryText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 10,
  },
});
