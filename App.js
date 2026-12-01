import React, { useEffect, useState } from "react";
import { ActivityIndicator, BackHandler, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import AdminAgendamentosScreen from "./src/features/admin/screens/AdminAgendamentosScreen";
import AdminVisaoGeralScreen from "./src/features/admin/screens/AdminVisaoGeralScreen";
import AuthScreen from "./src/features/auth/screens/AuthScreen";
import ClinicaPortalScreen from "./src/features/clinica/screens/ClinicaPortalScreen";
import ProfissionaisScreen from "./src/features/auth/screens/ConsultarProfissionaisScreen";
import ProfissionalPortalScreen from "./src/features/profissionais/screens/ProfissionalPortalScreen";
import AgendamentosScreen from "./src/screens/AgendamentosScreen";
import ClinicasScreen from "./src/screens/ClinicasScreen";
import ChatbotScreen from "./src/screens/ChatbotScreen";
import HistoricoTriagensScreen from "./src/screens/HistoricoTriagensScreen";
import HomeScreen from "./src/screens/HomeScreen";
import PerfilScreen from "./src/screens/PerfilScreen";
import { AuthProvider, useAuth } from "./src/shared/context/AuthContext";
import { colors } from "./src/shared/theme/colors";

function RootNavigator() {
  const { autenticado, inicializando, usuario, logout } = useAuth();
  const insets = useSafeAreaInsets();
  const [telaAtiva, setTelaAtiva] = useState("Inicio");
  const [parametrosRota, setParametrosRota] = useState({});
  const perfil = String(usuario?.perfil || usuario?.tipo || "")
    .trim()
    .toLowerCase();
  const isClinica = perfil === "clinica";
  const isProfissional = perfil === "profissional";
  const rotasClinica = [
    "ClinicaVisaoGeral",
    "ClinicaAgenda",
    "ClinicaAgendamentos",
    "ClinicaMedicos",
    "ClinicaDisponibilidade",
    "ClinicaPerfil",
  ];
  const rotasProfissional = [
    "ProfissionalAgenda",
    "ProfissionalAgendamentos",
    "ProfissionalPerfil",
  ];

  const navegarPara = (nomeTela, params = {}) => {
    if (rotasClinica.includes(nomeTela)) {
      if (!isClinica) return;
    } else if (rotasProfissional.includes(nomeTela)) {
      if (!isProfissional) return;
    } else if (isClinica) {
      if (nomeTela !== "Inicio") return;
      nomeTela = "ClinicaVisaoGeral";
    } else if (isProfissional) {
      if (nomeTela !== "Inicio") return;
      nomeTela = "ProfissionalAgenda";
    }

    setParametrosRota(params);
    setTelaAtiva(nomeTela);
  };

  useEffect(() => {
    if (!autenticado) {
      setTelaAtiva("Inicio");
      setParametrosRota({});
    } else if (isClinica) {
      setTelaAtiva("ClinicaVisaoGeral");
      setParametrosRota({});
    } else if (isProfissional) {
      setTelaAtiva("ProfissionalAgenda");
      setParametrosRota({});
    }
  }, [autenticado, isClinica, isProfissional]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (autenticado && telaAtiva !== "Inicio") {
          navegarPara("Inicio");
          return true;
        }
        return false;
      },
    );
    return () => subscription.remove();
  }, [autenticado, telaAtiva]);

  if (inicializando) {
    return (
      <>
        <StatusBar style="light" backgroundColor={colors.brandDark} />
        <View style={styles.loadingScreen}>
          <ActivityIndicator size="large" color={colors.brandAccent} />
        </View>
      </>
    );
  }

  if (!autenticado) {
    return (
      <>
        <StatusBar style="light" backgroundColor={colors.brandDark} />
        <AuthScreen />
      </>
    );
  }

  const navigation = {
    navigate: (nomeTela, params) => navegarPara(nomeTela, params),
    goBack: () => navegarPara("Inicio"),
  };

  const isAdmin = perfil === "admin";

  const renderizarTela = () => {
    switch (telaAtiva) {
      case "Inicio":
        return isClinica ? (
          <ClinicaPortalScreen
            telaAtiva="ClinicaVisaoGeral"
            navigation={navigation}
          />
        ) : isAdmin ? (
          <AdminVisaoGeralScreen navigation={navigation} />
        ) : isProfissional ? (
          <ProfissionalPortalScreen
            telaAtiva="ProfissionalAgenda"
            navigation={navigation}
          />
        ) : (
          <HomeScreen navigation={navigation} />
        );

      case "ProfissionalAgenda":
      case "ProfissionalAgendamentos":
      case "ProfissionalPerfil":
        return isProfissional ? (
          <ProfissionalPortalScreen
            telaAtiva={telaAtiva}
            navigation={navigation}
          />
        ) : isClinica ? (
          <ClinicaPortalScreen
            telaAtiva="ClinicaVisaoGeral"
            navigation={navigation}
          />
        ) : (
          <HomeScreen navigation={navigation} />
        );

      case "ClinicaVisaoGeral":
      case "ClinicaAgenda":
      case "ClinicaAgendamentos":
      case "ClinicaMedicos":
      case "ClinicaDisponibilidade":
      case "ClinicaPerfil":
        return isClinica ? (
          <ClinicaPortalScreen telaAtiva={telaAtiva} navigation={navigation} />
        ) : isAdmin ? (
          <AdminVisaoGeralScreen navigation={navigation} />
        ) : (
          <HomeScreen navigation={navigation} />
        );

      case "AdminAgendamentos":
        return <AdminAgendamentosScreen navigation={navigation} />;

      case "Clinicas":
        return (
          <ClinicasScreen
            navigation={navigation}
            onNavigateToProfissionais={(params) =>
              navegarPara("Profissionais", params)
            }
            onLogout={logout}
          />
        );

      case "Profissionais":
        return (
          <ProfissionaisScreen
            navigation={navigation}
            filtroInicialClinica={parametrosRota?.clinicaNome || ""}
            route={{ params: parametrosRota }}
            onVoltar={() => navegarPara("Inicio")}
          />
        );

      case "Agendamentos":
        return <AgendamentosScreen navigation={navigation} />;

      case "Chatbot":
        return <ChatbotScreen navigation={navigation} />;

      case "HistoricoTriagens":
        return <HistoricoTriagensScreen navigation={navigation} />;

      case "Perfil":
        return <PerfilScreen navigation={navigation} />;

      default:
        return isClinica ? (
          <ClinicaPortalScreen
            telaAtiva="ClinicaVisaoGeral"
            navigation={navigation}
          />
        ) : (
          <HomeScreen navigation={navigation} />
        );
    }
  };

  return (
    <View
      style={[
        styles.container,
        telaAtiva !== "Chatbot" && {
          paddingBottom: Math.max(insets.bottom, 12),
        },
      ]}
    >
      <StatusBar style="dark" backgroundColor="#FFFFFF" />
      {renderizarTela()}
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    ...Ionicons.font,
    ...MaterialCommunityIcons.font,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={colors.brandAccent} />
      </View>
    );
  }
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surfaceInput,
  },
  loadingScreen: {
    flex: 1,
    backgroundColor: colors.brandDark,
    alignItems: "center",
    justifyContent: "center",
  },
});
