# دليل الـ Frontend لميزة Service Keys على مستوى الـ Account

> **الجمهور:** مطوّر الـ frontend (أو AI coding agent) الذي سيبني صفحة
> إدارة الـ service keys داخل لوحة الحساب.
> **الحالة:** الـ backend **جاهز ومُختبَر بالكامل** — لا يوجد أي backend change
> مطلوب. هذا الملف يصف الـ API contract الفعلي كما هو في الكود.

---

## 0. الفكرة باختصار

- الـ **service key** هو credential طويل الأمد يخصّ **account واحد** فقط.
- يستخدمه نظام خارجي للإرسال **بدون login** وبدون JWT token متجدد.
- يُنشئه **admin الحساب** أو الـ **super admin** من لوحة التحكم.
- لكل مفتاح **scopes** محددة، ولا يملك أي صلاحية خارجها إطلاقاً.
- الـ raw key يظهر **مرة واحدة فقط** عند الإنشاء، ثم لا يُسترجع أبداً.

الصفحة المطلوبة فيها **قسمان** داخل نفس الـ tab:

1. **إدارة المفاتيح:** create، list، revoke.
2. **دليل التكامل:** شرح ثابت للـ product owner عن طريقة استخدام المفتاح.

---

## 1. من يرى الصفحة؟ (Visibility & Permissions)

اقرأ المستخدم الحالي من `GET {BASE}/auth/me` (موجود مسبقاً في الواجهة):

```json
{
  "user_id": "…",
  "account_id": "acc_123",
  "role": "admin",
  "permissions": ["accounts.manage", "messages.send", "otp.send", "otp.verify", "…"],
  "may_administer_all_accounts": false
}
```

| الشرط | السلوك في الـ UI |
|-------|------------------|
| `permissions` لا تحتوي `accounts.manage` | **أخفِ** الـ tab بالكامل |
| تحتوي `accounts.manage` | اعرض الـ tab لحسابه `account_id` فقط |
| `may_administer_all_accounts = true` (super admin) | اعرض الـ tab لأي account يختاره من القائمة |

**قاعدة الـ scope ceiling:** لا يستطيع المستخدم منح scope لا يملكه هو.
لذلك: كل checkbox لـ scope غير موجود في `permissions` الخاصة به يكون
**disabled** مع tooltip: "لا تملك هذه الصلاحية لتمنحها".
(الـ backend يرفضها أيضاً بـ `403 PERMISSION_DENIED`، لكن امنعها مسبقاً.)

---

## 2. الـ API Endpoints للإدارة

كل الطلبات بـ `Authorization: Bearer <access_token>` الخاص بالمستخدم (JWT العادي).
`{BASE}` هو الـ base URL مع `APP_BASE_PATH` إن وُجد.

| العملية | Method | Path |
|---------|--------|------|
| إنشاء مفتاح | `POST` | `{BASE}/accounts/:account_id/service-keys` |
| عرض المفاتيح | `GET` | `{BASE}/accounts/:account_id/service-keys` |
| إلغاء مفتاح | `DELETE` | `{BASE}/accounts/:account_id/service-keys/:key_id` |

كل الـ responses بنفس الـ envelope المعتاد في المشروع:

```json
{ "status": 200, "code": "SUCCESS", "message": "…", "results": { } }
```

### 2.1 إنشاء مفتاح — `POST`

**Request body** (strict JSON — أي field غير معروف يُرفض بـ `400`):

```json
{
  "name": "crm-integration",
  "scopes": ["messages.send"],
  "origin_kind": "system",
  "expires_at": "2027-06-30T23:59:59Z"
}
```

| Field | إلزامي؟ | القواعد |
|-------|---------|---------|
| `name` | نعم | من 1 إلى 64 حرفاً، printable characters فقط، بلا أسطر جديدة |
| `scopes` | نعم | واحد على الأقل من: `messages.send`، `otp.send`، `otp.verify` — بدون تكرار |
| `origin_kind` | لا | `system` (الافتراضي) أو `ai_agent` |
| `expires_at` | لا | تاريخ RFC 3339 في **المستقبل**؛ غيابه أو `null` = لا ينتهي أبداً |

