# ProntoVital Mobile

Aplicativo mobile do projeto **ProntoVital**, desenvolvido como parte do Projeto Integrador (3º período de Análise e Desenvolvimento de Sistemas — Faculdade Senac Pernambuco).

O aplicativo tem como objetivo facilitar o acesso a serviços de saúde, permitindo que pacientes façam pré-triagem, encontrem clínicas e profissionais disponíveis e agendem consultas diretamente pelo celular, além de oferecer áreas dedicadas para clínicas, profissionais de saúde e administradores.

---

## Funcionalidades por Perfil

O aplicativo adapta a navegação e as telas de acordo com o perfil do usuário autenticado:

- **Paciente**
  - Cadastro de conta e login
  - Tela inicial com acesso rápido aos serviços
  - Consulta de clínicas parceiras com busca por nome ou bairro
  - Consulta de profissionais por nome, clínica ou especialidade
  - Agendamento de consultas com seleção de clínica, data e horários disponíveis
  - Visualização de próximas consultas, histórico e cancelamento
  - Pré-triagem com assistente virtual e histórico de triagens realizadas
  - Visualização, edição de perfil e exclusão de conta

- **Administrador**
  - Visão geral com resumo da rede (clínicas, profissionais, agendamentos e registros recentes)
  - Listagem, filtro por status, criação e cancelamento de agendamentos
  - Cadastro de novas clínicas parceiras
  - Cadastro e vínculo de novos profissionais de saúde

- **Clínica**
  - Visão geral da unidade
  - Agenda/calendário e gestão de agendamentos
  - Lista de médicos vinculados e configuração de disponibilidade
  - Visualização e edição do perfil da clínica

- **Profissional de Saúde**
  - Agenda semanal/mensal de atendimentos
  - Listagem de agendamentos
  - Visualização e edição do perfil profissional

---

## Tecnologias Utilizadas

- **React Native** e **Expo** (execução em Android, iOS via Expo Go e Web)
- **React Navigation** (`@react-navigation/native` e `@react-navigation/native-stack`)
- **Axios** (consumo da API REST do backend com envio de token JWT)
- **AsyncStorage** (persistência local da sessão)
- **React Native Safe Area Context** (ajuste de áreas seguras no Android e iOS)
- **Expo Vector Icons** e **Expo Font**
- **ESLint** (`eslint-config-expo`)

---

## Estrutura de Pastas

O projeto segue uma organização modular separada por funcionalidade (*feature-first*):

```text
prontovital-mobile/
├── assets/                          # Logo e imagens do aplicativo
├── src/
│   ├── app/
│   │   ├── navigation/              # Configuração do React Navigation (Stacks por perfil)
│   │   │   ├── RootNavigator.js
│   │   │   ├── AuthStack.js
│   │   │   ├── PacienteStack.js
│   │   │   ├── AdminStack.js
│   │   │   ├── ClinicaStack.js
│   │   │   ├── ProfissionalStack.js
│   │   │   └── navigationRef.js
│   │   └── providers/               # Providers globais (SafeArea e Auth)
│   ├── core/
│   │   ├── api/                     # Configuração do cliente HTTP (Axios)
│   │   ├── auth/                    # Contexto e serviço de autenticação
│   │   ├── notifications/           # Registro de notificações push
│   │   └── storage/                 # Chaves de armazenamento local
│   ├── features/                    # Módulos separados por domínio
│   │   ├── admin/                   # Visão geral do administrador
│   │   ├── agendamentos/            # Agendamentos (paciente e admin) e modal de marcação
│   │   ├── auth/                    # Tela de login e cadastro de paciente
│   │   ├── clinica-portal/          # Portal da clínica (telas, contexto e serviços)
│   │   ├── clinicas/                # Listagem e cadastro de clínicas
│   │   ├── paciente/                # Tela inicial e perfil do paciente
│   │   ├── profissionais/           # Consulta de profissionais e portal do médico
│   │   └── triagem/                 # Chat de pré-triagem e histórico
│   └── shared/
│       ├── components/              # Componentes reutilizáveis (AppHeader, Button, Input)
│       ├── theme/                   # Paleta de cores do aplicativo
│       └── utils/                   # Máscaras e validações (CPF, CNPJ, telefone, data)
├── App.js                           # Ponto de entrada da aplicação
├── app.json                         # Configurações do Expo
└── package.json                     # Dependências e scripts
```

---

## Como Executar o Projeto

### Pré-requisitos
- **Node.js** (versão 18 ou superior)
- **npm**
- Aplicativo **Expo Go** instalado no celular (Android ou iOS)

### Passo a passo

1. Clone o repositório e acesse a pasta do projeto:
   ```bash
   git clone https://github.com/MaveBunny/prontovital-frontend-mobile.git
   cd prontovital-frontend-mobile
   ```

2. Instale as dependências:
   ```bash
   npm install
   ```

3. *(Opcional)* Para apontar para um backend local, crie um arquivo `.env` na raiz do projeto com o endereço da sua API na rede local:
   ```env
   EXPO_PUBLIC_API_URL=http://SEU_IP_LOCAL:3000
   ```
   > **Observação:** ao testar no celular físico, utilize o IP da máquina na mesma rede Wi-Fi em vez de `localhost`.

4. Inicie o servidor do Expo:
   ```bash
   npx expo start -c
   ```

5. Leia o **QR Code** exibido no terminal:
   - **Android:** abra o app **Expo Go** e escaneie o QR Code.
   - **iOS:** aponte a câmera do iPhone para o QR Code e abra no **Expo Go**.

> **Dica:** em redes Wi-Fi com bloqueio entre dispositivos (como a rede da faculdade), utilize:
> ```bash
> npx expo start --tunnel
> ```

---

## Scripts Disponíveis

| Comando | Descrição |
| :--- | :--- |
| `npm start` | Inicia o servidor de desenvolvimento do Expo |
| `npm run android` | Abre o projeto no emulador ou dispositivo Android |
| `npm run ios` | Abre o projeto no simulador iOS |
| `npm run web` | Executa a versão web do aplicativo no navegador |
| `npm run lint` | Executa a verificação de código com ESLint |
