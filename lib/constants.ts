import type { TowerType, EnemyType } from "./types"

export const GRID_COLS = 12
export const GRID_ROWS = 6
export const CELL_SIZE = 70
export const CANVAS_WIDTH = GRID_COLS * CELL_SIZE
export const CANVAS_HEIGHT = GRID_ROWS * CELL_SIZE

export const TOWER_ELEMENT: Record<TowerType, "fire" | "water" | "earth" | "wind" | "light" | "dark"> = {
  equality: "light",
  harmony: "water",
  filial: "fire",
  responsibility: "earth",
  education: "wind",
  culture: "dark",
}

export const ENEMY_ELEMENT: Record<EnemyType, "fire" | "water" | "earth" | "wind" | "light" | "dark"> = {
  violence: "fire",
  patriarchy: "earth",
  irresponsibility: "water",
  indifference: "dark",
  loose: "wind",
  addiction: "light",
}

export const ELEMENT_COUNTERS: Record<string, { strong: string[]; weak: string[] }> = {
  fire: { strong: ["wind", "dark"], weak: ["water", "earth"] },
  water: { strong: ["fire", "earth"], weak: ["wind", "light"] },
  earth: { strong: ["light", "water"], weak: ["fire", "dark"] },
  wind: { strong: ["earth", "light"], weak: ["fire", "water"] },
  light: { strong: ["dark", "fire"], weak: ["earth", "wind"] },
  dark: { strong: ["water", "wind"], weak: ["light", "fire"] },
}

export const TOWER_INFO: Record<
  TowerType,
  {
    name: string
    color: string
    secondaryColor: string
    damage: number
    range: number
    fireRate: number
    description: string
    element: string
    elementName: string
    counters: string[]
    weakTo: string[] // Added weakTo property to show what counters this tower
  }
> = {
  equality: {
    name: "Binh Dang",
    color: "#3B82F6",
    secondaryColor: "#60A5FA",
    damage: 15,
    range: 150,
    fireRate: 1200,
    hp: 100,
    description: "He Anh sang",
    element: "light",
    elementName: "Anh sang",
    counters: ["Bóng tối", "Lửa"],
    weakTo: ["Đất", "Gió"], // light is weak to earth and wind
  },
  harmony: {
    name: "Hoa Thuan",
    color: "#06B6D4",
    secondaryColor: "#22D3EE",
    damage: 10,
    range: 120,
    fireRate: 1000,
    hp: 100,
    description: "He Nuoc",
    element: "water",
    elementName: "Nuoc",
    counters: ["Lửa", "Đất"],
    weakTo: ["Gió", "Ánh sáng"], // water is weak to wind and light
  },
  filial: {
    name: "Hieu Thao",
    color: "#EF4444",
    secondaryColor: "#F87171",
    damage: 20,
    range: 130,
    fireRate: 1400,
    hp: 100,
    description: "He Lua",
    element: "fire",
    elementName: "Lua",
    counters: ["Gió", "Bóng tối"],
    weakTo: ["Nước", "Đất"], // fire is weak to water and earth
  },
  responsibility: {
    name: "Trach Nhiem",
    color: "#F59E0B",
    secondaryColor: "#FBBF24",
    damage: 18,
    range: 140,
    fireRate: 1100,
    hp: 100,
    description: "He Dat",
    element: "earth",
    elementName: "Dat",
    counters: ["Ánh sáng", "Nước"],
    weakTo: ["Lửa", "Bóng tối"], // earth is weak to fire and dark
  },
  education: {
    name: "Giao Duc",
    color: "#8B5CF6",
    secondaryColor: "#A78BFA",
    damage: 25,
    range: 160,
    fireRate: 1500,
    hp: 100,
    description: "He Gio",
    element: "wind",
    elementName: "Gio",
    counters: ["Đất", "Ánh sáng"],
    weakTo: ["Lửa", "Nước"], // wind is weak to fire and water
  },
  culture: {
    name: "Van Hoa",
    color: "#1F2937",
    secondaryColor: "#4B5563",
    damage: 12,
    range: 180,
    fireRate: 900,
    hp: 100,
    description: "He Bong toi",
    element: "dark",
    elementName: "Bong toi",
    counters: ["Nước", "Gió"],
    weakTo: ["Ánh sáng", "Lửa"], // dark is weak to light and fire
  },
}

export const ENEMY_INFO: Record<
  EnemyType,
  {
    name: string
    color: string
    secondaryColor: string
    hp: number
    speed: number
    damage: number
    element: string
    elementName: string
  }
> = {
  violence: {
    name: "Bao luc gia dinh",
    color: "#DC2626",
    secondaryColor: "#B91C1C",
    hp: 100,
    speed: 0.8,
    damage: 15,
    element: "fire",
    elementName: "Lua",
  },
  patriarchy: {
    name: "Gia truong",
    color: "#78350F",
    secondaryColor: "#92400E",
    hp: 80,
    speed: 0.6,
    damage: 10,
    element: "earth",
    elementName: "Dat",
  },
  irresponsibility: {
    name: "Thieu trach nhiem",
    color: "#0891B2",
    secondaryColor: "#0E7490",
    hp: 60,
    speed: 1.0,
    damage: 8,
    element: "water",
    elementName: "Nuoc",
  },
  indifference: {
    name: "Vo cam",
    color: "#1F2937",
    secondaryColor: "#374151",
    hp: 70,
    speed: 0.9,
    damage: 12,
    element: "dark",
    elementName: "Bong toi",
  },
  loose: {
    name: "Song buong tha",
    color: "#65A30D",
    secondaryColor: "#84CC16",
    hp: 50,
    speed: 1.2,
    damage: 6,
    element: "wind",
    elementName: "Gio",
  },
  addiction: {
    name: "Nghien game",
    color: "#FACC15",
    secondaryColor: "#FDE047",
    hp: 40,
    speed: 1.4,
    damage: 5,
    element: "light",
    elementName: "Anh sang",
  },
}

