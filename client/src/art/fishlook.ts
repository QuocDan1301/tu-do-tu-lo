/*
 * Dáng và màu của từng loài cá, dùng chung cho hình trong túi (tools.js) và mô hình 3D (items.ts).
 * `form`: cá đuối dẹt như chiếc quạt, cá chình dài như lươn, cá cờ có mũi kiếm và vây buồm; không ghi là cá thường.
 */
export interface FishLook {
  len: number; h: number; body: string; back: string; belly: string;
  form?: "duoi" | "chinh" | "co";
  bars?: string; spots?: string; line?: string; // sọc đứng, đốm, vệt dọc thân
  whisker?: boolean; fin?: string; fork?: boolean; // râu; màu vây; đuôi chẻ hai
}
export const FISH_LOOK: Record<string, FishLook> = {
  ca_ro: { len: 0.9, h: 1, body: "#8a8a4e", back: "#5e6236", belly: "#c9c08a", bars: "#4a4c2a" },
  ca_diec: { len: 0.85, h: 1.15, body: "#c9c2a0", back: "#8f8a6a", belly: "#efe8cc" },
  ca_tre: { len: 1.15, h: 0.85, body: "#5a5650", back: "#3a3632", belly: "#9a948a", whisker: true },
  ca_chep: { len: 1.1, h: 1.1, body: "#c08a3c", back: "#8a5a24", belly: "#ecca86", whisker: true, spots: "#a06a2c" },
  ca_loc: { len: 1.25, h: 0.82, body: "#4e5a3e", back: "#2f3826", belly: "#b8b896", spots: "#26301e" },
  ca_bong: { len: 0.75, h: 0.72, body: "#b39a6a", back: "#7d6540", belly: "#e2d2a4", spots: "#6e5836" },
  ca_ro_phi: { len: 1, h: 1.22, body: "#8f9aa0", back: "#5f6b74", belly: "#d9dcd4", bars: "#55616a", fin: "#a8646a" },
  ca_me: { len: 1.15, h: 1.12, body: "#b9c4cc", back: "#6f7f8c", belly: "#f1f3f0" },
  ca_thac_lac: { len: 1.12, h: 1.3, body: "#c9cfd0", back: "#6d767c", belly: "#eceeea", spots: "#3d464c", fin: "#8b949a" },
  ca_tram: { len: 1.35, h: 0.95, body: "#a3a567", back: "#6a7040", belly: "#e6e0ba" },
  ca_lang: { len: 1.4, h: 0.82, body: "#7f8894", back: "#4c5563", belly: "#dfe0dc", whisker: true, fork: true },
  ca_chinh: { len: 1.5, h: 0.62, body: "#6a6238", back: "#3f3b22", belly: "#d8c98a", form: "chinh", spots: "#322e1a" },
  ca_chep_vang: { len: 1.12, h: 1.14, body: "#ffb52a", back: "#f0702a", belly: "#ffe9a0", whisker: true, fin: "#ff7a2f", spots: "#ffdf6a" },
  ca_tram_den: { len: 1.45, h: 1.02, body: "#3f4650", back: "#23282f", belly: "#8d949a" },
  ca_doi: { len: 1.02, h: 0.8, body: "#aebbc0", back: "#64757c", belly: "#f0f2ee", fork: true },
  ca_nuc: { len: 0.98, h: 0.72, body: "#9fc0c8", back: "#3d7286", belly: "#f3f4ee", line: "#e6c34a", fork: true },
  ca_bac_ma: { len: 1, h: 0.86, body: "#b4cfd0", back: "#2f7f86", belly: "#f6f5ec", spots: "#23636a", fork: true },
  ca_chim: { len: 0.9, h: 1.62, body: "#cfd6da", back: "#8894a0", belly: "#f4f5f2", fork: true },
  ca_hong: { len: 1.12, h: 1.2, body: "#e8604e", back: "#b93a34", belly: "#ffc9b4", fin: "#d2463c" },
  ca_mu: { len: 1.22, h: 1.2, body: "#a8744a", back: "#6f4528", belly: "#e2c49a", spots: "#5a3218", fin: "#7f5030" },
  ca_thu: { len: 1.5, h: 0.8, body: "#9db6c6", back: "#2f5672", belly: "#f0f3f2", bars: "#456a84", fork: true },
  ca_duoi: { len: 1.2, h: 1, body: "#8a7a62", back: "#6a5c48", belly: "#efe6d2", form: "duoi", spots: "#4f8fb4" },
  ca_ngu: { len: 1.42, h: 1.16, body: "#7f9fbc", back: "#1f3f66", belly: "#eef2f4", fin: "#f0c43c", fork: true },
  ca_co: { len: 1.5, h: 0.92, body: "#4f86b8", back: "#1c3a70", belly: "#dfeaf2", form: "co", fin: "#2a4f94", bars: "#8fc0e4", fork: true },
};
