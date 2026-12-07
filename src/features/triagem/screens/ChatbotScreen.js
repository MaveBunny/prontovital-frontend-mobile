import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppHeader from "../../../shared/components/AppHeader";
import {
  carregarTriagemAtiva,
  criarTriagem,
  enviarMensagemTriagem,
} from "../services/triagemService";
import { colors } from "../../../shared/theme/colors";

const obterMensagemErro = (error) =>
  error?.response?.data?.erro ||
  error?.message ||
  "Não foi possível concluir a operação. Tente novamente.";

function Mensagem({ item }) {
  const enviadaPeloPaciente = item.remetente === "paciente";

  return (
    <View
      style={[
        styles.messageRow,
        enviadaPeloPaciente
          ? styles.patientMessageRow
          : styles.assistantMessageRow,
      ]}
    >
      {!enviadaPeloPaciente && (
        <View style={styles.assistantAvatar}>
          <Ionicons name="medical-outline" size={16} color={colors.primary} />
        </View>
      )}
      <View
        style={[
          styles.messageBubble,
          enviadaPeloPaciente
            ? styles.patientMessageBubble
            : styles.assistantMessageBubble,
        ]}
      >
        <Text
          style={[
            styles.messageText,
            enviadaPeloPaciente && styles.patientMessageText,
          ]}
        >
          {item.conteudo}
        </Text>
      </View>
    </View>
  );
}