export const WAVE_DURATION = 20 // 20 giay moi wave
export const BOSS_HP_MULTIPLIER = 10 // Boss co HP gap 10 lan
export const BOSS_DAMAGE_MULTIPLIER = 3 // Boss gay sat thuong gap 3 lan
export const TOWER_HP = 100 // HP mac dinh cua tru

export const ELITE_SPAWN_CHANCE = 0.15 // 15% chance to spawn elite
export const ELITE_HP_MULTIPLIER = 2.5 // Elite co HP gap 2.5 lan
export const ELITE_DAMAGE_MULTIPLIER = 1.5 // Elite gay sat thuong gap 1.5 lan
export const ELITE_FIRE_RATE = 2000
export const ELITE_PROJECTILE_SPEED = 6
export const ELITE_PROJECTILE_DAMAGE = 10
export const COINS_PER_ELITE = 1
export const COINS_PER_WAVE = 5
export const UPGRADE_COST = 1
export const HEAL_BASE_COST = 3
export const HEAL_AMOUNT = 30

export const BOSS_INFO = {
  name: "Suy thoai gia tri",
  color: "#7C3AED",
  secondaryColor: "#A855F7",
  hp: 500,
  speed: 0.3,
  damage: 25,
  attackRange: 100, // tang range vi boss lon hon
  attackCooldown: 2000,
  size: 3, // boss kich co 3x3 o
}

export const QUESTIONS = [
  {
    question: "Gia dinh trong thoi ky qua do len CNXH co vai tro gi?",
    options: ["Chi la noi o", "Te bao cua xa hoi, nen tang cua quoc gia", "Khong quan trong", "Chi de sinh con"],
    correct: 1,
  },
  {
    question: "Nguyen tac co ban xay dung gia dinh XHCN la gi?",
    options: ["Gia truong", "Binh dang, tien bo, hanh phuc", "Phu nu lam noi tro", "Nam gioi quyet dinh"],
    correct: 1,
  },
  {
    question: "Thach thuc lon nhat cua gia dinh hien dai la gi?",
    options: ["Thieu tien", "Bao luc gia dinh va ly hon tang", "Khong co nha", "Thieu xe hoi"],
    correct: 1,
  },
  {
    question: "Nghia vu cua con cai doi voi cha me?",
    options: ["Khong can quan tam", "Yeu thuong, kinh trong, cham soc", "Chi can cho tien", "Bo mac khi gia"],
    correct: 1,
  },
  {
    question: "Binh dang gioi trong gia dinh nghia la gi?",
    options: [
      "Phu nu lam het viec nha",
      "Vo chong cung chia se trach nhiem",
      "Chong la chu gia dinh",
      "Khong ai lam gi",
    ],
    correct: 1,
  },
  {
    question: "Giao duc gia dinh co vai tro gi?",
    options: ["Khong can thiet", "Hinh thanh nhan cach con nguoi", "Chi day hoc", "Chi cho an uong"],
    correct: 1,
  },
  {
    question: "Chuc nang co ban cua gia dinh la gi?",
    options: ["Kiem tien", "Sinh san, kinh te, giao duc, tinh cam", "Chi an ngu", "Choi game"],
    correct: 1,
  },
  {
    question: "Hon nhan tien bo dua tren co so nao?",
    options: ["Tien bac", "Tinh yeu tu nguyen, binh dang", "Ep buoc", "Cha me dat dau con ngoi day"],
    correct: 1,
  },
  {
    question: "Bao luc gia dinh gay ra hau qua gi?",
    options: ["Khong sao", "Ton thuong the chat va tinh than", "Vui ve hon", "Tre em khoe manh"],
    correct: 1,
  },
  {
    question: "Nha nuoc co vai tro gi voi gia dinh?",
    options: ["Khong quan tam", "Bao ve va ho tro gia dinh phat trien", "Can thiep vao moi viec", "Thu thue thoi"],
    correct: 1,
  },
  {
    question: "Truyen thong tot dep cua gia dinh Viet Nam?",
    options: ["Gia truong", "Hieu thao, hoa thuan, yeu thuong", "Bao luc", "Vo cam"],
    correct: 1,
  },
  {
    question: "Gia dinh van hoa moi can co gi?",
    options: ["Giau co", "Am no, binh dang, tien bo, hanh phuc", "Nhieu con", "Nha to"],
    correct: 1,
  },
  {
    question: "Quyen tre em trong gia dinh la gi?",
    options: ["Khong co quyen", "Duoc yeu thuong, cham soc, giao duc", "Chi can an", "Lam viec kiem tien"],
    correct: 1,
  },
  {
    question: "Xay dung gia dinh hanh phuc can gi?",
    options: ["Tien that nhieu", "Tinh yeu, trach nhiem, chia se", "O rieng", "Khong noi chuyen"],
    correct: 1,
  },
  {
    question: "Che do hon nhan o Viet Nam hien nay?",
    options: ["Da the", "Mot vo mot chong, binh dang", "Khong can ket hon", "Tu do hoan toan"],
    correct: 1,
  },
]
