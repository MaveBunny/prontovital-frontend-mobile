import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { atualizarPerfilUsuario } from "../../paciente/services/pacientesService";
import { useAuth } from "../../../core/auth/AuthContext";
import { limparDigitos, mascaraTelefone } from "../../../shared/utils/masks";
import { profissionalService } from "../services/profissionaisService";
import {
  dataDoAgendamento,
  dataIso,
  mensagemErro,
  obterDiasCalendario,
} from "../utils/profissionalUtils";

const ProfissionalPortalContext = createContext(null);

function idProfissionalDaSessao(usuario) {
  return (
    usuario?.id_profissional ||
    usuario?.Profissional?.id_profissional ||
    usuario?.profissional?.id_profissional ||
    null
  );
}

function pertenceAoUsuario(profissional, usuario, idDireto) {
  if (
    idDireto &&
    String(profissional.id_profissional) === String(idDireto)
  ) {
    return true;
  }
  if (
    usuario?.id_user &&
    String(profissional.User?.id_user || profissional.id_user) ===
      String(usuario.id_user)
  ) {
    return true;
  }
  const email = String(usuario?.email || "").trim().toLowerCase();
  return (
    email &&
    String(profissional.User?.email || "").trim().toLowerCase() === email
  );
}

export function ProfissionalPortalProvider({ children }) {
  const { usuario, atualizarUsuarioLocal } = useAuth();
  const [idProfissional, setIdProfissional] = useState(() =>
    idProfissionalDaSessao(usuario),
  );
  const [profissional, setProfissional] = useState(null);
  const [carregandoIdentidade, setCarregandoIdentidade] = useState(true);
  const [erroIdentidade, setErroIdentidade] = useState("");
  const [avisoPerfil, setAvisoPerfil] = useState("");
  const [tentativaIdentidade, setTentativaIdentidade] = useState(0);

  const [agendamentos, setAgendamentos] = useState([]);
  const [carregandoAgendamentos, setCarregandoAgendamentos] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erroAgendamentos, setErroAgendamentos] = useState("");

  const [modoCalendario, setModoCalendario] = useState("Semana");
  const [dataSelecionada, setDataSelecionada] = useState(() => new Date());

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

  useEffect(() => {
    let ativo = true;
    const idDireto = idProfissionalDaSessao(usuario);

    async function carregarIdentidade() {
      try {
        let encontrado;
        if (idDireto) {
          const resultado = await profissionalService.obterPorId(idDireto);
          encontrado = resultado?.profissional || resultado;
        } else {
          const lista = await profissionalService.listar();
          if (!Array.isArray(lista)) {
            throw new Error("A API não devolveu a lista de profissionais.");
          }
          encontrado = lista.find((item) =>
            pertenceAoUsuario(item, usuario, idDireto),
          );
        }

        if (encontrado) {
          if (ativo) {
            setProfissional(encontrado);
            setIdProfissional(encontrado.id_profissional || idDireto);
            setErroIdentidade("");
            setAvisoPerfil("");
          }
        } else if (!idDireto) {
          throw new Error(
            "Não foi possível identificar seu cadastro de profissional. Entre novamente.",
          );
        } else if (ativo) {
          setProfissional({ id_profissional: idDireto, User: usuario });
          setIdProfissional(idDireto);
          setErroIdentidade("");
          setAvisoPerfil(
            "Os dados profissionais complementares não puderam ser carregados.",
          );
        }
      } catch (error) {
        if (!ativo) return;
        if (idDireto) {
          setProfissional({ id_profissional: idDireto, User: usuario });
          setIdProfissional(idDireto);
          setErroIdentidade("");
          setAvisoPerfil(
            mensagemErro(
              error,
              "Os dados profissionais complementares não puderam ser carregados.",
            ),
          );
        } else {
          setErroIdentidade(
            mensagemErro(
              error,
              "Não foi possível identificar seu cadastro de profissional.",
            ),
          );
        }
      } finally {
        if (ativo) setCarregandoIdentidade(false);
      }
    }

    carregarIdentidade();
    return () => {
      ativo = false;
    };
  }, [tentativaIdentidade, usuario]);

  const carregarAgendamentos = useCallback(
    async (refresh = false) => {
      if (!idProfissional) return;
      if (refresh) setAtualizando(true);
      else setCarregandoAgendamentos(true);
      setErroAgendamentos("");
      try {
        setAgendamentos(
          await profissionalService.listarAgendamentos(idProfissional),
        );
      } catch (error) {
        setErroAgendamentos(
          mensagemErro(
            error,
            "Não foi possível carregar seus agendamentos.",
          ),
        );
      } finally {
        setCarregandoAgendamentos(false);
        setAtualizando(false);
      }
    },
    [idProfissional],
  );

  useEffect(() => {
    if (!idProfissional) return undefined;
    let ativo = true;

    async function inicializarAgendamentos() {
      try {
        const lista = await profissionalService.listarAgendamentos(idProfissional);
        if (ativo) {
          setAgendamentos(lista);
          setErroAgendamentos("");
        }
      } catch (error) {
        if (ativo) {
          setErroAgendamentos(
            mensagemErro(
              error,
              "Não foi possível carregar seus agendamentos.",
            ),
          );
        }
      } finally {
        if (ativo) setCarregandoAgendamentos(false);
      }
    }

    inicializarAgendamentos();
    return () => {
      ativo = false;
    };
  }, [idProfissional]);

  const agendamentosOrdenados = useMemo(
    () =>
      [...agendamentos].sort((a, b) => {
        const dataA = `${dataDoAgendamento(a)} ${a.horario_agendamento || ""}`;
        const dataB = `${dataDoAgendamento(b)} ${b.horario_agendamento || ""}`;
        return dataA.localeCompare(dataB);
      }),
    [agendamentos],
  );

  const diasCalendario = useMemo(
    () => obterDiasCalendario(dataSelecionada, modoCalendario),
    [dataSelecionada, modoCalendario],
  );

  const isoSelecionado = dataIso(dataSelecionada);

  const agendamentosDoDia = useMemo(
    () =>
      agendamentosOrdenados.filter(
        (item) => dataDoAgendamento(item) === isoSelecionado,
      ),
    [agendamentosOrdenados, isoSelecionado],
  );

  const perfilBasico = useMemo(() => {
    const usuarioPerfil = profissional?.User || usuario || {};
    return {
      nome: usuarioPerfil.nome || "",
      email: usuarioPerfil.email || "",
      telefone: usuarioPerfil.telefone || "",
      endereco: usuarioPerfil.endereco || "",
      cidade: usuarioPerfil.cidade || "",
      estado: usuarioPerfil.estado || "",
    };
  }, [profissional, usuario]);

  const moverPeriodo = useCallback(
    (direcao) => {
      setDataSelecionada((atual) => {
        const proxima = new Date(atual);
        if (modoCalendario === "Semana") {
          proxima.setDate(proxima.getDate() + direcao * 7);
        } else {
          const diaDoMes = proxima.getDate();
          proxima.setDate(1);
          proxima.setMonth(proxima.getMonth() + direcao);
          proxima.setDate(
            Math.min(
              diaDoMes,
              new Date(
                proxima.getFullYear(),
                proxima.getMonth() + 1,
                0,
              ).getDate(),
            ),
          );
        }
        return proxima;
      });
    },
    [modoCalendario],
  );

  const abrirEdicaoPerfil = useCallback(() => {
    setFormPerfil({
      ...perfilBasico,
      telefone: mascaraTelefone(perfilBasico.telefone),
    });
    setErroPerfil("");
    setSucessoPerfil("");
    setEditandoPerfil(true);
  }, [perfilBasico]);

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
      setProfissional((atual) =>
        atual
          ? {
              ...atual,
              User: { ...(atual.User || {}), ...payload },
            }
          : atual,
      );
      setFormPerfil((atual) => ({
        ...atual,
        telefone: mascaraTelefone(atual.telefone),
      }));
      setEditandoPerfil(false);
      setSucessoPerfil("Perfil atualizado com sucesso.");
    } catch (error) {
      setErroPerfil(
        mensagemErro(error, "Não foi possível atualizar seu perfil."),
      );
    } finally {
      setSalvandoPerfil(false);
    }
  }, [atualizarUsuarioLocal, formPerfil]);

  const cancelarEdicaoPerfil = useCallback(() => {
    setEditandoPerfil(false);
    setErroPerfil("");
  }, []);

  const recarregarIdentidade = useCallback(() => {
    setTentativaIdentidade((valor) => valor + 1);
  }, []);

  return (
    <ProfissionalPortalContext.Provider
      value={{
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
      }}
    >
      {children}
    </ProfissionalPortalContext.Provider>
  );
}

export function useProfissionalPortal() {
  const context = useContext(ProfissionalPortalContext);
  if (!context) {
    throw new Error(
      "useProfissionalPortal deve ser utilizado dentro de ProfissionalPortalProvider",
    );
  }
  return context;
}
