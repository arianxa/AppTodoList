import React from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "../theme/colors";
import HabitCard from "../components/HabitCard";
import { useHabitsContext as useHabits } from "../context/HabitsContext";
import { useBooksContext } from "../context/BooksContext";

// --- Datos de ejemplo, sustituir por contexto real cuando exista ---
const USER_NAME = "Rowan"; // TODO: conectar con tu UserContext/Auth
const STREAK_DAYS = 12; // TODO: calcular racha real desde HabitsContext
const SLEEP_QUALITY = "8.2h"; // TODO: conectar con datos de sueño si los tienes

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Buen día";
  if (hour < 19) return "Buenas tardes";
  return "Buenas noches";
}

function getWeekDays() {
  const labels = ["L", "M", "M", "J", "V", "S", "D"];
  const now = new Date();
  const mondayOffset = (now.getDay() + 6) % 7; // 0 = lunes
  const monday = new Date(now);
  monday.setDate(now.getDate() - mondayOffset);

  return labels.map((label, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return {
      key: `${label}-${i}`,
      label,
      day: d.getDate(),
      isToday: d.toDateString() === now.toDateString(),
    };
  });
}

const monthLabel = new Date()
  .toLocaleDateString("es-ES", { month: "long", year: "numeric" })
  .replace(/^./, (c) => c.toUpperCase());