**معنى `origin_kind` (اعرضه كـ radio مع شرح):**

- `system` — تكامل نظامي عادي؛ الرسائل تظهر بمصدر `api`.
- `ai_agent` — الرسائل تُوسَم بأنها من AI agent داخل المحادثات.

**Response `201`** — هذا هو **المكان الوحيد** الذي يظهر فيه المفتاح:

```json
{
  "status": 201,
  "code": "SUCCESS",
  "message": "Service key created. Store the key now: it is shown only in this response.",
  "results": {
    "id": "3f9a1c0b7d2e4a6f8b1c2d3e",
    "account_id": "acc_123",
    "name": "crm-integration",
    "key_prefix": "t24k_3f9a1c0b7d2e4a6f8b1c2d3e",
    "scopes": ["messages.send"],
    "origin_kind": "system",
    "status": "active",
    "expires_at": "2027-06-30T23:59:59Z",
    "created_by": "…",
    "created_at": "2026-12-09T10:00:00Z",
    "last_used_at": null,
    "revoked_at": null,
    "key": "t24k_3f9a1c0b7d2e4a6f8b1c2d3e_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
  }
}
```

صيغة المفتاح: `t24k_<24 hex chars>_<43 base64url chars>` (بطول 73 حرفاً).

### 2.2 عرض المفاتيح — `GET`

```json
{
  "status": 200,
  "code": "SUCCESS",
  "results": {
    "account_id": "acc_123",
    "keys": [ { "id": "…", "name": "…", "key_prefix": "t24k_…", "scopes": ["…"],
                "origin_kind": "system", "status": "active", "expires_at": null,
                "created_by": "…", "created_at": "…", "last_used_at": "…", "revoked_at": null } ]
  }
}
```

- الترتيب: **الأحدث أولاً**، بحد أقصى 100 مفتاح في الـ response.
- لا يحتوي أي secret أو `key` field — فقط `key_prefix` للتعريف.

### 2.3 إلغاء مفتاح — `DELETE`

- يُرجع `200` مع الـ view المحدَّث (`status: "revoked"`، `revoked_at`).
- **Idempotent:** إلغاء مفتاح ملغى مسبقاً يُرجع `200` أيضاً.
- أثره **فوري**: أول request بعده بنفس المفتاح يحصل على `401`.

---

## 3. حالة المفتاح في الـ UI (Status Badge)

الـ backend يُرجع `status` بقيمتين فقط: `active` أو `revoked`.
حالة "منتهي" **تُحسب في الـ frontend** من `expires_at`:

| الشرط | الـ Badge | اللون |
|-------|-----------|-------|
| `status = revoked` | ملغى | رمادي |
| `status = active` و `expires_at <= now` | منتهي الصلاحية | برتقالي |
| `status = active` و `expires_at` خلال 7 أيام | ينتهي قريباً | أصفر |
| `status = active` غير ذلك | فعّال | أخضر |

- زر **Revoke** يظهر فقط للمفاتيح غير الملغاة.
- `last_used_at = null` → اعرض "لم يُستخدم بعد".
- `last_used_at` يُحدَّث بدقة دقيقة تقريباً (throttled)، فاعرضه كـ relative time.

---

## 4. تصميم الصفحة المقترح (UI Spec)

### 4.1 الـ Header

- عنوان: **Service Keys** + وصف سطر واحد عن الغرض.
- عدّاد: `X / 10 مفاتيح فعّالة` (الحد الأقصى 10 active keys للحساب).
- زر **"إنشاء مفتاح"** — يكون disabled عند الوصول إلى 10.

### 4.2 الجدول

الأعمدة: الاسم، `key_prefix` (monospace)، الـ scopes كـ chips،
الـ origin، الحالة، تاريخ الانتهاء، آخر استخدام، تاريخ الإنشاء، الإجراءات.

**Empty state:** "لا توجد مفاتيح بعد — أنشئ مفتاحاً لربط نظام خارجي".

### 4.3 Modal الإنشاء

1. حقل `name` مع counter (0/64) و validation فوري.
2. Checkboxes للـ scopes الثلاثة مع شرح لكل واحد:
   - `messages.send` — إرسال رسائل نصية عادية.
   - `otp.send` — إرسال رموز تحقق OTP.
   - `otp.verify` — التحقق من رمز OTP أدخله المستخدم.
