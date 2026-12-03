import api from "../../../core/api/httpClient";

export async function listarTriagensPaciente() {
  const { data } = await api.get("/triagens");

  if (!Array.isArray(data)) {
    throw new Error("Não foi possível carregar o histórico de pré-triagens.");
  }

  return data;
}

export async function carregarTriagemDetalhada(idTriagem) {
  const { data } = await api.get(`/triagens/${idTriagem}`);

  if (!data?.id_triagem) {
    throw new Error("A API não retornou os detalhes da pré-triagem.");
  }

  return data;
}

export async function criarTriagem() {
  const { data } = await api.post("/triagens");
  return data;
}

export async function carregarTriagemAtiva() {
  const triagens = await listarTriagensPaciente();

  const triagemAtiva = triagens
    .filter(
      (triagem) => triagem.status === "em_andamento" && triagem.id_triagem,
    )
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
        Number(b.id_triagem) - Number(a.id_triagem),
    )[0];

  if (triagemAtiva) {
    const { data } = await api.get(`/triagens/${triagemAtiva.id_triagem}`);
    return data;
  }

  return criarTriagem();
}

export async function enviarMensagemTriagem(idTriagem, mensagem) {
  const { data } = await api.post(
    `/triagens/${idTriagem}/mensagens`,
    { mensagem },
  );
  return data;
}
