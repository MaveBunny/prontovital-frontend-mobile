import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { useAuth } from "../../core/auth/AuthContext";
import { colors } from "../../shared/theme/colors";
import AdminStack from "./AdminStack";
import AuthStack from "./AuthStack";
import ClinicaStack from "./ClinicaStack";
import { navigationRef } from "./navigationRef";
import PacienteStack from "./PacienteStack";
import ProfissionalStack from "./ProfissionalStack";

function RootNavigator() {
  const { autenticado, inicializando, usuario } = useAuth();
  const perfil = String(usuario?.perfil || usuario?.tipo || "")
    .trim()
    .toLowerCase();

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

  const renderizarNavegador = () => {
    if (!autenticado) return <AuthStack />;
    if (perfil === "clinica") return <ClinicaStack />;
    if (perfil === "profissional") return <ProfissionalStack />;
    if (perfil === "admin") return <AdminStack />;
    return <PacienteStack />;
  };

  return (
    <View style={styles.container}>
      <StatusBar
        style={autenticado ? "dark" : "light"}
        backgroundColor={autenticado ? "#FFFFFF" : colors.brandDark}
      />
      <NavigationContainer ref={navigationRef}>
        {renderizarNavegador()}
      </NavigationContainer>
    </View>
  );
}

export default RootNavigator;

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
