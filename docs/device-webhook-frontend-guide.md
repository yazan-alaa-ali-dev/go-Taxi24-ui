# دليل إعداد الـ Webhook لكل رقم (Per-Device Webhook)

> **الجمهور المستهدف:** فريق الـ Frontend المسؤول عن واجهة إدارة الأرقام (devices).
> **الغرض:** توضيح عقد الـ API الجديد الخاص بـ `webhook configuration` لكل رقم.
> **المرجع:** `src/ui/rest/device.go` و `src/pkg/utils/webhook.go` وملف `openapi.yaml`.

---

## 1. الفكرة العامة (Overview)

كل رقم واتساب مسجَّل في النظام يُمثَّل بكيان `device` له معرّف `device_id`.

يمتلك كل `device` إعدادات `webhook` مستقلة خاصة به، ولا يتشارك فيها مع غيره.

عند وصول أي `event` (رسالة، تفاعل، إيصال قراءة…) يُرسَل الحدث إلى الـ `webhook URL` الخاص بالرقم.

### قاعدة الأولوية (Precedence Rule)

| الحالة | الوجهة الفعلية للحدث |
|--------|----------------------|
| الرقم يملك `webhook_url` خاص به | يُرسَل الحدث إلى `device webhook_url` فقط |
| الرقم بلا `webhook_url` | يُرسَل إلى قائمة `global WHATSAPP_WEBHOOK` في الخادم |
| الرقم معطَّل (`webhook_enabled = false`) | **لا يُرسَل الحدث إطلاقاً**، ولا fallback |

كل حقل في إعدادات الرقم إمّا **قيمة خاصة بالرقم**، أو **وراثة (inherit)** من الإعداد العام في الخادم.

---

## 2. الـ Endpoints المتاحة

| Method | Path | الوظيفة | Permission المطلوبة |
|--------|------|---------|---------------------|
| `POST` | `/devices` | إنشاء رقم جديد مع `webhook` اختياري | `devices.create` |
| `GET` | `/devices/{device_id}/webhook` | قراءة الإعدادات المخزَّنة والفعلية | `devices.webhook.read` |
| `PATCH` | `/devices/{device_id}/webhook` | تعديل إعدادات الـ `webhook` | `devices.webhook.write` |
| `PATCH` | `/devices/{device_id}/webhook/enabled` | تشغيل أو إيقاف الإرسال فقط | `devices.webhook.write` |

**ملاحظات عامة:**

- جميع الطلبات تتطلّب `Authorization: Bearer <token>` صالحاً.
- غياب الصلاحية يُرجِع `403 PERMISSION_DENIED`؛ غياب المصادقة يُرجِع `401`.
- يُطبَّق `device ownership guard`: المستخدم لا يصل إلا لأرقام حسابه (`account`).
- الـ endpoint `GET /devices` **لا يُرجِع** حقول الـ `webhook`؛ تُقرأ من `GET .../webhook`.

---

## 3. حقول الإعدادات (Fields Reference)

| الحقل | النوع | الوصف | القيمة التي تعني "وراثة" |
|-------|-------|-------|--------------------------|
| `webhook_url` | `string` | عنوان الـ endpoint المستقبِل للأحداث | `""` → استخدام `global WHATSAPP_WEBHOOK` |
| `webhook_secret` | `string` | المفتاح السرّي (secret) للمصادقة أو التوقيع | `""` → استخدام `WHATSAPP_WEBHOOK_SECRET` |
| `webhook_events` | `string` | قائمة الأحداث المسموحة، مفصولة بفاصلة (comma-separated) | `""` → استخدام `WHATSAPP_WEBHOOK_EVENTS` |
| `webhook_insecure_skip_verify` | `boolean` | تجاوز التحقق من `TLS certificate` | `false` → اتباع الإعداد العام |
| `webhook_header_name` | `string` | اسم الـ HTTP header الحامل للـ credential | `""` أو `null` → `WHATSAPP_WEBHOOK_HEADER` |
| `webhook_sign` | `boolean \| null` | نمط المصادقة: توقيع `HMAC` أو secret صريح | `null` → `WHATSAPP_WEBHOOK_SIGN` |
| `webhook_enabled` | `boolean` | مفتاح التشغيل/الإيقاف (read-only في `GET`) | الافتراضي `true` دائماً |

