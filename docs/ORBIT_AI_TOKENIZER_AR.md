# ORBIT AI — Tokenizer عربي/إنجليزي ودمجه بالتدريب

أُضيف Tokenizer تجريبي من نوع byte-level BPE:
- يحافظ على كل بايت UTF-8 كرمز أساسي، لذلك يستطيع تمثيل العربية والإنجليزية والرموز التعبيرية.
- يتعلم دمج أزواج الرموز المتكررة.
- يدعم الحفظ والتحميل بصيغة JSON.
- يملك byte fallback، فيظل أي نص جديد قابلًا للترميز.

## 1) تدريب القاموس

```powershell
py -m pip install -r requirements-orbit-ai.txt
py -m orbit_ai.train_tokenizer --data data/orbit_corpus.txt --vocab-size 512 --out artifacts/orbit-tokenizer.json
```

## 2) تدريب النموذج باستخدام BPE

```powershell
py -m orbit_ai.train --data data/orbit_corpus.txt --tokenizer artifacts/orbit-tokenizer.json --steps 20 --context 32 --width 32 --layers 1 --heads 2 --batch-size 2 --eval-interval 10 --eval-iters 2 --out artifacts/orbit-bpe.pt
```

يمكن زيادة الخطوات والأبعاد لاحقًا بعد استخدام مجموعة بيانات كبيرة ومرخصة وقياس الموارد. العينة الحالية داخل المستودع للاختبارات فقط وليست بيانات تدريب جادة.

## 3) تشغيل النموذج المحفوظ

```powershell
py -m orbit_ai.chat --checkpoint artifacts/orbit-bpe.pt
```

يُحفظ نوع الترميز وعمليات الدمج داخل checkpoint؛ لذلك لا يحتاج تشغيل المحادثة إلى ملف tokenizer منفصل.

## 4) الاختبارات

```powershell
py -m unittest discover -s tests -v
```

## حدود الإصدار

هذا BPE أولي مبني على تسلسل البايتات الكامل، وليس tokenizer إنتاجيًا مدربًا على corpus واسع أو مقسمًا إلى كلمات. تم دمجه الآن مع مسار التدريب والتشغيل المحلي، لكن لا يزال النموذج صغيرًا ومن الصفر، ولم يُثبت بعد أنه يقدم محادثة مفيدة. لا يوجد instruction tuning أو دمج مع تطبيق Electron. يلزم نجاح CI وتجربة محلية قبل اعتماد هذا المسار.
