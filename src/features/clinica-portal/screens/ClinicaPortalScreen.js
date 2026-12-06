import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import AppHeader from "../../../shared/components/AppHeader";
import { atualizarPerfilUsuario } from "../../paciente/services/pacientesService";
import { useAuth } from "../../../core/auth/AuthContext";
import { colors } from "../../../shared/theme/colors";
import { limparDigitos, mascaraTelefone } from "../../../shared/utils/masks";
import {
  buscarClinica,
  cancelarAgendamentoClinica,
  listarAgendamentosClinica,
  listarMedicosClinica,
} from "../services/clinicaPortalService";
import { mensagemErro } from "../utils/clinicaPortalUtils";
import styles from "../styles/clinicaPortalStyles";
import ClinicaAgendaScreen from "./ClinicaAgendaScreen";
import ClinicaAgendamentosScreen from "./ClinicaAgendamentosScreen";
import ClinicaDisponibilidadeScreen from "./ClinicaDisponibilidadeScreen";
import ClinicaMedicosScreen from "./ClinicaMedicosScreen";
import ClinicaPerfilScreen from "./ClinicaPerfilScreen";
import ClinicaVisaoGeralScreen from "./ClinicaVisaoGeralScreen";

export default function ClinicaPortalScreen({ telaAtiva, navigation }) {
  const { usuario, atualizarUsuarioLocal } = useAuth();
  const idClinica = usuario?.id_clinica;
  const [clinica, setClinica] = useState(null);
  const [medicos, setMedicos] = useState([]);
  const [agendamentos, setAgendamentos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState("");
  const [editandoPerfil, setEditandoPerfil] = useState(false);
  const [salvandoPerfil, setSalvandoPerfil] = useState(false);
  const [erroPerfil, setErroPerfil] = useState("");
  const [sucessoPerfil, setSucessoPerfil] = useState("");
  const [formPerfil, setFormPerfil] = useState({
    nome: "",
    email: "",
    telefone: "",
    endereco: "",
    cidade: "",
    estado: "",
  });

  const carregarDados = useCallback(async (refresh = false) => {
    if (!idClinica) {
      setErro("A sessão não contém o identificador da clínica.");
      setCarregando(false);
      return;
    }
    if (refresh) setAtualizando(true);
    else setCarregando(true);
    setErro("");
    try {
      const [clinicaData, medicosData, agendamentosData] = await Promise.all([
        buscarClinica(idClinica),
        listarMedicosClinica(idClinica),
        listarAgendamentosClinica(idClinica),
      ]);
      setClinica(clinicaData);
      setMedicos(medicosData);
      setAgendamentos(agendamentosData);
    } catch (error) {
      setErro(mensagemErro(error, "Não foi possível carregar os dados da clínica."));
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, [idClinica]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  function abrirEdicaoPerfil() {
    const usuarioClinica = clinica?.User || usuario || {};
    setFormPerfil({
      nome: usuarioClinica.nome || "",
      email: usuarioClinica.email || "",
      telefone: mascaraTelefone(usuarioClinica.telefone),
      endereco: usuarioClinica.endereco || "",
      cidade: usuarioClinica.cidade || "",
      estado: usuarioClinica.estado || "",
    });
    setErroPerfil("");
    setSucessoPerfil("");
    setEditandoPerfil(true);
  }

  async function salvarPerfil() {
    if (!formPerfil.nome.trim() || !formPerfil.email.trim()) {
      setErroPerfil("Nome e e-mail são obrigatórios.");
      return;
    }

    setSalvandoPerfil(true);
    setErroPerfil("");
    setSucessoPerfil("");
    const payload = {
      nome: formPerfil.nome.trim(),
      email: formPerfil.email.trim(),
      telefone: limparDigitos(formPerfil.telefone),
      endereco: formPerfil.endereco.trim(),
      cidade: formPerfil.cidade.trim(),
      estado: formPerfil.estado.trim().toUpperCase(),
    };

    try {
      await atualizarPerfilUsuario(payload);
      await atualizarUsuarioLocal(payload);
      setClinica((atual) =>
        atual
          ? {
              ...atual,
              User: { ...(atual.User || {}), ...payload },
            }
          : atual,
      );
      setEditandoPerfil(false);
      setSucessoPerfil("Perfil atualizado com sucesso.");
    } catch (error) {
      setErroPerfil(
        mensagemErro(error, "Não foi possível atualizar o perfil da clínica."),
      );
    } finally {
      setSalvandoPerfil(false);
    }
  }

  function cancelarEdicaoPerfil() {
    setEditandoPerfil(false);
    setErroPerfil("");
  }

  function cancelarAgendamento(agendamento) {
    Alert.alert(
      "Cancelar agendamento",
      "Deseja cancelar este agendamento?",
      [
        { text: "Manter", style: "cancel" },
        {
          text: "Cancelar consulta",
          style: "destructive",
          onPress: async () => {
            try {
              await cancelarAgendamentoClinica(agendamento);
              await carregarDados(true);
            } catch (error) {
              Alert.alert(
                "Não foi possível cancelar",
                mensagemErro(error, "Tente novamente mais tarde."),
              );
            }
          },
        },
      ],
    );
  }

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
