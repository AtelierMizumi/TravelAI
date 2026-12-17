export type QualityTier = "low" | "medium" | "high";
export type HybridRenderMode =
  | "gaussian_splat"
  | "photogrammetry_mesh"
  | "panorama_depth_fallback";

export interface WalkableBounds {
  min: [number, number, number];
  max: [number, number, number];
}

export interface LandmarkHotspot {
  id: string;
  stopId: string;
  name: string;
  shortDescription: string;
  culturalNote: string;
  imageUrl: string;
  worldPosition: [number, number, number];
  targetRoute: string;
}

export interface ImmersiveLocationMetadata {
  id: string;
  name: string;
  location: string;
  description: string;
  splatUrl: string | null;
  meshUrl: string | null;
  collisionUrl: string | null;
  panoramaUrl: string;
  depthMapUrl: string;
  thumbnailUrl: string;
  cameraStartPosition: [number, number, number];
  cameraStartRotation: [number, number, number];
  walkableBounds: WalkableBounds;
  landmarks: LandmarkHotspot[];
  assetStatus: "ready" | "pending_splat_and_mesh" | "missing";
  assetLicense: string;
  sourceAttribution: string;
}

export interface QualityProfile {
  tier: QualityTier;
  maxDpr: number;
  segX: number;
  segY: number;
  antialias: boolean;
}

export const DEFAULT_WALKABLE_BOUNDS: WalkableBounds = {
  min: [-0.85, -0.35, -1.05],
  max: [0.85, 0.45, 0.65],
};

export const HOI_AN_LANDMARKS: LandmarkHotspot[] = [
  {
    id: "hoi-an-yellow-house",
    stopId: "hoi-an-corner",
    name: "Nhà cổ Tường Vàng Hội An",
    shortDescription:
      "Kiến trúc nhà gỗ 2 tầng thế kỷ XVII–XIX với mái ngói âm dương và mặt tiền tường vôi vàng đặc trưng.",
    culturalNote:
      "Di sản kiến trúc giao thoa Việt – Hoa – Nhật, thích nghi với khí hậu ven sông Thu Bồn.",
    imageUrl: "/images/journey/01-hoi-an.jpg",
    worldPosition: [0.35, 0.18, -4.1],
    targetRoute: "/explore",
  },
  {
    id: "hoi-an-lantern-street",
    stopId: "hoi-an-corner",
    name: "Phố Đèn Lồng thủ công",
    shortDescription:
      "Dãy đèn lồng lụa nhiều màu sắc treo dọc các tuyến phố đi bộ cổ kính của Hội An.",
    culturalNote:
      "Làng nghề đèn lồng Hội An có lịch sử hơn 400 năm, biểu tượng văn hóa mỗi dịp đêm rằm.",
    imageUrl: "/images/journey/01b-hoi-an-street.jpg",
    worldPosition: [1.95, 0.32, -3.7],
    targetRoute: "/explore",
  },
  {
    id: "hoi-an-chua-cau",
    stopId: "hoi-an-street",
    name: "Chùa Cầu (Cầu Nhật Bản)",
    shortDescription:
      "Công trình cầu gỗ có mái che nổi tiếng do cộng đồng thương nhân Nhật Bản xây dựng đầu thế kỷ XVII.",
    culturalNote: "Biểu tượng lịch sử gắn liền với thương cảng quốc tế Hội An xưa.",
    imageUrl: "/images/landmarks/chua_cau_hoi_an.jpg",
    worldPosition: [-0.55, 0.12, -4.1],
    targetRoute: "/explore",
  },
];

export function detectQualityTier(env: {
  width: number;
  deviceMemory?: number;
  hardwareConcurrency?: number;
}): QualityProfile {
  const { width, deviceMemory, hardwareConcurrency } = env;
  const lowMem = deviceMemory !== undefined && deviceMemory <= 2;
  const lowCores = hardwareConcurrency !== undefined && hardwareConcurrency <= 4;

  if (width < 480 || lowMem || (width < 768 && lowCores)) {
    return { tier: "low", maxDpr: 1.0, segX: 48, segY: 32, antialias: false };
  }
  if (width < 1024 || (deviceMemory !== undefined && deviceMemory <= 4)) {
    return { tier: "medium", maxDpr: 1.5, segX: 72, segY: 48, antialias: false };
  }
  return { tier: "high", maxDpr: 2.0, segX: 128, segY: 88, antialias: true };
}

export function clampCameraToWalkableBounds(
  position: [number, number, number],
  bounds: WalkableBounds = DEFAULT_WALKABLE_BOUNDS,
): [number, number, number] {
  return [
    Math.max(bounds.min[0], Math.min(bounds.max[0], position[0])),
    Math.max(bounds.min[1], Math.min(bounds.max[1], position[1])),
    Math.max(bounds.min[2], Math.min(bounds.max[2], position[2])),
  ];
}

export function resolveRenderMode(
  metadata?: Pick<ImmersiveLocationMetadata, "splatUrl" | "meshUrl"> | null,
): HybridRenderMode {
  if (metadata?.splatUrl && metadata.splatUrl.trim().length > 0) {
    return "gaussian_splat";
  }
  if (metadata?.meshUrl && metadata.meshUrl.trim().length > 0) {
    return "photogrammetry_mesh";
  }
  return "panorama_depth_fallback";
}
