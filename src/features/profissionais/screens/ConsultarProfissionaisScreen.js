import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Modal,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Keyboard,
  Platform,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  cadastrarProfissionalAdmin,
  listarEspecialidades,
  listarProfissionais,
} from '../services/profissionaisApi';
import api from '../../../core/api/httpClient';
import AgendarConsultaModal from '../../agendamentos/components/AgendarConsultaModal';
import { useAuth } from '../../../core/auth/AuthContext';
import AppHeader from '../../../shared/components/AppHeader';
import Button from '../../../shared/components/Button';
import { colors } from '../../../shared/theme/colors';
import {
  limparDigitos,
  mascaraCPF,
  mascaraTelefone,
} from '../../../shared/utils/masks';

const FORM_PROF_INICIAL = {
  nome: '',
  crm: '',
  cpf: '',
  telefone: '',
  email: '',
  senha: '',
  id_clinica: '',
  id_especialidade: '1',
};

function mensagemDeErro(erro) {
  if (erro?.response?.status === 401) return 'Sua sessão terminou. Entre novamente.';
  if (erro?.response?.status === 403) return 'Seu perfil não tem acesso a esta consulta.';
  if (erro?.code === 'ECONNABORTED') return 'A API demorou para responder. Tente novamente.';
  return 'Não foi possível carregar os dados. Confira a conexão e tente novamente.';
}

function useLista(carregar, manterDados = false) {
  const [estado, setEstado] = useState({ dados: [], carregando: true, erro: '', jaConsultou: false });
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    if (!carregar) return;
    const controle = new AbortController();
    setEstado(anterior => ({ ...anterior, dados: manterDados ? anterior.dados : [], carregando: true, erro: '' }));
    carregar(controle.signal)
      .then(dados => {
        if (!controle.signal.aborted) setEstado({ dados, carregando: false, erro: '', jaConsultou: true });
      })
      .catch(erro => {
        if (!controle.signal.aborted) setEstado({ dados: [], carregando: false, erro: mensagemDeErro(erro), jaConsultou: true });
      });
    return () => controle.abort();
  }, [carregar, manterDados, tentativa]);
  return { ...estado, repetir: () => setTentativa(n => n + 1) };
}

export default function ProfissionaisScreen({
  route,
  navigation,
  filtroInicialClinica = '',
}) {
  const { usuario } = useAuth();
  const navegarPara = tela => navigation?.navigate?.(tela);

  const perfil = String(usuario?.perfil || usuario?.tipo || '').trim().toLowerCase();
  const paciente = perfil === 'paciente';
  const administrador = perfil === 'admin';
  if (!paciente && !administrador) {
    return (
      <View style={styles.safeArea}>
        <AppHeader telaAtiva="Profissionais" onNavigate={navegarPara} />
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>Esta consulta é destinada a pacientes e administradores.</Text>
          <Button variant="secondary" onPress={() => navigation?.goBack?.()}>Voltar</Button>
        </View>
      </View>
    );
  }

  const nome = route?.params?.clinicaNome || filtroInicialClinica || '';
  const id = route?.params?.idClinica ?? null;
  const idEspecialidadeInicial = route?.params?.idEspecialidade ?? null;
  const especialidadeNomeInicial = route?.params?.especialidadeNome || '';
  return (
    <View style={styles.safeArea}>
      <AppHeader telaAtiva="Profissionais" onNavigate={navegarPara} />
      <ConsultaDoPaciente
        key={JSON.stringify([id, nome, idEspecialidadeInicial])}
        nomeClinica={nome}
        idClinica={id}
        idEspecialidadeInicial={idEspecialidadeInicial}
        especialidadeNomeInicial={especialidadeNomeInicial}
        mostrarBotaoNovoProfissional={administrador}
        pacienteId={usuario?.id_paciente}
        podeAgendar={paciente}
      />
    </View>
  );
}

