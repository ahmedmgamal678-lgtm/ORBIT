import type { OrbitMode } from "@/lib/orbit/core";

export type OrbitCapabilityStatus = "available" | "proposal_only" | "planned";
export type OrbitPermission = "none" | "user_confirmation" | "device_permission" | "account_connection";

export type OrbitCapability = {
  id: string;
  label: string;
  description: string;
  modes: OrbitMode[];
  status: OrbitCapabilityStatus;
  permission: OrbitPermission;
  category: "intelligence" | "device" | "productivity" | "personal" | "business" | "gaming";
};

/**
 * Single source of truth for the product capability roadmap.
 * "planned" and "proposal_only" must never be presented as executable.
 */
export const ORBIT_CAPABILITIES: readonly OrbitCapability[] = [
  { id: "chat", label: "محادثة ذكية", description: "محادثة نصية عبر مزود الذكاء الاصطناعي المضبوط حاليًا.", modes: ["game", "work", "free", "personal", "business"], status: "available", permission: "none", category: "intelligence" },
  { id: "memory", label: "الذاكرة", description: "استرجاع الذكريات المحفوظة ذات الصلة بالمحادثة.", modes: ["game", "work", "free", "personal", "business"], status: "available", permission: "none", category: "intelligence" },
  { id: "mode_context", label: "أوضاع ORBIT الخمسة", description: "تعليمات وسياق مختلف لكل وضع.", modes: ["game", "work", "free", "personal", "business"], status: "available", permission: "none", category: "intelligence" },
  { id: "task_management", label: "إدارة المهام", description: "إنشاء المهام ومراجعتها عبر واجهات المهام الحالية.", modes: ["work", "personal", "business"], status: "available", permission: "user_confirmation", category: "productivity" },
  { id: "web_research", label: "البحث على الإنترنت", description: "البحث وتجميع المصادر؛ التنفيذ يعتمد على أداة بحث متصلة.", modes: ["game", "work", "free", "personal", "business"], status: "proposal_only", permission: "none", category: "intelligence" },
  { id: "file_analysis", label: "تحليل الملفات", description: "قراءة الملفات التي يختارها المستخدم وتحليلها.", modes: ["work", "free", "business"], status: "planned", permission: "device_permission", category: "productivity" },
  { id: "desktop_control", label: "التحكم في الكمبيوتر", description: "فتح التطبيقات وتنفيذ إجراءات محلية من تطبيق سطح المكتب.", modes: ["game", "work", "free", "personal"], status: "planned", permission: "device_permission", category: "device" },
  { id: "voice", label: "الصوت", description: "التحدث والاستماع والتحكم الصوتي.", modes: ["game", "work", "free", "personal", "business"], status: "planned", permission: "device_permission", category: "device" },
  { id: "email", label: "البريد الإلكتروني", description: "قراءة الرسائل وتجهيز الردود وإرسالها بعد التأكيد.", modes: ["work", "personal", "business"], status: "planned", permission: "account_connection", category: "productivity" },
  { id: "calendar", label: "التقويم", description: "عرض المواعيد وإدارة الأحداث بعد ربط الحساب.", modes: ["work", "personal", "business"], status: "planned", permission: "account_connection", category: "personal" },
  { id: "game_companion", label: "مساعد الألعاب", description: "معلومات اللعبة والإعدادات ومساعدة الأداء.", modes: ["game"], status: "planned", permission: "none", category: "gaming" },
  { id: "business_workspace", label: "مساحة إدارة الأعمال", description: "إدارة العملاء والعمليات والتقارير ضمن مساحة عمل منفصلة.", modes: ["business"], status: "planned", permission: "account_connection", category: "business" },
] as const;

export function getOrbitCapabilities(mode?: OrbitMode) {
  return ORBIT_CAPABILITIES
    .filter((capability) => !mode || capability.modes.includes(mode))
    .map((capability) => ({ ...capability, modes: [...capability.modes] }));
}