### حقول القراءة فقط (Read-only Effective Fields)

يُرجِع `GET` حقلين محسوبين يعكسان **ما سيُرسَل فعلياً** بعد تطبيق الوراثة:

| الحقل | الوصف |
|-------|-------|
| `effective_webhook_header_name` | اسم الـ header الفعلي بعد حلّ `inherit` |
| `effective_webhook_sign` | نمط التوقيع الفعلي (`true`/`false`) بعد الوراثة |

يُنصَح بعرض هذين الحقلين في الواجهة بجانب القيم المخزَّنة، لأن المستخدم لا يملك وصولاً إلى ملف `.env` في الخادم.

---

## 4. نمط المصادقة (Authentication Modes)

يتحدّد محتوى الـ header المُرسَل بناءً على `effective_webhook_sign`:

| `webhook_sign` الفعلي | محتوى الـ header | مثال |
|------------------------|------------------|------|
| `true` (signed) | `sha256=` + `HMAC-SHA256` لجسم الطلب (raw body) | `X-Hub-Signature-256: sha256=ab12…` |
| `false` (plain) | قيمة الـ `webhook_secret` كما هي (verbatim) | `X-Agent-Signature: my-static-token` |

**القيم الافتراضية في الخادم:**

- `WHATSAPP_WEBHOOK_HEADER = X-Hub-Signature-256`
- `WHATSAPP_WEBHOOK_SIGN = true`

**تنبيه أمني يُعرض للمستخدم:** نمط `plain` يُرسِل الـ secret نصّاً صريحاً مع كل حدث؛ يُفضَّل `signed` ما لم يتطلّب المستقبِل غير ذلك.

---

## 5. قراءة الإعدادات — `GET /devices/{device_id}/webhook`

### Response (200)

```json
{
  "status": 200,
  "code": "SUCCESS",
  "message": "Device webhook retrieved",
  "results": {
    "device_id": "org_2",
    "webhook_url": "https://example.com/webhook",
    "webhook_secret": "my-secret",
    "webhook_events": "message,message.ack",
    "webhook_insecure_skip_verify": false,
    "webhook_enabled": true,
    "webhook_header_name": "",
    "webhook_sign": null,
    "effective_webhook_header_name": "X-Hub-Signature-256",
    "effective_webhook_sign": true
  }
}
```

**ملاحظات للعرض في الواجهة:**

- رقم بلا إعدادات يُرجِع قيماً فارغة، لكن `webhook_enabled` يبقى `true`.
- `webhook_sign: null` يُعرض كخيار **"Inherit (default)"**، وليس كـ `false`.
- `webhook_header_name: ""` يُعرض كـ **"Inherit"** مع إظهار القيمة الفعلية بجانبه.

---

## 6. تعديل الإعدادات — `PATCH /devices/{device_id}/webhook`

### ⚠️ دلالات الحقول (Field Semantics) — أهم نقطة في الدليل

هذا الـ endpoint يجمع **نوعين مختلفين** من السلوك داخل الطلب نفسه:

| المجموعة | الحقول | السلوك عند حذف الحقل من الطلب |
|----------|--------|-------------------------------|
| **Replace semantics** | `webhook_url`, `webhook_secret`, `webhook_events`, `webhook_insecure_skip_verify` | الحقل المحذوف **يُمسَح** (يصبح `""` أو `false`) |
| **Absent-preserving** | `webhook_header_name`, `webhook_sign` | الحقل المحذوف **يحتفظ بقيمته المخزَّنة** |

**النتيجة العملية للواجهة:**

