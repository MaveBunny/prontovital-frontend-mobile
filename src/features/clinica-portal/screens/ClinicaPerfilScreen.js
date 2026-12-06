import React from "react";
import {
  ActivityIndicator,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../../shared/theme/colors";
import { mascaraTelefone } from "../../../shared/utils/masks";
import styles from "../styles/clinicaPortalStyles";

function CampoPerfilClinica({
  label,
  value,
  editable,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize,
  maxLength,
}) {
  return (
    <View style={styles.clinicProfileField}>
      <Text style={styles.clinicProfileFieldLabel}>{label}</Text>
      {editable ? (
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textPlaceholder}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          maxLength={maxLength}
          style={styles.clinicProfileInput}
        />
      ) : (
        <Text style={styles.clinicProfileFieldValue}>
          {value || "Não informado"}
        </Text>
      )}
    </View>
  );
}

export default function ClinicaPerfilScreen({
  clinica,
  erroPerfil,
  sucessoPerfil,
  editandoPerfil,
  formPerfil,
  setFormPerfil,
  salvandoPerfil,
  onEditar,
  onSalvar,
  onCancelar,
}) {
  const usuarioClinica = clinica?.User || {};

  return (
    <>
      <View style={styles.pageHeading}>
        <Text style={styles.pageTitle}>Perfil da Clínica</Text>
        <Text style={styles.pageSubtitle}>Informações cadastrais da clínica.</Text>
      </View>
      {erroPerfil ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{erroPerfil}</Text>
        </View>
      ) : null}
      {sucessoPerfil ? (
        <View style={styles.successBox}>
          <Text style={styles.successText}>{sucessoPerfil}</Text>
        </View>
      ) : null}
      <View style={styles.clinicIdentityCard}>
        <View style={styles.clinicProfileHero}>
          <View style={styles.clinicProfileLogo}>
            <Ionicons name="home-outline" size={32} color="#159B87" />
          </View>
          <View style={styles.clinicProfileIdentity}>
            <Text style={styles.clinicProfileName}>
              {usuarioClinica.nome || clinica?.nome || "Clínica"}
            </Text>
            <Text style={styles.clinicProfileCnpjLabel}>CNPJ:</Text>
            <Text style={styles.clinicProfileCnpj}>
              {clinica?.cnpj || "Não informado"}
            </Text>
          </View>
        </View>
        <View style={styles.clinicProfileDivider} />
      </View>

      <View style={styles.clinicProfileCard}>
        <View style={styles.clinicProfileSectionHeading}>
          <Text style={styles.clinicProfileSectionLabel}>DADOS DE CONTATO</Text>
          {!editandoPerfil ? (
            <TouchableOpacity
              style={styles.clinicEditButton}
              onPress={onEditar}
              accessibilityRole="button"
              activeOpacity={0.8}
            >
              <Ionicons name="pencil" size={14} color="#FFFFFF" />
              <Text style={styles.clinicEditButtonText}>Editar perfil</Text>
            </TouchableOpacity>
          ) : null}
        </View>
        <CampoPerfilClinica
          label="Bairro"
          value={clinica?.bairro}
          editable={false}
        />
        <CampoPerfilClinica
          label="Nome da clínica"
          value={
            editandoPerfil
              ? formPerfil.nome
              : usuarioClinica.nome || clinica?.nome
          }
          editable={editandoPerfil}
          placeholder="Nome da clínica"
          autoCapitalize="words"
          onChangeText={(nome) =>
            setFormPerfil((atual) => ({ ...atual, nome }))
          }
        />
        <CampoPerfilClinica
          label="E-mail"
          value={editandoPerfil ? formPerfil.email : usuarioClinica.email}
          editable={editandoPerfil}
          placeholder="clinica@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          onChangeText={(email) =>
            setFormPerfil((atual) => ({ ...atual, email }))
          }
        />
        <CampoPerfilClinica
          label="Telefone"
          value={
            editandoPerfil
              ? formPerfil.telefone
              : usuarioClinica.telefone
                ? mascaraTelefone(usuarioClinica.telefone)
                : ""
          }
          editable={editandoPerfil}
          placeholder="(00) 00000-0000"
          keyboardType="phone-pad"
          maxLength={15}
          onChangeText={(telefone) =>
            setFormPerfil((atual) => ({
              ...atual,
              telefone: mascaraTelefone(telefone),
            }))
          }
        />
        <CampoPerfilClinica
          label="Endereço"
          value={editandoPerfil ? formPerfil.endereco : usuarioClinica.endereco}
          editable={editandoPerfil}
          placeholder="Rua e número"
          autoCapitalize="words"
          onChangeText={(endereco) =>
            setFormPerfil((atual) => ({ ...atual, endereco }))
          }
        />
        <View style={styles.clinicProfileTwoColumns}>
          <View style={styles.clinicProfileCityColumn}>
            <CampoPerfilClinica
              label="Cidade"
              value={editandoPerfil ? formPerfil.cidade : usuarioClinica.cidade}
              editable={editandoPerfil}
              placeholder="Cidade"
              autoCapitalize="words"
              onChangeText={(cidade) =>
                setFormPerfil((atual) => ({ ...atual, cidade }))
              }
            />
          </View>
          <View style={styles.clinicProfileStateColumn}>
            <CampoPerfilClinica
              label="UF"
              value={editandoPerfil ? formPerfil.estado : usuarioClinica.estado}
              editable={editandoPerfil}
              placeholder="UF"
              autoCapitalize="characters"
              maxLength={2}
              onChangeText={(estado) =>
                setFormPerfil((atual) => ({ ...atual, estado }))
              }
            />
          </View>
        </View>
        {editandoPerfil ? (
          <View style={styles.clinicProfileActions}>
            <TouchableOpacity
              style={[styles.clinicProfileActionButton, styles.clinicSaveButton]}
              disabled={salvandoPerfil}
              onPress={onSalvar}
              accessibilityRole="button"
            >
              {salvandoPerfil ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.clinicSaveButtonText}>
                  Salvar alterações
                </Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.clinicProfileActionButton, styles.clinicCancelButton]}
              disabled={salvandoPerfil}
              onPress={onCancelar}
              accessibilityRole="button"
            >
              <Text style={styles.clinicCancelButtonText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    </>
  );
}
