import api from "../../../core/api/httpClient";

export const clinicaService = {
  async listar(busca = "") {
    const params = busca?.trim() ? { busca: busca.trim() } : {};
    const { data } = await api.get("/clinicas", { params });
    return data;
  },

  async obterPorId(idClinica) {
    const { data } = await api.get(`/clinicas/${idClinica}`);
    return data;
  },
};
