# ORBIT AI — المرحلة الثالثة: Tokenizer عربي/إنجليزي

أُضيف Tokenizer تجريبي من نوع byte-level BPE:
- يحافظ على كل بايت UTF-8 كرمز أساسي، لذلك يستطيع تمثيل العربية والإنجليزية والرموز التعبيرية دون قاموس أحرف ثابت.
- يتعلم دمج أزواج البايتات/الرموز المتكررة من النصوص المقدمة له.
- يدعم الحفظ والتحميل بصيغة JSON.
- يملك byte fallback؛ أي نص جديد يظل قابلًا للترميز حتى لو لم يظهر في بيانات التدريب.

## التدريب

```powershell
py -m pip install -r requirements-orbit-ai.txt
py -m orbit_ai.train_tokenizer --data data/orbit_corpus.txt --vocab-size 512 --out artifacts/orbit-tokenizer.json
```

## الاختبارات

```powershell
py -m unittest tests.test_orbit_tokenizer -v
```

## تنبيه هندسي

هذا إصدار أولي للتجارب، وليس بعدُ مدمجًا مع Transformer؛ النموذج الحالي ما زال يتوقع IDs من 0 إلى 255. الخطوة التالية هي تعديل النموذج والتدريب والاستدلال ليقرأوا قاموس الـBPE نفسه، مع حفظ نسخة الـtokenizer داخل checkpoint أو ربطه بإصدار ثابت. لا تستخدم tokenizer مدرّبًا على عينة المستودع الصغيرة باعتباره قاموسًا نهائيًا.
