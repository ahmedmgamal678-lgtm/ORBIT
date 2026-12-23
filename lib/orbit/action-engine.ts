import { evaluateOrbitToolProposal, type OrbitToolMode } from "@/lib/orbit/tools";

export type OrbitActionStatus = "blocked" | "proposed" | "awaiting_confirmation";

export type OrbitActionPlan = {
  id: string;
  toolId: string;
  mode: OrbitToolMode;
  status: OrbitActionStatus;
  steps: string[];
  requiresConfirmation: boolean;
  executable: false;
  createdAt: string;
  message: string;
};

const VALID_MODES: readonly OrbitToolMode[] = ["game", "work", "free", "personal", "business"];

const STEP_TEMPLATES: Record<string, string[]> = {
  search_web: ["تحديد سؤال البحث والكلمات المفتاحية", "جمع مصادر مناسبة", "تلخيص النتائج مع توضيح المصادر"],
  create_task: ["مراجعة عنوان المهمة وتفاصيلها", "تحديد الموعد إن وُجد", "طلب تأكيد المستخدم قبل الحفظ"],
  read_file: ["اختيار الملف صراحةً من المستخدم", "التحقق من صلاحية الوصول", "قراءة المحتوى وتقديم ملخص"],
  open_app: ["تحديد التطبيق المطلوب", "التحقق من مسار التطبيق وصلاحية الجهاز", "طلب تأكيد المستخدم قبل الفتح"],
  send_email: ["تجهيز المستلم والموضوع والرسالة", "عرض المسودة للمراجعة", "طلب تأكيد منفصل قبل الإرسال"],
  delete_file: ["تحديد الملف المقصود دون تخمين", "عرض اسم الملف وموقعه", "طلب تأكيد صريح قبل أي حذف"],
};

export function createOrbitActionPlan(input: {
  toolId: string;
  mode: string;
  payload: Record<string, unknown>;
}): OrbitActionPlan {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  if (!VALID_MODES.includes(input.mode as OrbitToolMode)) {
    return {
      id, toolId: input.toolId, mode: "personal", status: "blocked",
      steps: [], requiresConfirmation: true, executable: false, createdAt,
      message: "وضع ORBIT غير صالح؛ لم يتم إنشاء إجراء قابل للتنفيذ.",
    };
  }

  const mode = input.mode as OrbitToolMode;
  const decision = evaluateOrbitToolProposal({ toolId: input.toolId, mode, input: input.payload });
  if (!decision.allowed) {
    return {
      id, toolId: input.toolId, mode, status: "blocked",
      steps: [], requiresConfirmation: true, executable: false, createdAt,
      message: decision.reason,
    };
  }

  return {
    id, toolId: input.toolId, mode,
    status: decision.status === "awaiting_confirmation" ? "awaiting_confirmation" : "proposed",
    steps: STEP_TEMPLATES[input.toolId] ?? ["مراجعة الطلب", "التحقق من الصلاحيات", "عرض النتيجة للمستخدم"],
    requiresConfirmation: decision.status === "awaiting_confirmation",
    executable: false,
    createdAt,
    message: "تم إعداد خطة فقط. لم يتم تنفيذ أي إجراء ولم يتم حفظ بيانات خارج هذه الاستجابة.",
  };
}
