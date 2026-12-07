import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AdminVisaoGeralScreen from "../../features/admin/screens/AdminVisaoGeralScreen";
import AdminAgendamentosScreen from "../../features/agendamentos/screens/AdminAgendamentosScreen";
import ClinicasScreen from "../../features/clinicas/screens/ClinicasScreen";
import ConsultarProfissionaisScreen from "../../features/profissionais/screens/ConsultarProfissionaisScreen";
import { colors } from "../../shared/theme/colors";

const Stack = createNativeStackNavigator();

export default function AdminStack() {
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
      <Stack.Screen name="Inicio" component={AdminVisaoGeralScreen} />
      <Stack.Screen
        name="AdminAgendamentos"
        component={AdminAgendamentosScreen}
      />
      <Stack.Screen name="Clinicas" component={ClinicasScreen} />
      <Stack.Screen
        name="Profissionais"
        component={ConsultarProfissionaisScreen}
      />
    </Stack.Navigator>
  );
}