3. Presets سريعة اختيارية: "رسائل فقط" / "OTP كامل" (`otp.send` + `otp.verify`).
4. Radio لـ `origin_kind` (الافتراضي `system`).
5. اختيار الانتهاء: بلا انتهاء / 30 يوماً / 90 يوماً / سنة / تاريخ مخصص.
   حوّل الاختيار إلى ISO string بـ UTC قبل الإرسال.

### 4.4 Modal عرض المفتاح (مرة واحدة) — الأهم أمنياً

بعد `201` اعرض modal **لا يُغلق بالنقر خارجه**:

- تحذير واضح: "انسخ المفتاح الآن، لن يظهر مرة أخرى أبداً".
- المفتاح في حقل monospace للقراءة فقط + زر **Copy** مع toast نجاح.
- checkbox إلزامي: "نسختُ المفتاح وحفظته في مكان آمن" قبل تفعيل زر الإغلاق.
- عند الإغلاق: **امسح المفتاح من الـ state** وأعد تحميل الـ list.

### 4.5 تأكيد الإلغاء

استخدم **custom modal** (وليس `window.confirm`) يعرض اسم المفتاح و `key_prefix`،
مع نص: "أي نظام يستخدم هذا المفتاح سيتوقف فوراً، ولا يمكن التراجع".

---

## 5. قواعد أمنية إلزامية للـ Frontend

| القاعدة | السبب |
|---------|-------|
| لا تخزّن الـ raw key في `localStorage` أو `sessionStorage` أو Pinia persisted state | يبقى قابلاً للسرقة عبر XSS |
| لا تطبع المفتاح في `console.log` ولا ترسله لأي analytics أو error tracker | تسريب صامت للـ credential |
| امسح المفتاح من الذاكرة فور إغلاق الـ modal | تقليل مدة التعرّض |
| لا تضع المفتاح في URL أو query string | يظهر في الـ logs والـ history |
| اعرض `key_prefix` فقط في الجدول | هو الجزء العام والآمن للعرض |

---

## 6. معالجة الأخطاء (Error Mapping)

| HTTP | `code` | الرسالة المقترحة للمستخدم |
|------|--------|---------------------------|
| `400` | `INVALID_SERVICE_KEY_REQUEST` | اعرض `message` من الـ response (يحدد الـ field الخاطئ) |
| `401` | `UNAUTHENTICATED` | انتهت الجلسة — أعد توجيهه إلى login |
| `403` | `PERMISSION_DENIED` | لا تملك صلاحية إدارة المفاتيح أو منح هذا الـ scope |
| `404` | `ACCOUNT_NOT_FOUND` / `SERVICE_KEY_NOT_FOUND` | الحساب أو المفتاح غير موجود — أعد تحميل القائمة |
| `409` | `SERVICE_KEY_LIMIT` | وصلت للحد الأقصى (10) — ألغِ مفتاحاً قديماً أولاً |
| `503` | `SERVICE_KEYS_NOT_CONFIGURED` | الميزة غير مفعّلة على الـ server — تواصل مع مسؤول النظام |

**حالة `503` الخاصة:** عند حدوثها في الإنشاء، اعرض **banner دائم** أعلى الصفحة
وعطّل زر الإنشاء. الـ list والـ revoke **يعملان** رغم ذلك (للتنظيف).
(السبب: متغير `SERVICE_API_KEY_PEPPER` غير مضبوط في بيئة الـ server.)

---

## 7. قسم "دليل التكامل" داخل الصفحة (للـ Product Owner)

هذا قسم **ثابت (static content)** يُعرض تحت الجدول أو كـ collapsible panel
بعنوان **"كيف أربط نظاماً خارجياً؟"**. لا تذكر أسماء منتجات أو خدمات
بعينها — الشرح عام لأي نظام قادر على إرسال HTTP request.

> **ملاحظة للمطوّر:** اعرض الـ base URL الفعلي ديناميكياً في الأمثلة
> (من `window.location.origin` + `APP_BASE_PATH`)، مع زر Copy لكل code block.

