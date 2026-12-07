import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ProfissionalPortalProvider } from "../../features/profissionais/context/ProfissionalPortalContext";
import ProfissionalPortalScreen from "../../features/profissionais/screens/ProfissionalPortalScreen";
import { colors } from "../../shared/theme/colors";

const Stack = createNativeStackNavigator();

function criarTelaPortalProfissional(nomeTela) {
  return function TelaPortalProfissional({ navigation }) {
    return (
      <ProfissionalPortalScreen telaAtiva={nomeTela} navigation={navigation} />
    );
  };
}

const TelaAgenda = criarTelaPortalProfissional("ProfissionalAgenda");
const TelaAgendamentos = criarTelaPortalProfissional("ProfissionalAgendamentos");
const TelaPerfil = criarTelaPortalProfissional("ProfissionalPerfil");

export default function ProfissionalStack() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 12);

  return (
    <ProfissionalPortalProvider>
      <Stack.Navigator
        initialRouteName="ProfissionalAgenda"
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: colors.surfaceInput,
            paddingBottom: bottomPadding,
          },
        }}
      >
        <Stack.Screen name="ProfissionalAgenda" component={TelaAgenda} />
        <Stack.Screen
          name="ProfissionalAgendamentos"
          component={TelaAgendamentos}
        />
        <Stack.Screen name="ProfissionalPerfil" component={TelaPerfil} />
      </Stack.Navigator>
    </ProfissionalPortalProvider>
  );
}
