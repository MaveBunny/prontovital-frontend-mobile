import api from "../../../lib/api";

export async function criarTriagem() {
  const { data } = await api.post("/triagens");
  return data;
}

export async function carregarTriagemAtiva() {
  const { data: triagens } = await api.get("/triagens");

  if (!Array.isArray(triagens)) {
    throw new Error("Não foi possível carregar o histórico de pré-triagens.");
  }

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