export default function HomeScreen({ route }) {
  const mode = route?.params?.mode ?? 'home';
  const navigation = useNavigation();
  const { habits, loading, logHabit, getTodayValue, deleteHabit } = useHabits();
  const { books } = useBooksContext();

  const readingNow = books.filter((b) => b.status === "leyendo");
  const weekDays = getWeekDays();

  const calcPercent = () => {
    if (habits.length === 0) return 0;
    let done = 0;
    habits.forEach((h) => {
      const v = getTodayValue(h.id);
      if (h.type === "boolean" && v === true) done++;
      else if (h.type === "counter" && (v || 0) >= (h.goal || 1)) done++;
      else if (h.type === "mood" && v) done++;
    });
    return Math.round((done / habits.length) * 100);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.loading}>Cargando...</Text>
      </SafeAreaView>
    );
  }

  const percent = calcPercent();
  const preview = habits.slice(0, 3);
  const phrases = [
    'Respira profundo y sigue adelante.',
    'Un pequeño paso hoy es progreso.',
    'La constancia vence lo que parece imposible.'
  ];
  const randomPhrase = phrases[Math.floor(Math.random() * phrases.length)];

  // Header reused in both modes
  const HeaderTop = () => (
    <View style={styles.topBar}>
      <View style={styles.topBarLeft}>
        <View style={styles.avatar}>
          <Ionicons name="person-circle" size={40} color={colors.outline} />
        </View>
        <Text style={styles.brand}>Sentir</Text>
      </View>
      <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
        <Ionicons name="settings-outline" size={22} color={colors.textMuted} />
      </TouchableOpacity>
    </View>
  );

  if (mode === 'home') {
    return (
      <SafeAreaView style={styles.container}>
        <HeaderTop />
        <View style={styles.greetingBlock}>
          <Text style={styles.greeting}>{getGreeting()}, {USER_NAME}</Text>
          <Text style={styles.quote}>{randomPhrase}</Text>
        </View>

        <View style={{ paddingHorizontal: 24 }}>
          <View style={[styles.bentoBox, { marginBottom: 12 }]}> 
            <Text style={styles.bentoLabel}>Resumen diario</Text>
            <Text style={styles.bentoValue}>{percent}% completado</Text>
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text style={styles.sectionTitleSerif}>Mis hábitos</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Habitos')}>
              <Text style={{ color: colors.purple }}>Ver todo</Text>
            </TouchableOpacity>
          </View>

          {preview.map(h => (
            <HabitCard
              key={h.id}
              habit={h}
              value={getTodayValue(h.id)}
              onToggle={(m) => h.type === 'mood' ? logHabit(h.id, m) : logHabit(h.id, !getTodayValue(h.id))}
              onIncrement={() => logHabit(h.id, (getTodayValue(h.id) || 0) + 1)}
              onDecrement={() => {
                const current = getTodayValue(h.id) || 0; if (current > 0) logHabit(h.id, current - 1);
              }}
              onEdit={() => navigation.navigate('AddHabit', { habit: h })}
              onDelete={() => deleteHabit(h.id)}
            />
          ))}

          <View style={{ height: 12 }} />
          <View style={styles.booksCard}>
            <View style={styles.booksLeft}>
              <View style={styles.booksIconWrap}><Text style={styles.booksEmoji}>💧</Text></View>
              <View>
                <Text style={styles.booksTitle}>Hidratación</Text>
                <Text style={styles.booksSub}>Objetivo: 2L · Hoy: 1.2L</Text>
              </View>
            </View>
          </View>

        </View>

        <View style={{ paddingHorizontal: 24, marginTop: 18 }}>
          <Text style={styles.sectionTitleSerif}>Frase del día</Text>
          <Text style={[styles.quote, { marginTop: 8 }]}>{randomPhrase}</Text>
        </View>

      </SafeAreaView>
    );
  }

  // mode === 'habits' (previous "Hoy" full view)
  const ListHeader = () => (
    <>
      <HeaderTop />
      <View style={styles.greetingBlock}>
        <Text style={styles.greeting}>{getGreeting()}, {USER_NAME}</Text>
        <Text style={styles.quote}>"La paz es el resultado de entrenar tu mente para procesar la vida tal como es."</Text>
      </View>

      <View style={styles.weekSection}>
        <View style={styles.weekHeaderRow}>
          <TouchableOpacity onPress={() => navigation.navigate('Week')}>
            <Text style={styles.sectionTitleSerif}>Esta semana</Text>
          </TouchableOpacity>
          <Text style={styles.monthLabel}>{monthLabel}</Text>
        </View>
        <View style={styles.weekRow}>
          {weekDays.map((d) => (
            <View key={d.key} style={styles.dayColumn}>
              <Text style={styles.dayLetter}>{d.label}</Text>
              <View style={[styles.dayCircle, d.isToday && styles.dayCircleActive]}>
                <Text style={[styles.dayNumber, d.isToday && styles.dayNumberActive]}>{d.day}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <TouchableOpacity style={styles.booksCard} activeOpacity={0.85} onPress={() => navigation.navigate('Books')}>
        <View style={styles.booksLeft}>
          <View style={styles.booksIconWrap}><Text style={styles.booksEmoji}>📚</Text></View>
          <View>
            <Text style={styles.booksTitle}>Lectura</Text>
            {readingNow.length > 0 ? <Text style={styles.booksSub} numberOfLines={1}>Leyendo: {readingNow[0].title}</Text> : <Text style={styles.booksSub}>Sin libros activos</Text>}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.outline} />
      </TouchableOpacity>

      <Text style={styles.sectionTitleSerif}>Hábitos de hoy</Text>
    </>
  );

  const ListFooter = () => (
    <View style={styles.bentoRow}>
      <View style={[styles.bentoBox, { backgroundColor: colors.bentoSage }]}>
        <Ionicons name="trending-up-outline" size={20} color={colors.primary} />
        <Text style={styles.bentoLabel}>Progreso de hoy</Text>
        <Text style={styles.bentoValue}>{percent}%</Text>
      </View>
      <View style={[styles.bentoBox, { backgroundColor: colors.bentoRose }]}>
        <Ionicons name="moon-outline" size={20} color={colors.secondary} />
        <Text style={styles.bentoLabel}>Calidad de Sueño</Text>
        <Text style={styles.bentoValue}>{SLEEP_QUALITY}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={habits}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={<ListHeader />}
        ListFooterComponent={<ListFooter />}
        contentContainerStyle={{ paddingBottom: 110 }}
        renderItem={({ item }) => (
          <HabitCard
            habit={item}
            value={getTodayValue(item.id)}
            onToggle={(moodValue) =>
              item.type === "mood"
                ? logHabit(item.id, moodValue)
                : logHabit(item.id, !getTodayValue(item.id))
            }
            onIncrement={() =>
              logHabit(item.id, (getTodayValue(item.id) || 0) + 1)
            }
            onDecrement={() => {
              const current = getTodayValue(item.id) || 0;
              if (current > 0) logHabit(item.id, current - 1);
            }}
            onEdit={(habit) => navigation.navigate("AddHabit", { habit })}
            onDelete={(habitId) => deleteHabit(habitId)}
          />
        )}
      />

      {/* Botón flotante para crear hábitos */}
      <TouchableOpacity 
        style={styles.fab} 
        activeOpacity={0.9}
        onPress={() => navigation.navigate("AddHabit")}
      >
        <Ionicons name="add" size={30} color={colors.onPrimary} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loading: { color: colors.textMuted, textAlign: "center", marginTop: 40 },

  // Top bar
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 16,
  },
  topBarLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: colors.secondaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  brand: { color: colors.primary, fontSize: 22, fontWeight: "600" },

  // Saludo
  greetingBlock: { paddingHorizontal: 24, marginBottom: 20 },
  greeting: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "700",
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  quote: {
    color: colors.primary,
    fontStyle: "italic",
    fontSize: 14,
    lineHeight: 20,
  },

  // Racha
  streakCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 24,
    marginBottom: 24,
    backgroundColor: "rgba(255,248,242,0.7)",
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(196,200,191,0.35)",
    paddingVertical: 20,
    paddingHorizontal: 24,
  },
  streakLabel: {
    color: colors.textMuted,
    fontSize: 11,
    letterSpacing: 1,
    marginBottom: 6,
  },
  streakValue: { color: colors.primary, fontSize: 19, fontWeight: "600" },
  streakRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: "rgba(138,154,132,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },

  // Semana
  weekSection: { paddingHorizontal: 24, marginBottom: 24 },
  weekHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 14,
  },
  sectionTitleSerif: { color: colors.text, fontSize: 19, fontWeight: "600" },
  monthLabel: { color: colors.textMuted, fontSize: 12 },
  weekRow: { flexDirection: "row", justifyContent: "space-between" },
  dayColumn: { alignItems: "center", gap: 8 },
  dayLetter: { color: colors.textMuted, fontSize: 12, opacity: 0.6 },
  dayCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surfaceContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  dayCircleActive: { backgroundColor: colors.primary },
  dayNumber: { color: colors.text, fontSize: 13 },
  dayNumberActive: { color: colors.onPrimary, fontWeight: "700" },

  // Lectura
  booksCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 24,
    marginBottom: 24,
    backgroundColor: "rgba(255,248,242,0.7)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(196,200,191,0.35)",
    padding: 16,
  },
  booksLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  booksIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(138,154,132,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  booksEmoji: { fontSize: 20 },
  booksTitle: { color: colors.text, fontSize: 15, fontWeight: "600" },
  booksSub: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
    maxWidth: 200,
  },

  // Bento
  bentoRow: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 24,
    marginTop: 20,
  },
  bentoBox: { flex: 1, borderRadius: 18, padding: 18, gap: 8 },
  bentoLabel: { color: colors.text, fontSize: 13 },
  bentoValue: { color: colors.primary, fontSize: 20, fontWeight: "700" },

  // FAB
  fab: {
    position: "absolute",
    right: 24,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.primary,
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
});
