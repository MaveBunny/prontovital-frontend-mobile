import React from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../../shared/theme/colors";
import styles from "../styles/clinicaPortalStyles";

export default function CartaoMetrica({ titulo, valor, icone, cor }) {
  return (
    <View style={styles.metricCard}>
      <View style={[styles.metricIcon, { backgroundColor: cor }]}>
        <Ionicons name={icone} size={19} color={colors.primary} />
      </View>
      <Text style={styles.metricValue}>{valor}</Text>
      <Text style={styles.metricLabel}>{titulo}</Text>
    </View>
  );
}