### 7.1 الخطوات (اعرضها كـ stepper مرقّم)

1. **حدّد الغرض:** هل تحتاج رسائل عادية، أم رموز OTP، أم الاثنين؟
2. **أنشئ المفتاح** من الزر أعلاه، بأقل scopes ممكنة:
   - رسائل عادية فقط ← `messages.send`.
   - نظام تحقق OTP ← `otp.send` + `otp.verify`.
   - نظام ردود آلية ذكية ← `messages.send` مع `origin_kind = ai_agent`.
3. **حدّد تاريخ انتهاء** إن كان التكامل تجريبياً أو مؤقتاً.
4. **انسخ المفتاح فوراً** واحفظه في خانة الـ credentials أو secrets
   الخاصة بالنظام الخارجي — وليس داخل نص أو ملف مكشوف.
5. **اضبط الـ HTTP request** في النظام الخارجي كما في الأمثلة أدناه.
6. **جرّب إرسال رسالة** لرقمك الشخصي وتأكد من وصولها.
7. **راقب عمود "آخر استخدام"** في الجدول للتأكد أن المفتاح يعمل.
8. **عند الشك بتسريب:** ألغِ المفتاح فوراً وأنشئ واحداً جديداً.

### 7.2 طريقة المصادقة (Authentication)

أرسل المفتاح في **أحد** الـ headers التالية (وليس كلاهما بقيمتين مختلفتين):

```http
X-API-Key: t24k_xxxxxxxxxxxxxxxxxxxxxxxx_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

```http
Authorization: Bearer t24k_xxxxxxxxxxxxxxxxxxxxxxxx_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

- المفتاح مرتبط بالحساب تلقائياً — **لا حاجة** لإرسال `account_id`.
- لا حاجة لـ device header؛ الـ server يختار الجهاز المناسب من الحساب.

### 7.3 الحالة الأولى: إرسال رسالة نصية عادية

**Scope المطلوب:** `messages.send`

```http
POST {BASE}/messages/send
Content-Type: application/json
X-API-Key: <SERVICE_KEY>
Idempotency-Key: order-1001-confirmation
```

```json
{
  "type": "text",
  "to": "+966501234567",
  "text": { "body": "تم تأكيد طلبك رقم 1001، شكراً لك." },
  "client_reference": "order-1001"
}
```

| Field | إلزامي؟ | الوصف |
|-------|---------|-------|
| `type` | نعم | القيمة `text` |
| `to` | نعم | رقم دولي من 7 إلى 15 رقماً (`+` أو `00` مقبولة، لا يبدأ بـ `0`) |
| `text.body` | نعم | نص الرسالة، حتى 4096 حرفاً |
| `device_id` | لا | لاختيار جهاز محدد من الحساب؛ غيابه = اختيار تلقائي |
| `client_reference` | لا | مرجع من نظامك (حتى 128 من `A-Z a-z 0-9 . _ : -`) يُعاد في الـ response |
| `source_app` | لا | اسم نظامك للتمييز في المحادثات (2–32، يبدأ بحرف صغير) |

**Response `200`:**

```json
{
  "status": 200,
  "code": "SUCCESS",
  "results": {
    "message_id": "3EB0…",
    "type": "text",
    "status": "sent",
    "to": "966501234567",
    "device_id": "…",
    "transport": "…",
    "request_id": "…",
    "client_reference": "order-1001",
    "idempotent_replay": false
  }
}
```

`status: "sent"` يعني أن WhatsApp **استلم** الرسالة؛ حالات delivered / read
تصل لاحقاً عبر الـ webhook الخاص بالجهاز بنفس `message_id`.

### 7.4 الحالة الثانية: إرسال رمز تحقق OTP

**Scope المطلوب:** `otp.send` (و `otp.verify` لخطوة التحقق).
**شرط مسبق:** يجب أن يكون في الحساب **جهاز مفعّل لـ OTP**
(يفعّله الـ admin من إعدادات الأجهزة).

```http
POST {BASE}/messages/send
Content-Type: application/json
X-API-Key: <SERVICE_KEY>
```