1. يجب إرسال الحقول الأربعة الأولى **كاملة في كل طلب**، حتى غير المعدَّلة.
2. نسيان `webhook_secret` في الطلب يعني **حذف الـ secret المخزَّن**.
3. لإعادة `webhook_header_name` إلى الوراثة: يُرسَل `""` أو `null` صراحةً.
4. لإعادة `webhook_sign` إلى الوراثة: يُرسَل `null` صراحةً.
5. حذف المفتاح من الـ JSON لا يغيّر `webhook_header_name` أو `webhook_sign`.

**التوصية:** تحميل الإعدادات عبر `GET` أولاً، ثم إرسال النموذج (form) كاملاً عند الحفظ.

### Request Body

```json
{
  "webhook_url": "https://example.com/webhook",
  "webhook_secret": "my-secret",
  "webhook_events": "message,message.ack",
  "webhook_insecure_skip_verify": false,
  "webhook_header_name": "X-Agent-Signature",
  "webhook_sign": false
}
```

- الحقل `webhook_url` **إلزامي** (required)؛ غيابه يُرجِع `400 webhook_url is required`.
- إرسال `"webhook_url": ""` يعني **حذف الـ URL**، فيعود الرقم إلى `global WHATSAPP_WEBHOOK`.

### Response (200)

```json
{
  "status": 200,
  "code": "SUCCESS",
  "message": "Device webhook updated",
  "results": {
    "device_id": "org_2",
    "webhook_url": "https://example.com/webhook",
    "webhook_secret": "my-secret",
    "webhook_events": "message,message.ack",
    "webhook_insecure_skip_verify": false,
    "webhook_header_name": "X-Agent-Signature",
    "webhook_sign": false
  }
}
```

الـ response لا يتضمّن `effective_*`؛ لعرضها بعد الحفظ يُعاد استدعاء `GET`.

---

## 7. تشغيل/إيقاف الإرسال — `PATCH /devices/{device_id}/webhook/enabled`

هذا هو **المفتاح الصحيح** لإيقاف الرقم مؤقتاً دون فقدان الإعدادات المحفوظة.

### Request Body

```json
{ "enabled": false }
```

- الحقل `enabled` إلزامي ومن نوع `boolean` فقط.
- إرسال `{}` أو `"enabled": "yes"` يُرجِع `400 BAD_REQUEST`.
- الطلب `idempotent`: تكرار القيمة نفسها يُرجِع `200` مرة أخرى.

### Response (200)

```json
{
  "status": 200,
  "code": "SUCCESS",
  "message": "Device webhook state updated",
  "results": {
    "device_id": "org_2",
    "webhook_enabled": false
  }
}
```

### الفرق بين "الإيقاف" و"حذف الـ URL"

| الإجراء | الإعدادات المخزَّنة | أين تذهب الأحداث؟ |
|---------|---------------------|-------------------|
| `enabled = false` | تبقى محفوظة كما هي | **لا مكان** — صمت تام، بلا fallback |
| `webhook_url = ""` | تُمسَح (URL + secret + events) | تتحوّل إلى `global WHATSAPP_WEBHOOK` |

**أثر الإيقاف أيضاً:**

- لا يُستدعى `AI agent bridge` لهذا الرقم، فلا ردود آلية للعملاء.
- الرسائل الواردة تُستقبَل وتُخزَّن بشكل طبيعي في `chat storage`.
- يبقى الرد اليدوي ممكناً عبر `POST /send/message` كالمعتاد.
- إعادة `enabled = true` تستأنف الإرسال فوراً بلا `restart` أو إعادة `pairing`.

**توصية UI:** عرض مفتاح `toggle` مستقل عن نموذج الإعدادات، مع تحذير عند تفريغ الـ URL.

---

## 8. إنشاء رقم مع Webhook — `POST /devices`

يمكن تمرير إعدادات الـ `webhook` مباشرة أثناء إنشاء الرقم الجديد.

```json
{
  "device_id": "org_2",
  "webhook_url": "https://example.com/webhook",
  "webhook_secret": "my-secret",
  "webhook_events": "message",
  "webhook_insecure_skip_verify": false,
  "webhook_header_name": "",
  "webhook_sign": true
}
```

