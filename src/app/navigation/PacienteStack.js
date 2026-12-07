import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AgendamentosScreen from "../../features/agendamentos/screens/AgendamentosScreen";
import ClinicasScreen from "../../features/clinicas/screens/ClinicasScreen";
import HomeScreen from "../../features/paciente/screens/HomeScreen";
import PerfilScreen from "../../features/paciente/screens/PerfilScreen";
import ConsultarProfissionaisScreen from "../../features/profissionais/screens/ConsultarProfissionaisScreen";
import ChatbotScreen from "../../features/triagem/screens/ChatbotScreen";
import HistoricoTriagensScreen from "../../features/triagem/screens/HistoricoTriagensScreen";
import { colors } from "../../shared/theme/colors";

const Stack = createNativeStackNavigator();

export default function PacienteStack() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 12);

  return (
    <Stack.Navigator
      initialRouteName="Inicio"
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: colors.surfaceInput,
          paddingBottom: bottomPadding,
        },
      }}
    >
      <Stack.Screen name="Inicio" component={HomeScreen} />
      <Stack.Screen name="Clinicas" component={ClinicasScreen} />
      <Stack.Screen
        name="Profissionais"
        component={ConsultarProfissionaisScreen}
      />
      <Stack.Screen name="Agendamentos" component={AgendamentosScreen} />
      <Stack.Screen
        name="Chatbot"
        component={ChatbotScreen}
        options={{
          contentStyle: {
            backgroundColor: colors.surfaceInput,
            paddingBottom: 0,
          },
        }}
      />
      <Stack.Screen
        name="HistoricoTriagens"
        component={HistoricoTriagensScreen}
      />
      <Stack.Screen name="Perfil" component={PerfilScreen} />
    </Stack.Navigator>
  );
}