```json
{
  "type": "otp",
  "to": "+966501234567",
  "otp": {
    "confirmation_id": "login-7f3a9c",
    "operation": "تسجيل الدخول",
    "lang": "ar",
    "ttl_seconds": 300
  }
}
```

| Field | إلزامي؟ | الوصف |
|-------|---------|-------|
| `otp.confirmation_id` | نعم | معرّف فريد **يولّده نظامك** لكل عملية تحقق (1–128 من `A-Z a-z 0-9 _ -`) |
| `otp.operation` | نعم | اسم العملية الظاهر في الرسالة (حتى 64 حرفاً، بلا أسطر جديدة) |
| `otp.lang` | لا | `ar` (الافتراضي) أو `en` |
| `otp.ttl_seconds` | لا | مدة صلاحية الرمز من 60 إلى 3600 ثانية؛ الافتراضي 15 دقيقة |
| `otp.duration_label` | لا | نص مخصص لمدة الصلاحية داخل الرسالة (حتى 64 حرفاً) |

- الـ **server يولّد الرمز** (6 أرقام) ويرسله؛ الرمز **لا يُعاد** في الـ response.
- الـ response يحتوي `results.otp.confirmation_id` و `results.otp.expires_at`.

### 7.5 الحالة الثالثة: التحقق من رمز OTP

**Scope المطلوب:** `otp.verify`

```http
POST {BASE}/otp/verify
Content-Type: application/json
X-API-Key: <SERVICE_KEY>
```

```json
{ "confirmation_id": "login-7f3a9c", "code": "482913" }
```

- `code` يُرسل كـ **string** (وليس number) من 6 أرقام بالضبط.
- الـ response: `{"results": {"valid": true}}` أو `{"valid": false}`.
- الرمز **يُستخدم مرة واحدة**؛ والمحاولات الخاطئة محدودة بـ 5 ثم يُقفل.
- رمز منتهٍ أو مُستخدم أو غير موجود ← `404 OTP_NOT_FOUND`.

**التدفق الكامل لـ OTP:**

```text
نظامك ── POST /messages/send (type=otp) ──► الخادم ── WhatsApp ──► المستخدم
المستخدم يُدخل الرمز في نظامك
نظامك ── POST /otp/verify ──► الخادم ──► { valid: true | false }
```

### 7.6 Headers اختيارية مفيدة

| Header | الفائدة |
|--------|---------|
| `Idempotency-Key` | يمنع الإرسال المكرر عند إعادة المحاولة (1–128 حرف ASCII مطبوع)؛ نفس المفتاح = نفس النتيجة مع `idempotent_replay: true` |
| `X-Request-Id` | معرّف تتبع من نظامك (1–128 من `A-Z a-z 0-9 . _ : -`)؛ يُعاد في كل response |

### 7.7 الحدود والأخطاء الشائعة

| HTTP | `code` | المعنى وما يجب فعله |
|------|--------|---------------------|
| `401` | `UNAUTHENTICATED` | المفتاح خاطئ أو ملغى أو منتهٍ — أنشئ مفتاحاً جديداً |
| `403` | `PERMISSION_DENIED` | المفتاح لا يملك الـ scope المطلوب لهذا النوع |
| `403` | `DEVICE_NOT_ALLOWED` | `device_id` غير تابع للحساب، أو غير مفعّل لـ OTP |
| `400` | `VALIDATION_ERROR` | خطأ في الـ body؛ الرسالة تحدد الـ field |
| `400` | `INVALID_RECIPIENT` | صيغة الرقم غير صحيحة |
| `409` | `IDEMPOTENCY_KEY_REUSED` | نفس `Idempotency-Key` مع body مختلف |
| `409` | `OTP_CONFIRMATION_CONFLICT` | `confirmation_id` مستخدم سابقاً — ولّد معرّفاً جديداً |
| `429` | `RATE_LIMITED` | تجاوزت 120 طلباً/دقيقة للمفتاح؛ انتظر قيمة `Retry-After` |
| `503` | `SESSION_UNAVAILABLE` / `PROVIDER_UNAVAILABLE` | الجهاز غير متصل مؤقتاً — أعد المحاولة لاحقاً |