- جميع حقول الـ `webhook` هنا اختيارية (optional).
- غياب `webhook_sign` أو قيمته `null` يعني الوراثة من الإعداد العام.
- يتم التحقق (validation) **قبل** إنشاء الرقم؛ فشل التحقق لا يُنشئ رقماً ناقصاً.
- الـ response يتضمّن حقول الـ `webhook` فقط إذا أُرسل أيّ منها في الطلب.

---

## 9. قواعد التحقق (Validation Rules)

يُفضَّل تطبيق القواعد نفسها في الواجهة (client-side validation) قبل الإرسال.

| الحقل | القاعدة | رسالة الخطأ من الخادم (400) |
|-------|---------|------------------------------|
| `webhook_header_name` | بحد أقصى 128 حرفاً | `webhook_header_name must be at most 128 characters` |
| `webhook_header_name` | يجب أن يكون `RFC 7230 token` صالحاً: حروف وأرقام و ``!#$%&'*+-.^_`|~`` | `webhook_header_name must be a valid HTTP header field name …` |
| `webhook_header_name` | أسماء محجوزة ممنوعة: `Content-Type`, `Content-Length`, `Host`, `Connection`, `Transfer-Encoding` | `webhook_header_name may not be "…": it is controlled by the transport` |
| `webhook_header_name` | النوع `string` أو `null` فقط | `webhook_header_name must be a string or null` |
| `webhook_secret` | بحد أقصى 4096 حرفاً | `webhook_secret must be at most 4096 characters` |
| `webhook_secret` | ممنوع وجود control characters (مثل `CR`, `LF`, `NUL`) | `webhook_secret must not contain control characters …` |
| `webhook_sign` | النوع `true` أو `false` أو `null` فقط؛ لا strings | `webhook_sign must be true, false or null` |
| `webhook_sign` + `webhook_secret` | القيمة `true` تتطلّب `webhook_secret` غير فارغ **للرقم نفسه** | `webhook_sign requires a non-empty webhook_secret for this device …` |

**ملاحظات:**

- الاسم `Authorization` **مسموح** كـ `webhook_header_name` لدعم `Bearer token`.
- الخادم **لا يتحقّق** من صيغة `webhook_url`؛ يُستحسن التحقق منها في الواجهة (`https://…`).
- قاعدة `webhook_sign = true` تُفحَص مقابل الـ secret **المُرسَل في الطلب نفسه**.

---

## 10. قائمة الأحداث (Webhook Events)

يُكتب الحقل `webhook_events` كنص واحد مفصول بفاصلة، مثل `message,message.ack`.

| Event | الوصف |
|-------|-------|
| `message` | رسائل نصية ووسائط وجهات اتصال ومواقع |
| `message.reaction` | تفاعلات `emoji` على الرسائل |
| `message.revoked` | رسائل محذوفة للجميع (revoked) |
| `message.edited` | رسائل تم تعديلها |
| `message.ack` | إيصالات التسليم والقراءة (delivery/read receipts) |
| `message.deleted` | رسائل محذوفة لدى المستخدم فقط |
| `chat_presence` | مؤشرات الكتابة والتسجيل (typing/recording) |
| `group.participants` | انضمام أو مغادرة أو ترقية أعضاء المجموعة |
| `group.joined` | إضافة الرقم إلى مجموعة جديدة |
| `label.edit` | تعديل بيانات `label` |
| `label.association` | ربط أو إزالة `label` من محادثة |
| `newsletter.joined` | الاشتراك في `newsletter/channel` |
| `newsletter.left` | إلغاء الاشتراك من `newsletter` |
| `newsletter.message` | رسالة جديدة داخل `newsletter` |
| `newsletter.mute` | تغيير إعداد الكتم للـ `newsletter` |
| `call.offer` | مكالمة واردة (incoming call) |

