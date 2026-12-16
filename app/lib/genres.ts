/** Géneros base. `phrase` personaliza la pantalla de bienvenida según lo que más escuchas. */
export const GENRES = [
  { id: "pop", label: "Pop", emoji: "🎤", color: "#e11d48", phrase: "Pop para cantar a todo pulmón" },
  { id: "rock", label: "Rock", emoji: "🎸", color: "#7c3aed", phrase: "Rock a todo volumen" },
  { id: "hip-hop", label: "Hip Hop", emoji: "🎧", color: "#d97706", phrase: "Beats y rimas para tu día" },
  { id: "electronica", label: "Electrónica", emoji: "🎛️", color: "#0891b2", phrase: "Que nunca pare el beat" },
  { id: "jazz", label: "Jazz", emoji: "🎷", color: "#059669", phrase: "Jazz para ir sin prisa" },
  { id: "clasica", label: "Clásica", emoji: "🎻", color: "#4338ca", phrase: "Clásicos que nunca pasan de moda" },
  { id: "rnb", label: "R&B", emoji: "🎵", color: "#be185d", phrase: "R&B suave, como te gusta" },
  { id: "latina", label: "Latina", emoji: "💃", color: "#ea580c", phrase: "Ritmo latino encendido" },
  { id: "reggaeton", label: "Reggaeton", emoji: "🔥", color: "#dc2626", phrase: "El perreo ya está listo" },
  { id: "indie", label: "Indie", emoji: "🌿", color: "#16a34a", phrase: "Lo indie que te define" },
  { id: "metal", label: "Metal", emoji: "🤘", color: "#374151", phrase: "Metal sin piedad" },
  { id: "kpop", label: "K-Pop", emoji: "💜", color: "#a855f7", phrase: "K-Pop a todo color" },
  { id: "country", label: "Country", emoji: "🤠", color: "#b45309", phrase: "Country para el camino" },
  { id: "blues", label: "Blues", emoji: "🎺", color: "#1d4ed8", phrase: "Blues para el alma" },
  { id: "soul", label: "Soul", emoji: "✨", color: "#9333ea", phrase: "Soul con sentimiento" },
  { id: "punk", label: "Punk", emoji: "⚡", color: "#65a30d", phrase: "Punk rápido y fuerte" },
];

export type Genre = (typeof GENRES)[number];