export default function ChatbotScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [triagem, setTriagem] = useState(null);
  const [mensagens, setMensagens] = useState([]);
  const [rascunho, setRascunho] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [reiniciando, setReiniciando] = useState(false);
  const [erro, setErro] = useState("");
  const listaRef = useRef(null);

  const iniciarOuRetomarTriagem = useCallback(
    async (estaAtivo = () => true) => {
      setCarregando(true);
      setErro("");

      try {
        const resultado = await carregarTriagemAtiva();
        if (!resultado?.id_triagem) {
          throw new Error("A API não retornou uma pré-triagem válida.");
        }

        if (estaAtivo()) {
          setTriagem(resultado);
          setMensagens(
            Array.isArray(resultado.mensagens) ? resultado.mensagens : [],
          );
        }
      } catch (error) {
        if (estaAtivo()) setErro(obterMensagemErro(error));
      } finally {
        if (estaAtivo()) setCarregando(false);
      }
    },
    [],
  );

  useEffect(() => {
    let ativo = true;
    iniciarOuRetomarTriagem(() => ativo);
    return () => {
      ativo = false;
    };
  }, [iniciarOuRetomarTriagem]);

  useEffect(() => {
    if (mensagens.length > 0) {
      requestAnimationFrame(() =>
        listaRef.current?.scrollToEnd({ animated: true }),
      );
    }
  }, [mensagens, enviando]);

  useEffect(() => {
    const tecladoVisivel = Keyboard.addListener("keyboardDidShow", () => {
      requestAnimationFrame(() =>
        listaRef.current?.scrollToEnd({ animated: true }),
      );
    });

    return () => tecladoVisivel.remove();
  }, []);

  const handleEnviar = async () => {
    const mensagem = rascunho.trim();
    if (
      !mensagem ||
      enviando ||
      reiniciando ||
      !triagem?.id_triagem ||
      triagem.status !== "em_andamento"
    ) {
      return;
    }

    setEnviando(true);
    setErro("");

    try {
      const resultado = await enviarMensagemTriagem(
        triagem.id_triagem,
        mensagem,
      );
      setTriagem(resultado);
      setMensagens(
        Array.isArray(resultado.mensagens) ? resultado.mensagens : [],
      );
      setRascunho("");
    } catch (error) {
      setErro(obterMensagemErro(error));
    } finally {
      setEnviando(false);
    }
  };

  const iniciarNovaConversa = async () => {
    if (!triagem?.id_triagem || enviando || reiniciando) return;

    setReiniciando(true);
    setErro("");

    try {
      const novaTriagem = await criarTriagem();
      if (!novaTriagem?.id_triagem) {
        throw new Error("A API não retornou uma nova pré-triagem válida.");
      }

      setTriagem(novaTriagem);
      setMensagens(
        Array.isArray(novaTriagem.mensagens) ? novaTriagem.mensagens : [],
      );
      setRascunho("");
    } catch (error) {
      setErro(obterMensagemErro(error));
    } finally {
      setReiniciando(false);
    }
  };

  const confirmarNovaConversa = () => {
    const mensagem =
      triagem?.status === "em_andamento"
        ? "A conversa atual será encerrada nesta tela. O histórico será mantido e uma nova conversa será iniciada."
        : triagemEmEmergencia
          ? "Um sinal de emergência foi identificado. Procure atendimento agora; uma nova conversa não substitui atendimento médico."
          : "Uma nova conversa será iniciada.";

    Alert.alert("Iniciar nova conversa?", mensagem, [
      { text: "Voltar", style: "cancel" },
      {
        text:
          triagem?.status === "em_andamento"
            ? "Encerrar e criar nova"
            : "Criar nova",
        style: triagem?.status === "em_andamento" ? "destructive" : "default",
        onPress: iniciarNovaConversa,
      },
    ]);
  };

  const triagemEmEmergencia = Boolean(triagem?.alerta_emergencia);
  const triagemConcluida =
    triagem?.status === "concluida" && !triagemEmEmergencia;
  const triagemCancelada = triagem?.status === "cancelada";
  const podeEnviar = Boolean(
    rascunho.trim() &&
    triagem?.status === "em_andamento" &&
    !enviando &&
    !reiniciando &&
    !triagemEmEmergencia,
  );

  return (
    <View style={styles.container}>
      <AppHeader
        telaAtiva="Chatbot"
        onNavigate={(rota) => navigation.navigate(rota)}
      />

      <View style={styles.titleBar}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Voltar ao início"
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={23} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.titleTextContainer}>
          <Text style={styles.title}>Pré-triagem com IA</Text>
          <Text style={styles.subtitle}>Assistente virtual ProntoVital</Text>
        </View>
        {triagem &&
        triagem.status === "em_andamento" &&
        !triagemEmEmergencia ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Encerrar conversa e criar uma nova"
            disabled={enviando || reiniciando}
            onPress={confirmarNovaConversa}
            style={styles.newConversationButton}
          >
            {reiniciando ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <>
                <Ionicons
                  name="refresh-outline"
                  size={17}
                  color={colors.primary}
                />
                <Text style={styles.newConversationText}>Nova</Text>
              </>
            )}
          </TouchableOpacity>
        ) : (
          <View style={styles.onlineIndicator} />
        )}
      </View>

      <KeyboardAvoidingView
        style={styles.chatArea}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={8}
      >
        {carregando ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.stateText}>Preparando sua conversa...</Text>
          </View>
        ) : !triagem ? (
          <View style={styles.centerState}>
            <View style={styles.stateIcon}>
              <Ionicons
                name="cloud-offline-outline"
                size={28}
                color={colors.textMuted}
              />
            </View>
            <Text style={styles.stateTitle}>Não foi possível abrir o chat</Text>
            <Text style={styles.stateText}>{erro}</Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={iniciarOuRetomarTriagem}
              style={styles.retryButton}
            >
              <Text style={styles.retryButtonText}>Tentar novamente</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.disclaimer}>
              <Ionicons
                name="information-circle-outline"
                size={19}
                color={colors.primaryText}
              />
              <Text style={styles.disclaimerText}>
                Esta conversa é uma orientação inicial e não substitui uma
                avaliação médica.
              </Text>
            </View>

            {triagemEmEmergencia && (
              <View
                accessibilityLiveRegion="assertive"
                style={styles.emergencyAlert}
              >
                <Ionicons name="warning" size={32} color={colors.error} />
                <View style={styles.alertTextContainer}>
                  <Text style={styles.emergencyTitle}>
                    SINAIS DE EMERGÊNCIA
                  </Text>
                  <Text style={styles.emergencyText}>
                    A conversa foi encerrada. Procure uma UPA ou pronto-socorro
                    imediatamente. Se necessário, ligue para o SAMU pelo 192.
                  </Text>
                </View>
              </View>
            )}

            <FlatList
              ref={listaRef}
              style={styles.messageListView}
              data={mensagens}
              keyExtractor={(item, index) =>
                String(item.id_mensagem || `${item.remetente}-${index}`)
              }
              renderItem={({ item }) => <Mensagem item={item} />}
              contentContainerStyle={styles.messageList}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() =>
                listaRef.current?.scrollToEnd({ animated: true })
              }
            />

            {triagemConcluida && (
              <View style={styles.completionCard}>
                <View style={styles.completionTitleRow}>
                  <Ionicons
                    name="checkmark-circle"
                    size={21}
                    color={colors.success}
                  />
                  <Text style={styles.completionTitle}>
                    Pré-triagem concluída
                  </Text>
                </View>
                {triagem.especialidades_sugeridas?.map((especialidade) => (
                  <View
                    key={especialidade.id_especialidade}
                    style={styles.specialtyItem}
                  >
                    <Text style={styles.specialtyName}>
                      {especialidade.nome}
                    </Text>
                    {especialidade.motivo ? (
                      <Text style={styles.specialtyReason}>
                        {especialidade.motivo}
                      </Text>
                    ) : null}

                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={`Agendar consulta em ${especialidade.nome}`}
                      onPress={() =>
                        navigation.navigate("Profissionais", {
                          idEspecialidade: especialidade.id_especialidade,
                          especialidadeNome: especialidade.nome,
                        })
                      }
                      style={styles.scheduleSpecialtyButton}
                    >
                      <Ionicons
                        name="calendar-outline"
                        size={16}
                        color={colors.background}
                      />
                      <Text style={styles.scheduleSpecialtyButtonText}>
                        Agendar com {especialidade.nome}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))}
                <Text style={styles.medicalNotice}>
                  {triagem.aviso_medico ||
                    "A sugestão é uma orientação inicial e não substitui uma avaliação médica."}
                </Text>
              </View>
            )}

            {erro ? (
              <View style={styles.errorBanner}>
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color={colors.error}
                />
                <Text style={styles.errorText}>{erro}</Text>
              </View>
            ) : null}

            {triagem.status === "em_andamento" && !triagemEmEmergencia ? (
              <View
                style={[
                  styles.composerContainer,
                  { paddingBottom: Math.max(insets.bottom, 12) },
                ]}
              >
                {enviando && (
                  <View style={styles.sendingIndicator}>
                    <ActivityIndicator size="small" color={colors.primary} />
                    <Text style={styles.sendingText}>Enviando mensagem...</Text>
                  </View>
                )}
                <View style={styles.composer}>
                  <TextInput
                    accessibilityLabel="Mensagem para o assistente"
                    style={styles.messageInput}
                    value={rascunho}
                    onChangeText={setRascunho}
                    placeholder="Escreva sua mensagem..."
                    placeholderTextColor={colors.textPlaceholder}
                    multiline
                    maxLength={2000}
                    editable={!enviando && !reiniciando}
                    returnKeyType="send"
                    blurOnSubmit={false}
                    onSubmitEditing={handleEnviar}
                  />
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Enviar mensagem"
                    disabled={!podeEnviar}
                    onPress={handleEnviar}
                    style={[
                      styles.sendButton,
                      !podeEnviar && styles.sendButtonDisabled,
                    ]}
                  >
                    {enviando ? (
                      <ActivityIndicator
                        size="small"
                        color={colors.background}
                      />
                    ) : (
                      <Ionicons
                        name="send"
                        size={18}
                        color={colors.background}
                      />
                    )}
                  </TouchableOpacity>
                </View>
                <Text style={styles.composerHint}>
                  Não informe dados pessoais sensíveis.
                </Text>
              </View>
            ) : (
              <View
                style={[
                  styles.finishedContainer,
                  { paddingBottom: Math.max(insets.bottom, 12) },
                ]}
              >
                <View
                  style={[
                    styles.finishedNotice,
                    triagemEmEmergencia && styles.emergencyFinishedNotice,
                  ]}
                >
                  <Ionicons
                    name={
                      triagemEmEmergencia
                        ? "warning"
                        : triagemCancelada
                          ? "close-circle-outline"
                          : "checkmark-circle-outline"
                    }
                    size={18}
                    color={
                      triagemEmEmergencia
                        ? colors.error
                        : triagemCancelada
                          ? colors.textMuted
                          : colors.success
                    }
                  />
                  <Text
                    style={[
                      styles.finishedNoticeText,
                      triagemCancelada && styles.cancelledNoticeText,
                      triagemEmEmergencia && styles.emergencyNoticeText,
                    ]}
                  >
                    {triagemEmEmergencia
                      ? "Conversa encerrada por segurança."
                      : triagemCancelada
                        ? "Conversa cancelada. O histórico foi mantido."
                        : "Esta conversa foi finalizada e não aceita novas mensagens."}
                  </Text>
                </View>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Iniciar nova conversa"
                  disabled={reiniciando}
                  onPress={confirmarNovaConversa}
                  style={styles.startNewConversationButton}
                >
                  {reiniciando ? (
                    <ActivityIndicator size="small" color={colors.background} />
                  ) : (
                    <>
                      <Ionicons
                        name="add-circle-outline"
                        size={20}
                        color={colors.background}
                      />
                      <Text style={styles.startNewConversationText}>
                        Iniciar nova conversa
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surfaceInput,
  },
  titleBar: {
    minHeight: 72,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
    marginRight: 12,
  },
  titleTextContainer: {
    flex: 1,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: "700",
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 3,
  },
  newConversationButton: {
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: 19,
    backgroundColor: colors.primarySoft,
    marginLeft: 8,
  },
  newConversationText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  chatArea: {
    flex: 1,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  stateIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  stateTitle: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 8,
  },
  stateText: {
    color: colors.textMuted,
    fontSize: 14,
    textAlign: "center",
    marginTop: 10,
    lineHeight: 20,
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.primary,
    marginTop: 20,
  },
  retryButtonText: {
    color: colors.background,
    fontSize: 14,
    fontWeight: "700",
  },
  disclaimer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.primarySoft,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  disclaimerText: {
    flex: 1,
    color: colors.primaryText,
    fontSize: 12,
    lineHeight: 17,
  },
  emergencyAlert: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginHorizontal: 14,
    marginTop: 14,
    padding: 18,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.errorBorder,
    backgroundColor: colors.errorBg,
  },
  alertTextContainer: {
    flex: 1,
  },
  emergencyTitle: {
    color: colors.error,
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 7,
  },
  emergencyText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 21,
  },
  messageList: {
    flexGrow: 1,
    justifyContent: "flex-end",
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 12,
  },
  messageListView: {
    flex: 1,
  },
  messageRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginBottom: 14,
  },
  assistantMessageRow: {
    justifyContent: "flex-start",
  },
  patientMessageRow: {
    justifyContent: "flex-end",
  },
  assistantAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primaryLight,
    marginRight: 8,
  },
  messageBubble: {
    maxWidth: "82%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 17,
  },
  assistantMessageBubble: {
    backgroundColor: colors.background,
    borderBottomLeftRadius: 5,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  patientMessageBubble: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 5,
  },
  messageText: {
    color: colors.textPrimary,
    fontSize: 14,
    lineHeight: 20,
  },
  patientMessageText: {
    color: colors.background,
  },
  completionCard: {
    marginHorizontal: 14,
    marginBottom: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.successBg,
    borderWidth: 1,
    borderColor: colors.successBorder,
  },
  completionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  completionTitle: {
    color: colors.success,
    fontSize: 14,
    fontWeight: "700",
  },
  specialtyItem: {
    marginTop: 6,
  },
  specialtyName: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: "700",
  },
  specialtyReason: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  scheduleSpecialtyButton: {
    marginTop: 8,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  scheduleSpecialtyButtonText: {
    color: colors.background,
    fontSize: 13,
    fontWeight: "700",
  },
  medicalNotice: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 10,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 14,
    marginBottom: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: colors.errorBg,
  },
  errorText: {
    flex: 1,
    color: colors.error,
    fontSize: 12,
    lineHeight: 17,
  },
  composerContainer: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  sendingIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  sendingText: {
    color: colors.textMuted,
    fontSize: 12,
  },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
  },
  messageInput: {
    flex: 1,
    maxHeight: 104,
    minHeight: 46,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceInput,
    color: colors.textPrimary,
    fontSize: 14,
    lineHeight: 20,
    textAlignVertical: "center",
  },
  sendButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  sendButtonDisabled: {
    backgroundColor: colors.textPlaceholder,
  },
  composerHint: {
    color: colors.textPlaceholder,
    fontSize: 10,
    marginTop: 6,
    marginLeft: 4,
  },
  finishedNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    backgroundColor: colors.background,
  },
  finishedContainer: {
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingBottom: 12,
  },
  emergencyFinishedNotice: {
    borderTopWidth: 0,
  },
  finishedNoticeText: {
    flex: 1,
    color: colors.success,
    fontSize: 12,
    lineHeight: 17,
  },
  cancelledNoticeText: {
    color: colors.textMuted,
  },
  emergencyNoticeText: {
    color: colors.error,
  },
  startNewConversationButton: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginHorizontal: 14,
    marginTop: 4,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  startNewConversationText: {
    color: colors.background,
    fontSize: 14,
    fontWeight: "700",
  },
});
