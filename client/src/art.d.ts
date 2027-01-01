/* Kiểu cho hai bộ vẽ viết bằng JS trong src/art (chúng tự gắn vào globalThis). */
type Dir = "down" | "up" | "left" | "right";

interface CharacterPreset {
  id: string;
  label: string;
}

declare var LangPhoArt: {
  PRESETS: CharacterPreset[];
  PUPILS: CharacterPreset[];
  bakeFrame(p: CharacterPreset, dir: Dir, t: number, walking: boolean | "run" | `act:${string}`, outW: number, ss: number): Promise<HTMLCanvasElement>;
  /** Bàn tay cầm dụng cụ ở khung động tác (toạ độ trong khung 64x96 của nhân vật). */
  handAt(p: CharacterPreset, dir: Dir, kind: string, t: number): { x: number; y: number; ang: number; tilt: number; behind: boolean };
};

declare var LangPhoBuild: {
  LIST: { id: string; w: number; h: number; foot: number }[];
  GATE: { w: number; h: number; foot: number };
  buildingSVG(id: string, width?: number): string;
  gateSVG(style: string, number: number, owner: string, width?: number): string;
};

declare var LangPhoFurn: {
  IDS: string[];
  furnitureSVG(id: string, w: number, h: number, width?: number): string;
};

declare var LangPhoCrops: {
  /** look: 0 hạt, 1 mầm, 2 cây non, 3 cây lớn, 4 chín, "dead" héo. Khung W x H, chân cây ở FOOT. */
  cropSVG(id: string, look: number | string, width?: number): string;
  W: number;
  H: number;
  FOOT: number;
};

declare var LangPhoTools: {
  toolSVG(tool: string, tier: number, width?: number): string;
  nodeSVG(kind: string, width?: number): string;
  itemSVG(kind: string, width?: number): string; // vật phẩm: co, cui, go
  ITEM_ART: Record<string, { w: number; h: number }>;
  NODE_ART: Record<string, { w: number; h: number; foot: number }>;
  TIER_COLORS: string[];
};
