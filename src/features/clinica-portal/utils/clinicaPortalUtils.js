export const DIAS_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const DIAS_COMPLETOS = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];
export const OPCOES_HORARIO = Array.from({ length: 48 }, (_, indice) => {
  const minutos = indice * 30;
  const hora = String(Math.floor(minutos / 60)).padStart(2, "0");
  const minuto = String(minutos % 60).padStart(2, "0");
  return `${hora}:${minuto}`;
});

export function mensagemErro(error, fallback) {
  return (
    error?.response?.data?.erro ||
    error?.response?.data?.mensagem ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

export function dataIso(data = new Date()) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

function dataLocal(valor) {
  const parteData = String(valor || "").split("T")[0];
  const [ano, mes, dia] = parteData.split("-").map(Number);
  if (!ano || !mes || !dia) return null;
  return new Date(ano, mes - 1, dia);
}

export function formatarData(valor, opcoes = {}) {
  const data = dataLocal(valor);
  return data
    ? data.toLocaleDateString("pt-BR", opcoes)
    : "--/--/----";
}

export function formatarHora(valor) {
  return valor ? String(valor).slice(0, 5) : "--:--";
}

export function statusAgendamento(status) {
  const normalizado = String(status || "").trim().toLowerCase();
  if (normalizado === "cancelado") return "Cancelado";
  if (
    normalizado === "concluído" ||
    normalizado === "concluido" ||
    normalizado === "realizado"
  ) {
    return "Concluído";
  }
  if (normalizado === "pendente" || normalizado === "agendado") {
    return "Pendente";
  }
  return "Confirmado";
}

export function minutosHora(valor) {
  const [hora, minuto] = String(valor).split(":").map(Number);
  return hora * 60 + minuto;
}

export function diasDoCalendario(data, modo) {
  const referencia = new Date(data.getFullYear(), data.getMonth(), data.getDate());
  let inicio;
  let quantidade;

  if (modo === "Semana") {
    inicio = new Date(referencia);
    inicio.setDate(inicio.getDate() - inicio.getDay());
    quantidade = 7;
  } else {
    inicio = new Date(referencia.getFullYear(), referencia.getMonth(), 1);
    inicio.setDate(inicio.getDate() - inicio.getDay());
    quantidade = 42;
  }

  return Array.from({ length: quantidade }, (_, indice) => {
    const dia = new Date(inicio);
    dia.setDate(inicio.getDate() + indice);
    return dia;
  });
}

export function tituloMes(data) {
  return data.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
}

export function iniciaisNome(nome) {
  return String(nome || "Médico")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0))
    .join("")
    .toUpperCase();
}
