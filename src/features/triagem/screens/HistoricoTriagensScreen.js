import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import AppHeader from "../../../shared/components/AppHeader";
import {
  carregarTriagemDetalhada,
  listarTriagensPaciente,
} from "../services/triagemService";
import { colors } from "../../../shared/theme/colors";

const obterMensagemErro = (error) =>
  error?.response?.data?.erro ||
  error?.message ||
  "Não foi possível carregar o histórico de triagens.";

const obterStatus = (status) => {
  switch (status) {
    case "em_andamento":
      return {
        label: "Em andamento",
        background: colors.primarySoft,
        border: colors.primaryLight,
        text: colors.primary,
      };
    case "concluida":
      return {
        label: "Concluída",
        background: colors.successBg,
        border: colors.successBorder,
        text: colors.success,
      };
    case "cancelada":
      return {
        label: "Cancelada",
        background: colors.surfaceMuted,
        border: colors.borderLight,
        text: colors.textMuted,
      };
    default:
      return {
        label: "Triagem",
        background: colors.surfaceMuted,
        border: colors.borderLight,
        text: colors.textMuted,
      };
  }
};

const formatarDataHora = (valor) => {
  if (!valor) return "Data não informada";

  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return "Data não informada";

  const dataFormatada = data.toLocaleDateString("pt-BR");
  const horaFormatada = data.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${dataFormatada} às ${horaFormatada}`;
};

function BadgeStatus({ status }) {
  const badge = obterStatus(status);

  return (
    <View
      style={[
        styles.statusBadge,
        { backgroundColor: badge.background, borderColor: badge.border },
      ]}
    >
      <Text style={[styles.statusText, { color: badge.text }]}>
        {badge.label}
      </Text>
    </View>
  );
}

function CampoDetalhe({ rotulo, valor }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{rotulo}</Text>
      <Text style={styles.fieldValue}>{valor || "Não informado"}</Text>
    </View>
  );
}

function MensagemHistorico({ item }) {
  const mensagemDoPaciente = item.remetente === "paciente";

  return (
    <View
      style={[
        styles.messageRow,
        mensagemDoPaciente ? styles.patientMessageRow : styles.assistantMessageRow,
      ]}
    >
      <View
        style={[
          styles.messageBubble,
          mensagemDoPaciente
            ? styles.patientMessageBubble
            : styles.assistantMessageBubble,
        ]}
      >
        <Text
          style={[
            styles.messageSender,
            mensagemDoPaciente && styles.patientMessageText,
          ]}
        >
          {mensagemDoPaciente ? "Você" : "Assistente"}
        </Text>
        <Text
          style={[
            styles.messageText,
            mensagemDoPaciente && styles.patientMessageText,
          ]}
        >
          {item.conteudo}
        </Text>
      </View>
    </View>
  );
}

export default function HistoricoTriagensScreen({ navigation }) {
  const [triagens, setTriagens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState("");
  const [triagemSelecionada, setTriagemSelecionada] = useState(null);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);
  const [erroDetalhe, setErroDetalhe] = useState("");
  const detalheRequestId = useRef(0);

  const carregarHistorico = useCallback(async (atualizacaoManual = false) => {
    if (atualizacaoManual) {
      setAtualizando(true);
    } else {
      setCarregando(true);
    }
    setErro("");

    try {
      const resultado = await listarTriagensPaciente();
      const ordenadas = resultado
        .filter(
          (triagem) =>
            ["concluida", "finalizada", "cancelada"].includes(
              String(triagem.status || "").trim().toLowerCase(),
            ),
        )
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
            Number(b.id_triagem) - Number(a.id_triagem),
        );
      setTriagens(ordenadas);
    } catch (error) {
      setErro(obterMensagemErro(error));
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, []);

  const jaCarregouRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      carregarHistorico(jaCarregouRef.current);
      jaCarregouRef.current = true;
    }, [carregarHistorico]),
  );

  const abrirDetalhe = async (triagem) => {
    const requestId = ++detalheRequestId.current;
    setTriagemSelecionada(triagem);
    setErroDetalhe("");
    setCarregandoDetalhe(true);

    try {
      const detalhes = await carregarTriagemDetalhada(triagem.id_triagem);
      if (requestId === detalheRequestId.current) {
        setTriagemSelecionada(detalhes);
      }
    } catch (error) {
      if (requestId === detalheRequestId.current) {
        setErroDetalhe(obterMensagemErro(error));
      }
    } finally {
      if (requestId === detalheRequestId.current) {
        setCarregandoDetalhe(false);
      }
    }
  };

  const voltarParaLista = useCallback(() => {
    detalheRequestId.current += 1;
    setTriagemSelecionada(null);
    setErroDetalhe("");
    setCarregandoDetalhe(false);
  }, []);

  useEffect(() => {
    if (!triagemSelecionada) return undefined;

    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        voltarParaLista();
        return true;
      },
    );

    return () => subscription.remove();
  }, [triagemSelecionada, voltarParaLista]);

  const renderizarItem = ({ item }) => {
    const sintomas =
      item.dados_coletados?.sintomas ||
      item.sintomas ||
      (item.alerta_emergencia
        ? "Alerta de emergência"
        : "Sem sintomas registrados");

    return (
      <TouchableOpacity
        accessibilityRole="button"
        onPress={() => abrirDetalhe(item)}
        activeOpacity={0.75}
        style={styles.triageCard}
      >
        <View style={styles.cardHeader}>
          <View style={styles.cardIcon}>
            <Ionicons
              name="medical-outline"
              size={22}
              color={colors.primary}
            />
          </View>
          <View style={styles.cardHeading}>
            <Text style={styles.cardTitle}>
              Pré-triagem #{item.id_triagem}
            </Text>
            <Text style={styles.cardDate}>
              {formatarDataHora(item.createdAt)}
            </Text>
          </View>
          <BadgeStatus status={item.status} />
        </View>

        <Text numberOfLines={2} style={styles.cardSummary}>
          {item.resumo_ia || sintomas}
        </Text>

        {item.alerta_emergencia ? (
          <View style={styles.emergencyTag}>
            <Ionicons name="warning-outline" size={15} color={colors.error} />
            <Text style={styles.emergencyTagText}>Alerta de emergência</Text>
          </View>
        ) : null}

        <View style={styles.cardFooter}>
          <Text style={styles.cardAction}>Ver detalhes</Text>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={colors.primary}
          />
        </View>
      </TouchableOpacity>
    );
  };

  const renderizarDetalhe = () => {
    if (carregandoDetalhe) {
      return (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.stateText}>Carregando detalhes...</Text>
        </View>
      );
    }

    if (erroDetalhe) {
      return (
        <View style={styles.centerState}>
          <Text style={styles.errorText}>{erroDetalhe}</Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => abrirDetalhe(triagemSelecionada)}
            style={styles.retryButton}
          >
            <Text style={styles.retryButtonText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      );
    }

    const dados = triagemSelecionada.dados_coletados || {};
    const mensagens = Array.isArray(triagemSelecionada.mensagens)
      ? triagemSelecionada.mensagens
      : [];
    const especialidades = Array.isArray(
      triagemSelecionada.especialidades_sugeridas,
    )
      ? triagemSelecionada.especialidades_sugeridas
      : [];

    return (
      <ScrollView
        contentContainerStyle={styles.detailContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.detailSummaryCard}>
          <View style={styles.detailSummaryHeader}>
            <View style={styles.detailTitleGroup}>
              <Text style={styles.detailTitle}>
                Pré-triagem #{triagemSelecionada.id_triagem}
              </Text>
              <Text style={styles.cardDate}>
                {formatarDataHora(triagemSelecionada.createdAt)}
              </Text>
            </View>
            <BadgeStatus status={triagemSelecionada.status} />
          </View>

          {triagemSelecionada.alerta_emergencia ? (
            <View style={styles.detailEmergency}>
              <Ionicons name="warning" size={20} color={colors.error} />
              <Text style={styles.detailEmergencyText}>
                Esta triagem registrou um alerta de emergência.
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Informações coletadas</Text>
          <CampoDetalhe rotulo="Sintomas" valor={dados.sintomas} />
          <CampoDetalhe rotulo="Duração" valor={dados.duracao} />
          <CampoDetalhe rotulo="Intensidade" valor={dados.intensidade} />
        </View>

        {triagemSelecionada.resumo_ia ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Resumo da triagem</Text>
            <Text style={styles.bodyText}>{triagemSelecionada.resumo_ia}</Text>
          </View>
        ) : null}

        {especialidades.length > 0 ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Especialidades sugeridas</Text>
            {especialidades.map((especialidade) => (
              <View
                key={especialidade.id_especialidade}
                style={styles.specialtyItem}
              >
                <Text style={styles.specialtyName}>
                  {especialidade.nome}
                </Text>
                {especialidade.motivo ? (
                  <Text style={styles.bodyText}>{especialidade.motivo}</Text>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}

        {triagemSelecionada.aviso_medico ? (
          <View style={styles.noticeCard}>
            <Ionicons
              name="information-circle-outline"
              size={20}
              color={colors.primary}
            />
            <Text style={styles.noticeText}>
              {triagemSelecionada.aviso_medico}
            </Text>
          </View>
        ) : null}

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Conversa</Text>
          {mensagens.length > 0 ? (
            mensagens.map((mensagem, index) => (
              <MensagemHistorico
                key={mensagem.id_mensagem || `${mensagem.remetente}-${index}`}
                item={mensagem}
              />
            ))
          ) : (
            <Text style={styles.bodyText}>
              Não há mensagens registradas nesta triagem.
            </Text>
          )}
        </View>
      </ScrollView>
    );
  };

  return (
    <View style={styles.container}>
      <AppHeader
        telaAtiva="HistoricoTriagens"
        onNavigate={(rota) => navigation.navigate(rota)}
      />

      {triagemSelecionada ? (
        <>
          <View style={styles.detailToolbar}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Voltar ao histórico"
              onPress={voltarParaLista}
              style={styles.backButton}
            >
              <Ionicons
                name="chevron-back"
                size={22}
                color={colors.textPrimary}
              />
            </TouchableOpacity>
            <Text style={styles.detailToolbarTitle}>Detalhes da triagem</Text>
          </View>
          {renderizarDetalhe()}
        </>
      ) : (
        <>
          <View style={styles.pageHeading}>
            <Text style={styles.pageTitle}>Histórico de triagens</Text>
            <Text style={styles.pageSubtitle}>
              Consulte suas pré-triagens e os detalhes de cada conversa.
            </Text>
          </View>

          {carregando ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.stateText}>Carregando seu histórico...</Text>
            </View>
          ) : erro ? (
            <View style={styles.centerState}>
              <Ionicons
                name="cloud-offline-outline"
                size={30}
                color={colors.textMuted}
              />
              <Text style={styles.errorText}>{erro}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => carregarHistorico()}
                style={styles.retryButton}
              >
                <Text style={styles.retryButtonText}>Tentar novamente</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={triagens}
              keyExtractor={(item) => String(item.id_triagem)}
              renderItem={renderizarItem}
              contentContainerStyle={[
                styles.listContent,
                triagens.length === 0 && styles.emptyListContent,
              ]}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={atualizando}
                  onRefresh={() => carregarHistorico(true)}
                  colors={[colors.primary]}
                  tintColor={colors.primary}
                />
              }
              ListEmptyComponent={
                <View style={styles.emptyCard}>
                  <View style={styles.emptyIcon}>
                    <Ionicons
                      name="chatbubbles-outline"
                      size={28}
                      color={colors.primary}
                    />
                  </View>
                  <Text style={styles.emptyTitle}>
                    Nenhuma triagem encontrada
                  </Text>
                  <Text style={styles.emptyText}>
                    Suas pré-triagens aparecerão aqui quando você iniciar uma
                    conversa.
                  </Text>
                </View>
              }
            />
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surfaceInput,
  },
  pageHeading: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 14,
  },
  pageTitle: {
    color: colors.textPrimary,
    fontSize: 24,
    fontWeight: "800",
    marginBottom: 5,
  },
  pageSubtitle: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 28,
    gap: 12,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  triageCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: 16,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  cardIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
  },
  cardHeading: {
    flex: 1,
  },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "700",
  },
  cardDate: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  statusBadge: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  cardSummary: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 14,
  },
  emergencyTag: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: colors.errorBg,
    marginTop: 10,
  },
  emergencyTagText: {
    color: colors.error,
    fontSize: 11,
    fontWeight: "700",
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 3,
    marginTop: 12,
  },
  cardAction: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "700",
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  stateText: {
    color: colors.textMuted,
    fontSize: 14,
    textAlign: "center",
    marginTop: 10,
  },
  errorText: {
    color: colors.error,
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 10,
  },
  retryButton: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  retryButtonText: {
    color: colors.background,
    fontSize: 13,
    fontWeight: "700",
  },
  emptyCard: {
    alignItems: "center",
    backgroundColor: colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: 24,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    marginBottom: 14,
  },
  emptyTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 6,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  detailToolbar: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  backButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 19,
    backgroundColor: colors.surfaceMuted,
    marginRight: 12,
  },
  detailToolbarTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: "700",
  },
  detailContent: {
    padding: 16,
    paddingBottom: 30,
    gap: 12,
  },
  detailSummaryCard: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 16,
    padding: 16,
  },
  detailSummaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  detailTitleGroup: {
    flex: 1,
  },
  detailTitle: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: "700",
  },
  detailEmergency: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    backgroundColor: colors.errorBg,
    marginTop: 14,
    padding: 11,
  },
  detailEmergencyText: {
    flex: 1,
    color: colors.error,
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 19,
  },
  sectionCard: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 16,
    padding: 16,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 12,
  },
  field: {
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  fieldLabel: {
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: 3,
  },
  fieldValue: {
    color: colors.textPrimary,
    fontSize: 14,
    lineHeight: 20,
  },
  bodyText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  specialtyItem: {
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  specialtyName: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 4,
  },
  noticeCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    padding: 13,
  },
  noticeText: {
    flex: 1,
    color: colors.primaryText,
    fontSize: 12,
    lineHeight: 18,
  },
  messageRow: {
    flexDirection: "row",
    marginBottom: 10,
  },
  patientMessageRow: {
    justifyContent: "flex-end",
  },
  assistantMessageRow: {
    justifyContent: "flex-start",
  },
  messageBubble: {
    maxWidth: "88%",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  patientMessageBubble: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  assistantMessageBubble: {
    backgroundColor: colors.surfaceMuted,
    borderBottomLeftRadius: 4,
  },
  messageSender: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: "700",
    marginBottom: 4,
  },
  messageText: {
    color: colors.textPrimary,
    fontSize: 13,
    lineHeight: 19,
  },
  patientMessageText: {
    color: colors.background,
  },
});
