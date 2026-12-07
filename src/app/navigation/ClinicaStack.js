import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ClinicaPortalProvider } from "../../features/clinica-portal/context/ClinicaPortalContext";
import ClinicaPortalScreen from "../../features/clinica-portal/screens/ClinicaPortalScreen";
import { colors } from "../../shared/theme/colors";

const Stack = createNativeStackNavigator();

function criarTelaPortalClinica(nomeTela) {
  return function TelaPortalClinica({ navigation }) {
    return <ClinicaPortalScreen telaAtiva={nomeTela} navigation={navigation} />;
  };
}

const TelaVisaoGeral = criarTelaPortalClinica("ClinicaVisaoGeral");
const TelaAgenda = criarTelaPortalClinica("ClinicaAgenda");
const TelaAgendamentos = criarTelaPortalClinica("ClinicaAgendamentos");
const TelaMedicos = criarTelaPortalClinica("ClinicaMedicos");
const TelaDisponibilidade = criarTelaPortalClinica("ClinicaDisponibilidade");
const TelaPerfil = criarTelaPortalClinica("ClinicaPerfil");

export default function ClinicaStack() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 12);

  return (
    <ClinicaPortalProvider>
      <Stack.Navigator
        initialRouteName="ClinicaVisaoGeral"
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: colors.surfaceInput,
            paddingBottom: bottomPadding,
          },
        }}
      >
        <Stack.Screen name="ClinicaVisaoGeral" component={TelaVisaoGeral} />
        <Stack.Screen name="ClinicaAgenda" component={TelaAgenda} />
        <Stack.Screen
          name="ClinicaAgendamentos"
          component={TelaAgendamentos}
        />
        <Stack.Screen name="ClinicaMedicos" component={TelaMedicos} />
        <Stack.Screen
          name="ClinicaDisponibilidade"
          component={TelaDisponibilidade}
        />
        <Stack.Screen name="ClinicaPerfil" component={TelaPerfil} />
      </Stack.Navigator>
    </ClinicaPortalProvider>
  );
}
