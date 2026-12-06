import React from "react";
import { Text, View } from "react-native";
import styles from "../styles/clinicaPortalStyles";

export default function CaixaVazia({ texto }) {
  return (
    <View style={styles.emptyBox}>
      <Text style={styles.emptyText}>{texto}</Text>
    </View>
  );
}
