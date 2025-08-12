import React, { useEffect, useState, useCallback } from "react";
import {
  SafeAreaView,
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Platform,
  StatusBar,
} from "react-native";
import axios from "axios";
import { Ionicons } from "@expo/vector-icons";

const API_URL = "https://api-mural.onrender.com/recados"; 

export default function App() {
  const [recados, setRecados] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [autor, setAutor] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [ordem, setOrdem] = useState("recentes");
  const [refreshing, setRefreshing] = useState(false);

  const buscarRecados = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(API_URL);
      let data = res.data;
      if (!Array.isArray(data)) data = [];
      data = ordenarRecados(data, ordem);
      setRecados(data);
    } catch (err) {
      console.error("Erro ao buscar recados:", err.message || err);
      Alert.alert("Erro", "Não foi possível carregar os recados. Verifique a API/Conexão.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [ordem]);

  useEffect(() => {
    buscarRecados();
  }, [buscarRecados]);

  function ordenarRecados(lista, tipo) {
    const copia = Array.isArray(lista) ? [...lista] : [];
    switch (tipo) {
      case "recentes":
        return copia.sort((a, b) => new Date(b.data_criacao) - new Date(a.data_criacao));
      case "antigos":
        return copia.sort((a, b) => new Date(a.data_criacao) - new Date(b.data_criacao));
      case "alfabetica":
        return copia.sort((a, b) => (a.autor || "").localeCompare(b.autor || ""));
      default:
        return copia;
    }
  }

  function mudarOrdem(novaOrdem) {
    setOrdem(novaOrdem);
    setRecados(prev => ordenarRecados(prev, novaOrdem));
  }

  async function publicarRecado() {
    const a = autor.trim();
    const m = mensagem.trim();

    if (!a || !m) {
      Alert.alert("Atenção", "Preencha o nome e a mensagem antes de publicar.");
      return;
    }

    try {
      setLoading(true);

      const body = { autor: a, mensagem: m };

      const res = await axios.post(API_URL, body, {
        headers: { "Content-Type": "application/json" },
      });

      if (res.status >= 200 && res.status < 300) {
        Alert.alert("Sucesso", "Recado publicado!");
        setAutor("");
        setMensagem("");
        setModalVisible(false);
        await buscarRecados();
      } else {
        throw new Error(`Resposta inesperada: ${res.status}`);
      }
    } catch (err) {
      console.error("Erro no POST:", err.message || err);
      Alert.alert("Erro", "Não foi possível publicar o recado. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    buscarRecados();
  }, [buscarRecados]);

  const renderRecado = ({ item, index }) => {
    const cores = [
      ["#FFD6A5", "#FFB347"],
      ["#FDFFB6", "#CAFFBF"],
      ["#CAFFBF", "#9BF6FF"],
      ["#9BF6FF", "#A0C4FF"],
      ["#A0C4FF", "#BDB2FF"],
      ["#BDB2FF", "#FFC6FF"],
      ["#FFADAD", "#FFD3A5"],
      ["#D4F1F9", "#A9E4F9"],
      ["#E2F0CB", "#D5E8B6"],
      ["#FFDEE9", "#FFC3D0"],
      ["#E0BBE4", "#D291BC"],
      ["#FEC8D8", "#F9D5E5"]
    ];
    const pal = cores[index % cores.length];

    return (
      <View style={[styles.recado, { backgroundColor: pal[0], borderColor: pal[1] }]}>
        <View style={styles.recadoHeader}>
          <Text style={styles.recadoAutor}>{item.autor || "Anônimo"}</Text>
          <Text style={styles.recadoData}>
            {item.data_criacao ? new Date(item.data_criacao).toLocaleString("pt-BR") : ""}
          </Text>
        </View>
        <Text style={styles.recadoMensagem}>{item.mensagem}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Post.it</Text>
          <View style={styles.ordenacao}>
            <TouchableOpacity onPress={() => mudarOrdem("recentes")} style={[styles.ordBtn, ordem === "recentes" && styles.ordBtnActive]}>
              <Text style={styles.ordText}>Recentes</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => mudarOrdem("antigos")} style={[styles.ordBtn, ordem === "antigos" && styles.ordBtnActive]}>
              <Text style={styles.ordText}>Antigos</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => mudarOrdem("alfabetica")} style={[styles.ordBtn, ordem === "alfabetica" && styles.ordBtnActive]}>
              <Text style={styles.ordText}>A → Z</Text>
            </TouchableOpacity>
          </View>
        </View>

        {loading && !refreshing ? (
          <ActivityIndicator size="large" color="#ff6b6b" style={{ marginTop: 20 }} />
        ) : (
          <FlatList
            data={recados}
            keyExtractor={(item, idx) => (item.id ? String(item.id) : String(idx))}
            renderItem={renderRecado}
            contentContainerStyle={styles.list}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            ListEmptyComponent={() => (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>Nenhum recado encontrado.</Text>
                <Text style={styles.emptySub}>Toque no + para criar o primeiro recado.</Text>
              </View>
            )}
          />
        )}

        <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
          <Ionicons name="add" size={28} color="#fff" />
        </TouchableOpacity>

        <Modal visible={modalVisible} animationType="fade" transparent onRequestClose={() => setModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>Nova Postagem</Text>
              <TextInput
                style={styles.input}
                placeholder="Seu nome"
                value={autor}
                onChangeText={setAutor}
                returnKeyType="next"
              />
              <TextInput
                style={[styles.input, styles.textarea]}
                placeholder="Sua mensagem"
                value={mensagem}
                onChangeText={setMensagem}
                multiline
                textAlignVertical="top"
              />
              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.btnCancel} onPress={() => setModalVisible(false)}>
                  <Text style={styles.btnTxt}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.btnConfirm} onPress={publicarRecado}>
                  <Text style={styles.btnTxt}>Publicar Recado</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f5f7fa", paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0 },
  container: { flex: 1 },
  header: {
    padding: 18,
    backgroundColor: "#fff",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    elevation: 3,
    borderBottomWidth: 0.5,
    borderColor: "#eee",
  },
  title: { fontSize: 28, fontWeight: "700", color: "#ff6b6b" },
  ordenacao: { flexDirection: "row", gap: 8 },
  ordBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: "transparent" },
  ordBtnActive: { backgroundColor: "#ffecec" },
  ordText: { color: "#333", fontWeight: "600" },
  list: { padding: 12, paddingBottom: 100 },
  recado: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 2,
    minHeight: 100,
    justifyContent: "space-between",
    elevation: 2,
  },
  recadoHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
  recadoAutor: { fontWeight: "700", fontSize: 16, color: "#2c3e50" },
  recadoData: { fontSize: 12, color: "#6b6b6b" },
  recadoMensagem: { fontSize: 15, color: "#2f3f4f", lineHeight: 20 },
  empty: { marginTop: 40, alignItems: "center" },
  emptyText: { fontSize: 16, color: "#666", marginBottom: 6 },
  emptySub: { fontSize: 13, color: "#999" },

  fab: {
    position: "absolute",
    bottom: 22,
    right: 22,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#ff6b6b",
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 6,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalBox: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 18,
    elevation: 8,
  },
  modalTitle: { fontSize: 20, fontWeight: "700", color: "#ff6b6b", marginBottom: 10 },
  input: {
    backgroundColor: "#f3f6f8",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#e6e9ec",
    fontSize: 15,
  },
  textarea: { height: 110 },
  modalActions: { flexDirection: "row", justifyContent: "flex-end", gap: 10 },
  btnConfirm: { backgroundColor: "#ff6b6b", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8 },
  btnCancel: { backgroundColor: "#ddd", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8 },
  btnTxt: { color: "#fff", fontWeight: "700" },
});