حدود إضافية لـ OTP: 10 رموز كحد أقصى لكل رقم هاتف في الساعة.

### 7.8 ما لا يستطيع المفتاح فعله

- لا يستطيع إدارة المفاتيح أو المستخدمين أو الأجهزة.
- لا يصل إلى `/auth/me` ولا الـ WebSocket ولا قراءة المحادثات.
- لا يصل إلى أي account آخر غير الحساب الذي أُنشئ فيه.

---

## 8. Acceptance Checklist للـ Frontend

- [ ] الـ tab مخفي تماماً لمن لا يملك `accounts.manage`.
- [ ] الـ super admin يدير مفاتيح أي account؛ الـ admin حسابه فقط.
- [ ] الـ scopes غير المملوكة للمستخدم disabled مع tooltip.
- [ ] validation للـ name (1–64) و `expires_at` (مستقبلي) قبل الإرسال.
- [ ] الـ raw key يظهر مرة واحدة في modal مع Copy وتأكيد إلزامي.
- [ ] الـ raw key لا يُخزَّن ولا يُطبع ولا يبقى في الـ state بعد الإغلاق.
- [ ] الـ badges تحسب حالة "منتهي" من `expires_at` في الـ client.
- [ ] العدّاد `X / 10` وزر الإنشاء disabled عند الحد.
- [ ] Revoke عبر custom confirmation modal وتحديث الصف فوراً.
- [ ] كل error codes في القسم 6 مُعالَجة برسائل عربية واضحة.
- [ ] banner دائم عند `503 SERVICE_KEYS_NOT_CONFIGURED`.
- [ ] قسم دليل التكامل يعرض الـ base URL الفعلي مع زر Copy لكل مثال.
- [ ] الواجهة RTL، وتعمل جيداً في dark mode و light mode.

---

## 9. الـ Prompt الجاهز لبدء التطوير

انسخ النص التالي وأعطه للمطوّر أو للـ AI coding agent **مع هذا الملف**:

```text
أنت Senior Frontend Engineer. مهمتك بناء ميزة "Service Keys" في لوحة التحكم
على مستوى الـ Account، اعتماداً كلياً على الملف المرفق
docs/service-keys-frontend-guide.md — هو الـ API contract المعتمد،
والـ backend جاهز ومُختبَر، فلا تفترض أو تخترع أي endpoint أو field.

قبل كتابة أي كود:
1. افحص الـ frontend codebase الحالي: الـ routing، طبقة الـ API client،
   إدارة الـ auth state (/auth/me)، مكونات الـ table والـ modal والـ toast،
   ونظام الـ i18n/RTL والـ theming، واتبع نفس الـ patterns حرفياً.
2. حدّد أين توجد صفحة إعدادات الحساب، وأضف tab جديداً باسم "Service Keys".

المطلوب:
- قسم إدارة: جدول المفاتيح + إنشاء + إلغاء، حسب الأقسام 1 إلى 6 في الملف.
- قسم "كيف أربط نظاماً خارجياً؟" كمحتوى ثابت حسب القسم 7،
  مع الـ base URL الفعلي ديناميكياً وزر Copy لكل code block،
  وبدون ذكر أسماء منتجات أو خدمات خارجية بعينها.
- طبّق القواعد الأمنية في القسم 5 حرفياً (الـ raw key مرة واحدة فقط،
  لا تخزين، لا logging، مسحه من الـ state عند إغلاق الـ modal).
- طبّق الـ visibility و scope ceiling من القسم 1.
- عالج كل الـ error codes في القسم 6 برسائل عربية واضحة.

قيود:
- أبسط حل موثوق؛ لا abstractions جديدة بلا حاجة، ولا مكتبات جديدة
  إلا إذا لم يوجد بديل في المشروع.
- لا تعدّل أي شيء خارج نطاق هذه الميزة.
- لا تستخدم window.confirm أو alert؛ استخدم مكونات الـ modal الموجودة.
- الواجهة RTL وتدعم dark mode كبقية اللوحة.

عند الانتهاء: راجع الـ Acceptance Checklist في القسم 8 بنداً بنداً،
واذكر الملفات التي غيّرتها، وأي نقطة غامضة احتجت فيها لقرار.
```
