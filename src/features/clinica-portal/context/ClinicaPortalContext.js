import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Alert } from "react-native";
import { atualizarPerfilUsuario } from "../../paciente/services/pacientesService";
import { useAuth } from "../../../core/auth/AuthContext";
import { limparDigitos, mascaraTelefone } from "../../../shared/utils/masks";
import {
  buscarClinica,
  cancelarAgendamentoClinica,
  listarAgendamentosClinica,
  listarMedicosClinica,
} from "../services/clinicaPortalService";
import { mensagemErro } from "../utils/clinicaPortalUtils";

const ClinicaPortalContext = createContext(null);

export function ClinicaPortalProvider({ children }) {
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

  const carregarDados = useCallback(
    async (refresh = false) => {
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
        setErro(
          mensagemErro(error, "Não foi possível carregar os dados da clínica."),
        );
      } finally {
        setCarregando(false);
        setAtualizando(false);
      }
    },
    [idClinica],
  );

  useEffect(() => {
    let ativo = true;
    async function inicializar() {
      if (!idClinica) {
        if (ativo) {
          setErro("A sessão não contém o identificador da clínica.");
          setCarregando(false);
        }
        return;
      }
      try {
        const [clinicaData, medicosData, agendamentosData] = await Promise.all([
          buscarClinica(idClinica),
          listarMedicosClinica(idClinica),
          listarAgendamentosClinica(idClinica),
        ]);
        if (ativo) {
          setClinica(clinicaData);
          setMedicos(medicosData);
          setAgendamentos(agendamentosData);
          setErro("");
        }
      } catch (error) {
        if (ativo) {
          setErro(
            mensagemErro(error, "Não foi possível carregar os dados da clínica."),
          );
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }
    inicializar();
    return () => {
      ativo = false;
    };
  }, [idClinica]);

  const abrirEdicaoPerfil = useCallback(() => {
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
  }, [clinica, usuario]);

  const salvarPerfil = useCallback(async () => {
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
  }, [atualizarUsuarioLocal, formPerfil]);

  const cancelarEdicaoPerfil = useCallback(() => {
    setEditandoPerfil(false);
    setErroPerfil("");
  }, []);

  const cancelarAgendamento = useCallback(
    (agendamento) => {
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
    },
    [carregarDados],
  );

  return (
    <ClinicaPortalContext.Provider
      value={{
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
      }}
    >
      {children}
    </ClinicaPortalContext.Provider>
  );
}

export function useClinicaPortal() {
  const context = useContext(ClinicaPortalContext);
  if (!context) {
    throw new Error(
      "useClinicaPortal deve ser utilizado dentro de ClinicaPortalProvider",
    );
  }
  return context;
}