function ConsultaDoPaciente({
  nomeClinica,
  idClinica,
  idEspecialidadeInicial = null,
  especialidadeNomeInicial = '',
  mostrarBotaoNovoProfissional,
  pacienteId,
  podeAgendar,
}) {
  const [clinica, setClinica] = useState((nomeClinica || idClinica != null) ? { nome: nomeClinica, id: idClinica } : null);
  const [profissionalSelecionado, setProfissionalSelecionado] = useState(null);
  const [termoBusca, setTermoBusca] = useState('');
  const [dropdownEspecialidadeAberto, setDropdownEspecialidadeAberto] = useState(false);
  const [filtros, setFiltros] = useState({ busca: '', idEspecialidade: idEspecialidadeInicial, atualizar: false });

  const [modalNovoProfAberto, setModalNovoProfAberto] = useState(false);
  const [clinicasDisponiveis, setClinicasDisponiveis] = useState([]);
  const [carregandoClinicasModal, setCarregandoClinicasModal] = useState(false);
  const [salvandoProf, setSalvandoProf] = useState(false);
  const [erroFormProf, setErroFormProf] = useState('');
  const [seletorFormAtivo, setSeletorFormAtivo] = useState(null);
  const [formProf, setFormProf] = useState(FORM_PROF_INICIAL);
  const carregar = useCallback(async signal => {
    const dados = await listarProfissionais({
      busca: filtros.busca || clinica?.nome || '',
      idEspecialidade: filtros.idEspecialidade,
    }, signal);
    if (!clinica) return dados;
    return dados.filter(p => p.Clinicas?.some(c => clinica.id != null
      ? String(c.id_clinica) === String(clinica.id)
      : c.User?.nome?.trim().toLowerCase() === clinica.nome.trim().toLowerCase()));
  }, [clinica, filtros]);
  const lista = useLista(carregar, filtros.atualizar);
  const catalogo = useLista(lista.jaConsultou ? listarEspecialidades : null);

  const buscar = () => {
    Keyboard.dismiss();
    setFiltros(f => ({ ...f, busca: termoBusca.trim(), atualizar: false }));
  };
  const selecionarEspecialidade = idEspecialidade => {
    Keyboard.dismiss();
    setFiltros(f => ({ ...f, idEspecialidade, atualizar: false }));
    setDropdownEspecialidadeAberto(false);
  };
  const handleRemoverFiltroClinica = () => {
    setClinica(null);
    setFiltros(f => ({ ...f, atualizar: false }));
  };
  const limparFiltros = () => {
    setClinica(null);
    setTermoBusca('');
    setDropdownEspecialidadeAberto(false);
    setFiltros({ busca: '', idEspecialidade: null, atualizar: false });
  };

  const abrirModalNovoProfissional = async () => {
    setErroFormProf('');
    const idEspInicial =
      catalogo.dados.length > 0
        ? String(catalogo.dados[0].id_especialidade)
        : '1';
    setFormProf({
      ...FORM_PROF_INICIAL,
      id_especialidade: idEspInicial,
    });
    setModalNovoProfAberto(true);
    setCarregandoClinicasModal(true);
    try {
      const { data } = await api.get('/clinicas');
      const lista = Array.isArray(data)
        ? data.map((c) => ({
            id_clinica: String(c.id_clinica),
            nome: c.User?.nome?.trim() || `Clínica #${c.id_clinica}`,
          }))
        : [];
      setClinicasDisponiveis(lista);
      if (lista.length > 0) {
        const clinicaPreSelecionada =
          clinica?.id != null
            ? String(clinica.id)
            : lista[0].id_clinica;
        setFormProf((prev) => ({
          ...prev,
          id_clinica: clinicaPreSelecionada,
        }));
      }
    } catch {
      setClinicasDisponiveis([]);
    } finally {
      setCarregandoClinicasModal(false);
    }
  };

  const fecharModalNovoProfissional = () => {
    if (salvandoProf) return;
    setSeletorFormAtivo(null);
    setModalNovoProfAberto(false);
    setErroFormProf('');
  };

  const handleCadastrarProfissional = async () => {
    setErroFormProf('');

    if (!formProf.nome.trim()) {
      setErroFormProf('Informe o nome completo do profissional.');
      return;
    }
    if (!formProf.crm.trim()) {
      setErroFormProf('Informe o CRM (ex: PE-00000).');
      return;
    }
    if (limparDigitos(formProf.cpf).length !== 11) {
      setErroFormProf('Informe um CPF com 11 dígitos.');
      return;
    }
    if (!limparDigitos(formProf.telefone)) {
      setErroFormProf('Informe o telefone do profissional.');
      return;
    }
    if (!formProf.email.trim()) {
      setErroFormProf('Informe o e-mail de acesso.');
      return;
    }
    if (!formProf.senha || formProf.senha.length < 6) {
      setErroFormProf('A senha de acesso deve ter no mínimo 6 caracteres.');
      return;
    }

    setSalvandoProf(true);
    try {
      await cadastrarProfissionalAdmin(formProf);
      setSeletorFormAtivo(null);
      setModalNovoProfAberto(false);
      setFiltros((f) => ({ ...f, atualizar: true }));
      lista.repetir();
    } catch (err) {
      const msg =
        err.response?.data?.mensagem ||
        err.response?.data?.erro ||
        err.response?.data?.message ||
        'Erro ao cadastrar profissional no banco de dados.';
      setErroFormProf(msg);
    } finally {
      setSalvandoProf(false);
    }
  };

  const nomeClinicaSelecionadaForm =
    clinicasDisponiveis.find(
      (c) => String(c.id_clinica) === String(formProf.id_clinica)
    )?.nome ||
    (carregandoClinicasModal
      ? 'Carregando clínicas...'
      : 'Nenhuma clínica selecionada');

  const nomeEspecialidadeSelecionadaForm =
    catalogo.dados.find(
      (e) => String(e.id_especialidade) === String(formProf.id_especialidade)
    )?.nome || 'Clínica Geral';
  const especialidades = [{ id_especialidade: null, nome: 'Todas as especialidades' }, ...catalogo.dados];
  const especialidadeSelecionada = filtros.idEspecialidade == null
    ? 'Todas as especialidades'
    : catalogo.dados.find(e => String(e.id_especialidade) === String(filtros.idEspecialidade))?.nome
      || especialidadeNomeInicial
      || 'Especialidade selecionada';

  const renderCardProfissional = ({ item }) => {
    const nome = item.User?.nome || 'Profissional';
    const especialidade = item.Especialidade?.nome || catalogo.dados.find(
      e => String(e.id_especialidade) === String(item.id_especialidade)
    )?.nome || 'Especialidade não informada';
    const conselho = item.conselho ? `${item.conselho}: ${item.registro_profissional || ''}` : '';
    const clinicasNomes = Array.isArray(item.Clinicas)
      ? item.Clinicas.map((c) => c.User?.nome).filter(Boolean).join(', ')
      : '';

    return (
      <View style={styles.card}>
        <View style={styles.cardRow}>
          <View style={styles.avatar}>
            <Feather name="user" size={30} color={colors.primary} />
          </View>

          <View style={styles.cardInfo}>
            <Text style={styles.nomeProfissional}>{nome}</Text>
            <View style={styles.badgeEspecialidade}>
              <Text style={styles.badgeEspecialidadeTexto}>{especialidade}</Text>
            </View>
            {conselho ? <Text style={styles.conselhoText}>{conselho}</Text> : null}
            <View style={styles.clinicaRow}>
              <Feather name="home" size={14} color={colors.primary} />
              <Text style={styles.clinicaText}>{clinicasNomes || 'Clínica não informada'}</Text>
            </View>
          </View>
        </View>
        {podeAgendar ? (
          <Button
            leftIcon="calendar"
            onPress={() => setProfissionalSelecionado(item)}
            style={styles.agendarButton}
          >
            Agendar consulta
          </Button>
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.content}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.headerTitulo}>Profissionais</Text>
        <Text style={styles.headerSubtitle}>
          Encontre especialistas disponíveis nas clínicas credenciadas.
        </Text>
        {mostrarBotaoNovoProfissional ? (
          <Button
            leftIcon="plus"
            onPress={abrirModalNovoProfissional}
            style={styles.newProfessionalButton}
          >
            Novo Profissional
          </Button>
        ) : null}

        {clinica ? (
          <View style={styles.filtroAtivoContainer}>
            <Text style={styles.filtroAtivoLabel}>Filtrando por clínica:</Text>
            <View style={styles.tagClinica}>
              <Text style={styles.tagClinicaTexto} numberOfLines={1}>
                {clinica.nome || 'Clínica selecionada'}
              </Text>
              <TouchableOpacity
                onPress={handleRemoverFiltroClinica}
                style={styles.removerTagBotao}
                accessibilityRole="button"
                accessibilityLabel="Remover filtro de clínica"
              >
                <Text style={styles.removerTagTexto}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
        <View style={styles.searchBox}>
          <Feather name="search" size={19} color={colors.textPlaceholder} />
          <TextInput
            accessibilityLabel="Buscar por profissional ou clínica"
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={setTermoBusca}
            onSubmitEditing={buscar}
            placeholder="Buscar por profissional ou clínica..."
            placeholderTextColor={colors.textPlaceholder}
            returnKeyType="search"
            style={styles.searchInput}
            value={termoBusca}
          />
        </View>
        <Text style={styles.rotuloEspecialidade}>Especialidade</Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`Especialidade: ${especialidadeSelecionada}`}
          accessibilityState={{
            expanded: dropdownEspecialidadeAberto,
            disabled: catalogo.carregando || !!catalogo.erro,
          }}
          disabled={catalogo.carregando || !!catalogo.erro}
          onPress={() => setDropdownEspecialidadeAberto(true)}
          style={[styles.dropdownTrigger, (catalogo.carregando || !!catalogo.erro) && styles.dropdownDisabled]}
        >
          <Text style={styles.dropdownTriggerText} numberOfLines={1}>{especialidadeSelecionada}</Text>
          <Feather name="chevron-down" size={20} color={colors.textMuted} />
        </TouchableOpacity>
        {lista.jaConsultou && catalogo.carregando && <Text style={styles.emptySub}>Carregando especialidades…</Text>}
        {!!catalogo.erro && (
          <View>
            <Text style={styles.emptySub} accessibilityLiveRegion="polite">Especialidades: {catalogo.erro}</Text>
            <Button variant="secondary" onPress={catalogo.repetir} style={styles.actionButton}>
              Recarregar especialidades
            </Button>
          </View>
        )}
      </View>

      {lista.carregando && (!filtros.atualizar || lista.dados.length === 0) ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0284C7" />
          <Text style={styles.loadingTexto}>Carregando profissionais...</Text>
        </View>
      ) : lista.erro ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptySub} accessibilityLiveRegion="polite">{lista.erro}</Text>
          <Button onPress={lista.repetir}>Tentar novamente</Button>
        </View>
      ) : (
        <FlatList
          data={lista.dados}
          keyExtractor={(item) => String(item.id_profissional)}
          renderItem={renderCardProfissional}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={lista.carregando && filtros.atualizar}
              onRefresh={() => setFiltros(f => ({ ...f, atualizar: true }))}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}></Text>
              <Text style={styles.emptyTitle}>Nenhum profissional encontrado</Text>
              <Text style={styles.emptySub}>
                Nenhum resultado para os critérios atuais.
              </Text>
              {(clinica || filtros.busca || filtros.idEspecialidade != null) ? (
                <Button variant="secondary" onPress={limparFiltros}>Limpar filtros</Button>
              ) : null}
            </View>
          }
        />
      )}
      {dropdownEspecialidadeAberto ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setDropdownEspecialidadeAberto(false)}
        >
          <View style={styles.dropdownBackdrop}>
            <Pressable
              style={StyleSheet.absoluteFill}
              accessibilityRole="button"
              accessibilityLabel="Fechar seleção de especialidade"
              onPress={() => setDropdownEspecialidadeAberto(false)}
            />
            <View style={styles.dropdownPanel}>
              <View style={styles.dropdownHeader}>
                <Text style={styles.dropdownTitle}>Selecione uma especialidade</Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Fechar"
                  onPress={() => setDropdownEspecialidadeAberto(false)}
                  style={styles.dropdownClose}
                >
                  <Feather name="x" size={22} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
              <FlatList
                data={especialidades}
                keyExtractor={item => String(item.id_especialidade ?? 'todas')}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => {
                  const selecionada = item.id_especialidade === filtros.idEspecialidade;
                  return (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityState={{ selected: selecionada }}
                      onPress={() => selecionarEspecialidade(item.id_especialidade)}
                      style={[styles.dropdownOption, selecionada && styles.dropdownOptionSelected]}
                    >
                      <Text style={[
                        styles.dropdownOptionText,
                        selecionada && styles.dropdownOptionTextSelected,
                      ]}>
                        {item.nome}
                      </Text>
                      {selecionada ? <Feather name="check" size={18} color={colors.primary} /> : null}
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          </View>
        </Modal>
      ) : null}
      {profissionalSelecionado ? (
        <AgendarConsultaModal
          visible
          profissional={profissionalSelecionado}
          pacienteId={pacienteId}
          clinicaInicial={clinica}
          onClose={() => setProfissionalSelecionado(null)}
        />
      ) : null}

      {/* Modal Vincular Profissional (Admin) */}
      {modalNovoProfAberto ? (
        <Modal
          visible
          transparent
          animationType="slide"
          onRequestClose={() => {
            if (seletorFormAtivo) {
              setSeletorFormAtivo(null);
            } else {
              fecharModalNovoProfissional();
            }
          }}
        >
          <KeyboardAvoidingView
            style={styles.dropdownBackdrop}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => {
                if (seletorFormAtivo) {
                  setSeletorFormAtivo(null);
                } else {
                  fecharModalNovoProfissional();
                }
              }}
            />
            <View style={styles.vincularModalCard}>
              <Text style={styles.vincularSectionHeader}>
                VINCULAR PROFISSIONAL
              </Text>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.vincularFormContent}
              >
                {erroFormProf ? (
                  <View style={styles.vincularErrorBanner}>
                    <Text style={styles.vincularErrorText}>{erroFormProf}</Text>
                  </View>
                ) : null}

                <Text style={styles.vincularFieldLabel}>NOME COMPLETO</Text>
                <TextInput
                  style={styles.vincularInput}
                  value={formProf.nome}
                  onChangeText={(t) =>
                    setFormProf((p) => ({ ...p, nome: t }))
                  }
                  placeholder="Dr. Nome Sobrenome"
                  placeholderTextColor={colors.textPlaceholder}
                  autoComplete="off"
                />

                <Text style={styles.vincularFieldLabel}>CRM</Text>
                <TextInput
                  style={styles.vincularInput}
                  value={formProf.crm}
                  onChangeText={(t) =>
                    setFormProf((p) => ({ ...p, crm: t }))
                  }
                  placeholder="PE-00000"
                  placeholderTextColor={colors.textPlaceholder}
                  autoCapitalize="characters"
                  autoComplete="off"
                />

                <View style={styles.vincularTwoColRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.vincularFieldLabel}>CPF</Text>
                    <TextInput
                      style={styles.vincularInput}
                      value={formProf.cpf}
                      onChangeText={(t) =>
                        setFormProf((p) => ({ ...p, cpf: mascaraCPF(t) }))
                      }
                      placeholder="000.000.000-00"
                      placeholderTextColor={colors.textPlaceholder}
                      keyboardType="number-pad"
                      maxLength={14}
                      autoComplete="off"
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.vincularFieldLabel}>TELEFONE</Text>
                    <TextInput
                      style={styles.vincularInput}
                      value={formProf.telefone}
                      onChangeText={(t) =>
                        setFormProf((p) => ({
                          ...p,
                          telefone: mascaraTelefone(t),
                        }))
                      }
                      placeholder="(81) 98888-0000"
                      placeholderTextColor={colors.textPlaceholder}
                      keyboardType="phone-pad"
                      maxLength={15}
                      autoComplete="off"
                    />
                  </View>
                </View>

                <Text style={styles.vincularFieldLabel}>E-MAIL DE ACESSO</Text>
                <TextInput
                  style={styles.vincularInput}
                  value={formProf.email}
                  onChangeText={(t) =>
                    setFormProf((p) => ({ ...p, email: t }))
                  }
                  placeholder="medico@prontovital.com"
                  placeholderTextColor={colors.textPlaceholder}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="off"
                />

                <Text style={styles.vincularFieldLabel}>SENHA DE ACESSO</Text>
                <TextInput
                  style={styles.vincularInput}
                  value={formProf.senha}
                  onChangeText={(t) =>
                    setFormProf((p) => ({ ...p, senha: t }))
                  }
                  placeholder="Mínimo 6 caracteres"
                  placeholderTextColor={colors.textPlaceholder}
                  secureTextEntry
                  autoCapitalize="none"
                  autoComplete="off"
                  textContentType="oneTimeCode"
                />

                <Text style={styles.vincularFieldLabel}>CLÍNICA VINCULADA</Text>
                <TouchableOpacity
                  style={[
                    styles.vincularSelectTrigger,
                    seletorFormAtivo === 'clinica' &&
                      styles.vincularSelectTriggerOpen,
                  ]}
                  onPress={() => {
                    Keyboard.dismiss();
                    setSeletorFormAtivo((atual) =>
                      atual === 'clinica' ? null : 'clinica'
                    );
                  }}
                >
                  <Text style={styles.vincularSelectText} numberOfLines={1}>
                    {nomeClinicaSelecionadaForm}
                  </Text>
                  <Feather
                    name={
                      seletorFormAtivo === 'clinica'
                        ? 'chevron-up'
                        : 'chevron-down'
                    }
                    size={18}
                    color={
                      seletorFormAtivo === 'clinica'
                        ? colors.primary
                        : colors.textMuted
                    }
                  />
                </TouchableOpacity>
                {seletorFormAtivo === 'clinica' ? (
                  <View style={styles.vincularDropdownBox}>
                    <ScrollView
                      nestedScrollEnabled
                      keyboardShouldPersistTaps="handled"
                      style={styles.vincularDropdownScroll}
                    >
                      {clinicasDisponiveis.length === 0 ? (
                        <Text style={styles.vincularDropdownEmpty}>
                          Nenhuma clínica disponível.
                        </Text>
                      ) : (
                        clinicasDisponiveis.map((c) => {
                          const id = String(c.id_clinica);
                          const selecionada =
                            String(formProf.id_clinica) === id;
                          return (
                            <TouchableOpacity
                              key={id}
                              onPress={() => {
                                setFormProf((p) => ({ ...p, id_clinica: id }));
                                setSeletorFormAtivo(null);
                              }}
                              style={[
                                styles.vincularDropdownItem,
                                selecionada &&
                                  styles.vincularDropdownItemSelected,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.vincularDropdownItemText,
                                  selecionada &&
                                    styles.vincularDropdownItemTextSelected,
                                ]}
                              >
                                {c.nome}
                              </Text>
                              {selecionada ? (
                                <Feather
                                  name="check"
                                  size={16}
                                  color={colors.primary}
                                />
                              ) : null}
                            </TouchableOpacity>
                          );
                        })
                      )}
                    </ScrollView>
                  </View>
                ) : null}

                <Text style={styles.vincularFieldLabel}>
                  ESPECIALIDADE DO MÉDICO
                </Text>
                <TouchableOpacity
                  style={[
                    styles.vincularSelectTrigger,
                    seletorFormAtivo === 'especialidade' &&
                      styles.vincularSelectTriggerOpen,
                  ]}
                  onPress={() => {
                    Keyboard.dismiss();
                    setSeletorFormAtivo((atual) =>
                      atual === 'especialidade' ? null : 'especialidade'
                    );
                  }}
                >
                  <Text style={styles.vincularSelectText} numberOfLines={1}>
                    {nomeEspecialidadeSelecionadaForm}
                  </Text>
                  <Feather
                    name={
                      seletorFormAtivo === 'especialidade'
                        ? 'chevron-up'
                        : 'chevron-down'
                    }
                    size={18}
                    color={
                      seletorFormAtivo === 'especialidade'
                        ? colors.primary
                        : colors.textMuted
                    }
                  />
                </TouchableOpacity>
                {seletorFormAtivo === 'especialidade' ? (
                  <View style={styles.vincularDropdownBox}>
                    <ScrollView
                      nestedScrollEnabled
                      keyboardShouldPersistTaps="handled"
                      style={styles.vincularDropdownScroll}
                    >
                      {catalogo.dados.length === 0 ? (
                        <Text style={styles.vincularDropdownEmpty}>
                          Nenhuma especialidade disponível.
                        </Text>
                      ) : (
                        catalogo.dados.map((e) => {
                          const id = String(e.id_especialidade);
                          const selecionada =
                            String(formProf.id_especialidade) === id;
                          return (
                            <TouchableOpacity
                              key={id}
                              onPress={() => {
                                setFormProf((p) => ({
                                  ...p,
                                  id_especialidade: id,
                                }));
                                setSeletorFormAtivo(null);
                              }}
                              style={[
                                styles.vincularDropdownItem,
                                selecionada &&
                                  styles.vincularDropdownItemSelected,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.vincularDropdownItemText,
                                  selecionada &&
                                    styles.vincularDropdownItemTextSelected,
                                ]}
                              >
                                {e.nome}
                              </Text>
                              {selecionada ? (
                                <Feather
                                  name="check"
                                  size={16}
                                  color={colors.primary}
                                />
                              ) : null}
                            </TouchableOpacity>
                          );
                        })
                      )}
                    </ScrollView>
                  </View>
                ) : null}

                <View style={styles.vincularFooterRow}>
                  <TouchableOpacity
                    style={styles.vincularSubmitBtn}
                    disabled={salvandoProf}
                    onPress={handleCadastrarProfissional}
                  >
                    {salvandoProf ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.vincularSubmitBtnText}>Cadastrar</Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.vincularCancelBtn}
                    disabled={salvandoProf}
                    onPress={fecharModalNovoProfissional}
                  >
                    <Text style={styles.vincularCancelBtnText}>Cancelar</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surfaceInput,
  },
  content: {
    flex: 1,
    backgroundColor: colors.surfaceInput,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 10,
    backgroundColor: colors.surfaceInput,
  },
  headerTitulo: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textMuted,
    marginBottom: 18,
  },
  newProfessionalButton: { marginBottom: 12 },
  actionButton: { marginBottom: 12 },
  searchBox: {
    minHeight: 56,
    marginBottom: 16,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    minHeight: 54,
    marginLeft: 12,
    paddingVertical: 0,
    color: colors.textPrimary,
    fontSize: 15,
  },
  filtroAtivoContainer: {
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: 12,
    padding: 10,
    marginBottom: 6,
  },
  filtroAtivoLabel: {
    fontSize: 11,
    color: '#0369A1',
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tagClinica: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0F2FE',
  },
  tagClinicaTexto: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0284C7',
    flex: 1,
  },
  removerTagBotao: {
    paddingLeft: 8,
  },
  removerTagTexto: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
  },
  rotuloEspecialidade: { marginTop: 2, marginBottom: 8, color: colors.textSecondary, fontWeight: '700' },
  dropdownTrigger: {
    minHeight: 50,
    marginBottom: 8,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    backgroundColor: colors.surfaceInput,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownTriggerText: {
    flex: 1,
    marginRight: 12,
    fontSize: 15,
    color: colors.textPrimary,
  },
  dropdownDisabled: { opacity: 0.6 },
  dropdownBackdrop: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  vincularSelectTriggerOpen: {
    borderColor: '#2563EB',
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  vincularDropdownBox: {
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: '#2563EB',
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    marginBottom: 4,
  },
  vincularDropdownScroll: {
    maxHeight: 190,
  },
  vincularDropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 8,
  },
  vincularDropdownItemSelected: {
    backgroundColor: '#EFF6FF',
  },
  vincularDropdownItemText: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
  },
  vincularDropdownItemTextSelected: {
    fontWeight: '700',
    color: '#2563EB',
  },
  vincularDropdownEmpty: {
    paddingVertical: 14,
    paddingHorizontal: 14,
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
  },
  dropdownPanel: {
    maxHeight: '75%',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    borderRadius: 16,
    backgroundColor: colors.surface,
    elevation: 8,
  },
  dropdownHeader: {
    minHeight: 44,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  dropdownClose: {
    padding: 8,
  },
  dropdownOption: {
    minHeight: 52,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownOptionSelected: {
    backgroundColor: colors.primarySoft,
  },
  dropdownOptionText: {
    flex: 1,
    fontSize: 15,
    color: colors.textSecondary,
  },
  dropdownOptionTextSelected: {
    fontWeight: '700',
    color: colors.primary,
  },
  listContent: {
    paddingTop: 6,
    paddingBottom: 30,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.borderLight,
    elevation: 1,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 18,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  cardInfo: {
    flex: 1,
  },
  agendarButton: {
    minHeight: 46,
    marginTop: 14,
    borderRadius: 12,
  },
  nomeProfissional: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 5,
  },
  badgeEspecialidade: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
    marginBottom: 5,
  },
  badgeEspecialidadeTexto: {
    fontSize: 12,
    color: colors.primaryText,
    fontWeight: '700',
  },
  conselhoText: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 2,
  },
  clinicaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 6,
  },
  clinicaText: {
    flexShrink: 1,
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingTexto: {
    marginTop: 10,
    fontSize: 13,
    color: colors.textMuted,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 16,
  },
  vincularModalCard: {
    width: '100%',
    maxHeight: '90%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 22,
    elevation: 8,
  },
  vincularSectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 1,
    marginBottom: 14,
  },
  vincularFormContent: {
    paddingBottom: 6,
  },
  vincularErrorBanner: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  vincularErrorText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
  },
  vincularFieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.8,
    marginBottom: 6,
    marginTop: 10,
  },
  vincularInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 44,
    fontSize: 14,
    color: '#0F172A',
  },
  vincularTwoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  vincularSelectTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 44,
  },
  vincularSelectText: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    marginRight: 8,
  },
  vincularFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 22,
  },
  vincularSubmitBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 10,
    paddingHorizontal: 22,
    paddingVertical: 12,
    minWidth: 115,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vincularSubmitBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  vincularCancelBtn: {
    borderWidth: 1,
    borderColor: '#2563EB',
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vincularCancelBtnText: {
    color: '#2563EB',
    fontSize: 14,
    fontWeight: '700',
  },
});