**سلوك المطابقة:** المقارنة `case-insensitive` مع تجاهل المسافات حول كل اسم.

**توصية UI:** استخدام `multi-select` مع تحويل الاختيارات إلى نص مفصول بفاصلة عند الإرسال.

---

## 11. أحداث الـ WebSocket للتحديث الفوري

يُبثّ الخادم رسالة عبر `WebSocket` عند أي تعديل، لتحديث الواجهة دون `refresh`:

| Code | متى يُبثّ |
|------|-----------|
| `DEVICE_WEBHOOK_CONFIG_UPDATED` | بعد `PATCH .../webhook` أو `PATCH .../webhook/enabled` |

الحقل `result.device_id` يحدّد الرقم المعني؛ بعدها يُعاد استدعاء `GET .../webhook`.

---

## 12. سلوك الإرسال الفعلي (Delivery Behavior)

معلومات مفيدة لعرض التلميحات (tooltips) أو صفحات المساعدة:

- الطلب المُرسَل من نوع `POST` مع `Content-Type: application/json`.
- مهلة الطلب الواحد (timeout) هي 10 ثوانٍ.
- عدد المحاولات (retry attempts) يصل إلى 5 محاولات عند الفشل.
- `redirect` إلى `host` مختلف **مرفوض** حمايةً للـ credential من التسريب.
- `webhook_insecure_skip_verify = true` يتجاوز فحص `TLS`؛ يُعرض كخيار خطِر.

---

## 13. سيناريوهات شائعة للواجهة (UI Scenarios)

### أ. ربط رقم بنظام شريك يتحقق من `X-Hub-Signature-256`

```json
{
  "webhook_url": "https://partner.example.com/hook",
  "webhook_secret": "partner-shared-secret",
  "webhook_events": "",
  "webhook_insecure_skip_verify": false,
  "webhook_header_name": null,
  "webhook_sign": true
}
```

### ب. ربط رقم بـ `AI agent` يتوقع `X-Agent-Signature` بقيمة ثابتة

```json
{
  "webhook_url": "https://agent.example.com/inbound",
  "webhook_secret": "agent-static-key",
  "webhook_events": "message",
  "webhook_insecure_skip_verify": false,
  "webhook_header_name": "X-Agent-Signature",
  "webhook_sign": false
}
```

### ج. إيقاف رقم مؤقتاً للصيانة

```json
PATCH /devices/org_2/webhook/enabled
{ "enabled": false }
```

### د. إعادة الرقم إلى الإعدادات العامة بالكامل

```json
{
  "webhook_url": "",
  "webhook_secret": "",
  "webhook_events": "",
  "webhook_insecure_skip_verify": false,
  "webhook_header_name": null,
  "webhook_sign": null
}
```

---

## 14. قائمة تحقق للواجهة (Frontend Checklist)

- [ ] تحميل النموذج عبر `GET .../webhook` قبل أي تعديل.
- [ ] إرسال الحقول الأربعة ذات `replace semantics` كاملة في كل `PATCH`.
- [ ] تمثيل `webhook_sign` كثلاثة خيارات: `Inherit` / `Signed (HMAC)` / `Plain`.
- [ ] تمثيل `webhook_header_name` كحقل نصّي، والفارغ يعني `Inherit`.
- [ ] عرض `effective_webhook_header_name` و `effective_webhook_sign` للقراءة فقط.
- [ ] منع اختيار `Signed` عندما يكون `webhook_secret` فارغاً.
- [ ] فصل مفتاح `webhook_enabled` عن زر حفظ الإعدادات.
- [ ] تحذير المستخدم عند تفريغ `webhook_url` لأنه يحذف الإعدادات.
- [ ] إخفاء الـ `webhook_secret` افتراضياً (password field) مع زر إظهار.
- [ ] الاستماع إلى `DEVICE_WEBHOOK_CONFIG_UPDATED` عبر `WebSocket` لتحديث العرض.
- [ ] عرض رسالة الخطأ `message` من الـ response كما هي عند `400`.
