import { useState, type ReactNode } from 'react'
import { Check, ChevronDown, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { integrationBaseUrl } from '@/lib/service-keys'

/**
 * "How do I connect an external system?" — static copy from
 * docs/service-keys-frontend-guide.md §7, for a product owner.
 *
 * Deliberately generic: it names no external product or service, only "a system
 * that can send an HTTP request". The one dynamic value is the base URL, read
 * from this page's origin. Every example uses the `<SERVICE_KEY>` placeholder —
 * no real key is ever rendered here.
 */
export function IntegrationGuide() {
  const base = integrationBaseUrl()

  return (
    <Card>
      <CardContent className="p-0">
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 font-medium [&::-webkit-details-marker]:hidden">
            كيف أربط نظاماً خارجياً؟
            <ChevronDown className="text-muted-foreground size-4 transition-transform group-open:rotate-180" />
          </summary>

          <div className="flex flex-col gap-6 border-t px-4 py-4 text-sm leading-7">
            <p className="text-muted-foreground">
              أي نظام قادر على إرسال HTTP request يستطيع استخدام service key للإرسال باسم هذا
              الحساب. عنوان الـ base URL لهذه اللوحة:
            </p>
            <CodeBlock code={base} />

            <Section title="الخطوات">
              <ol className="flex flex-col gap-2">
                {STEPS.map((step, index) => (
                  <li key={index} className="flex gap-3">
                    <span className="bg-primary text-primary-foreground flex size-6 shrink-0 items-center justify-center rounded-full text-xs tabular-nums">
                      {index + 1}
                    </span>
                    <div>{step}</div>
                  </li>
                ))}
              </ol>
            </Section>

            <Section title="طريقة المصادقة (Authentication)">
              <p>
                أرسل المفتاح في <strong>أحد</strong> الـ headers التاليين (وليس كليهما بقيمتين
                مختلفتين):
              </p>
              <CodeBlock code="X-API-Key: <SERVICE_KEY>" />
              <CodeBlock code="Authorization: Bearer <SERVICE_KEY>" />
              <ul className="text-muted-foreground list-disc ps-5">
                <li>
                  المفتاح مرتبط بالحساب تلقائياً — لا حاجة لإرسال <Mono>account_id</Mono>.
                </li>
                <li>لا حاجة لـ device header؛ الـ server يختار الجهاز المناسب من الحساب.</li>
              </ul>
            </Section>

            <Section title="الحالة الأولى: إرسال رسالة نصية عادية">
              <p>
                الـ scope المطلوب: <Mono>messages.send</Mono>
              </p>
              <CodeBlock
                code={`POST ${base}/messages/send
Content-Type: application/json
X-API-Key: <SERVICE_KEY>
Idempotency-Key: order-1001-confirmation

{
  "type": "text",
  "to": "+966501234567",
  "text": { "body": "تم تأكيد طلبك رقم 1001، شكراً لك." },
  "client_reference": "order-1001"
}`}
              />
              <FieldTable
                rows={[
                  ['type', 'نعم', 'القيمة text'],
                  ['to', 'نعم', 'رقم دولي من 7 إلى 15 رقماً (+ أو 00 مقبولة، لا يبدأ بـ 0)'],
                  ['text.body', 'نعم', 'نص الرسالة، حتى 4096 حرفاً'],
                  ['device_id', 'لا', 'لاختيار جهاز محدد من الحساب؛ غيابه = اختيار تلقائي'],
                  [
                    'client_reference',
                    'لا',
                    'مرجع من نظامك (حتى 128 من A-Z a-z 0-9 . _ : -) يُعاد في الـ response',
                  ],
                  ['source_app', 'لا', 'اسم نظامك للتمييز في المحادثات (2–32، يبدأ بحرف صغير)'],
                ]}
              />
              <p className="text-muted-foreground">
                <Mono>status: "sent"</Mono> في الـ response يعني أن WhatsApp استلم الرسالة؛ حالات
                delivered و read تصل لاحقاً عبر الـ webhook الخاص بالجهاز بنفس{' '}
                <Mono>message_id</Mono>.
              </p>
            </Section>

            <Section title="الحالة الثانية: إرسال رمز تحقق OTP">
              <p>
                الـ scope المطلوب: <Mono>otp.send</Mono> (و <Mono>otp.verify</Mono> لخطوة التحقق).
                شرط مسبق: يجب أن يكون في الحساب جهاز مفعّل لـ OTP (يفعّله الـ admin من إعدادات
                الأجهزة).
              </p>
              <CodeBlock
                code={`POST ${base}/messages/send
Content-Type: application/json
X-API-Key: <SERVICE_KEY>

{
  "type": "otp",
  "to": "+966501234567",
  "otp": {
    "confirmation_id": "login-7f3a9c",
    "operation": "تسجيل الدخول",
    "lang": "ar",
    "ttl_seconds": 300
  }
}`}
              />
              <FieldTable
                rows={[
                  [
                    'otp.confirmation_id',
                    'نعم',
                    'معرّف فريد يولّده نظامك لكل عملية تحقق (1–128 من A-Z a-z 0-9 _ -)',
                  ],
                  [
                    'otp.operation',
                    'نعم',
                    'اسم العملية الظاهر في الرسالة (حتى 64 حرفاً، بلا أسطر جديدة)',
                  ],
                  ['otp.lang', 'لا', 'ar (الافتراضي) أو en'],
                  [
                    'otp.ttl_seconds',
                    'لا',
                    'مدة صلاحية الرمز من 60 إلى 3600 ثانية؛ الافتراضي 15 دقيقة',
                  ],
                  ['otp.duration_label', 'لا', 'نص مخصص لمدة الصلاحية داخل الرسالة (حتى 64 حرفاً)'],
                ]}
              />
              <ul className="text-muted-foreground list-disc ps-5">
                <li>الـ server يولّد الرمز (6 أرقام) ويرسله؛ الرمز لا يُعاد في الـ response.</li>
                <li>
                  الـ response يحتوي <Mono>results.otp.confirmation_id</Mono> و{' '}
                  <Mono>results.otp.expires_at</Mono>.
                </li>
              </ul>
            </Section>

            <Section title="الحالة الثالثة: التحقق من رمز OTP">
              <p>
                الـ scope المطلوب: <Mono>otp.verify</Mono>
              </p>
              <CodeBlock
                code={`POST ${base}/otp/verify
Content-Type: application/json
X-API-Key: <SERVICE_KEY>

{ "confirmation_id": "login-7f3a9c", "code": "482913" }`}
              />
              <ul className="text-muted-foreground list-disc ps-5">
                <li>
                  <Mono>code</Mono> يُرسل كـ string (وليس number) من 6 أرقام بالضبط.
                </li>
                <li>
                  الـ response: <Mono>{'{"results": {"valid": true}}'}</Mono> أو{' '}
                  <Mono>{'{"valid": false}'}</Mono>.
                </li>
                <li>الرمز يُستخدم مرة واحدة؛ والمحاولات الخاطئة محدودة بـ 5 ثم يُقفل.</li>
                <li>
                  رمز منتهٍ أو مُستخدم أو غير موجود ← <Mono>404 OTP_NOT_FOUND</Mono>.
                </li>
              </ul>
              <p className="font-medium">التدفق الكامل لـ OTP:</p>
              <CodeBlock
                code={`نظامك ── POST /messages/send (type=otp) ──► الخادم ── WhatsApp ──► المستخدم
المستخدم يُدخل الرمز في نظامك
نظامك ── POST /otp/verify ──► الخادم ──► { valid: true | false }`}
              />
            </Section>

            <Section title="Headers اختيارية مفيدة">
              <SimpleTable
                head={['Header', 'الفائدة']}
                rows={[
                  [
                    'Idempotency-Key',
                    'يمنع الإرسال المكرر عند إعادة المحاولة (1–128 حرف ASCII مطبوع)؛ نفس المفتاح = نفس النتيجة مع idempotent_replay: true',
                  ],
                  [
                    'X-Request-Id',
                    'معرّف تتبع من نظامك (1–128 من A-Z a-z 0-9 . _ : -)؛ يُعاد في كل response',
                  ],
                ]}
              />
            </Section>

            <Section title="الحدود والأخطاء الشائعة">
              <SimpleTable
                head={['HTTP', 'code', 'المعنى وما يجب فعله']}
                rows={[
                  ['401', 'UNAUTHENTICATED', 'المفتاح خاطئ أو ملغى أو منتهٍ — أنشئ مفتاحاً جديداً'],
                  ['403', 'PERMISSION_DENIED', 'المفتاح لا يملك الـ scope المطلوب لهذا النوع'],
                  ['403', 'DEVICE_NOT_ALLOWED', 'device_id غير تابع للحساب، أو غير مفعّل لـ OTP'],
                  ['400', 'VALIDATION_ERROR', 'خطأ في الـ body؛ الرسالة تحدد الـ field'],
                  ['400', 'INVALID_RECIPIENT', 'صيغة الرقم غير صحيحة'],
                  ['409', 'IDEMPOTENCY_KEY_REUSED', 'نفس Idempotency-Key مع body مختلف'],
                  [
                    '409',
                    'OTP_CONFIRMATION_CONFLICT',
                    'confirmation_id مستخدم سابقاً — ولّد معرّفاً جديداً',
                  ],
                  ['429', 'RATE_LIMITED', 'تجاوزت 120 طلباً/دقيقة للمفتاح؛ انتظر قيمة Retry-After'],
                  [
                    '503',
                    'SESSION_UNAVAILABLE / PROVIDER_UNAVAILABLE',
                    'الجهاز غير متصل مؤقتاً — أعد المحاولة لاحقاً',
                  ],
                ]}
                monoColumns={[0, 1]}
              />
              <p className="text-muted-foreground">
                حدود إضافية لـ OTP: 10 رموز كحد أقصى لكل رقم هاتف في الساعة.
              </p>
            </Section>

            <Section title="ما لا يستطيع المفتاح فعله">
              <ul className="text-muted-foreground list-disc ps-5">
                <li>لا يستطيع إدارة المفاتيح أو المستخدمين أو الأجهزة.</li>
                <li>
                  لا يصل إلى <Mono>/auth/me</Mono> ولا الـ WebSocket ولا قراءة المحادثات.
                </li>
                <li>لا يصل إلى أي account آخر غير الحساب الذي أُنشئ فيه.</li>
              </ul>
            </Section>
          </div>
        </details>
      </CardContent>
    </Card>
  )
}

const STEPS: ReactNode[] = [
  <>
    <strong>حدّد الغرض:</strong> هل تحتاج رسائل عادية، أم رموز OTP، أم الاثنين؟
  </>,
  <>
    <strong>أنشئ المفتاح</strong> من الزر أعلاه، بأقل scopes ممكنة:
    <ul className="text-muted-foreground list-disc ps-5">
      <li>
        رسائل عادية فقط ← <Mono>messages.send</Mono>.
      </li>
      <li>
        نظام تحقق OTP ← <Mono>otp.send</Mono> + <Mono>otp.verify</Mono>.
      </li>
      <li>
        نظام ردود آلية ذكية ← <Mono>messages.send</Mono> مع <Mono>origin_kind = ai_agent</Mono>.
      </li>
    </ul>
  </>,
  <>
    <strong>حدّد تاريخ انتهاء</strong> إن كان التكامل تجريبياً أو مؤقتاً.
  </>,
  <>
    <strong>انسخ المفتاح فوراً</strong> واحفظه في خانة الـ credentials أو secrets الخاصة بالنظام
    الخارجي — وليس داخل نص أو ملف مكشوف.
  </>,
  <>
    <strong>اضبط الـ HTTP request</strong> في النظام الخارجي كما في الأمثلة أدناه.
  </>,
  <>
    <strong>جرّب إرسال رسالة</strong> لرقمك الشخصي وتأكد من وصولها.
  </>,
  <>
    <strong>راقب عمود «آخر استخدام»</strong> في الجدول للتأكد أن المفتاح يعمل.
  </>,
  <>
    <strong>عند الشك بتسريب:</strong> ألغِ المفتاح فوراً وأنشئ واحداً جديداً.
  </>,
]

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="font-heading text-sm font-semibold">{title}</h3>
      {children}
    </section>
  )
}

function Mono({ children }: { children: ReactNode }) {
  return (
    <code dir="ltr" className="bg-muted rounded px-1 py-0.5 font-mono text-xs">
      {children}
    </code>
  )
}

/** A left-to-right code block with its own Copy button. */
function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      toast.success('تم النسخ')
      window.setTimeout(() => setCopied(false), 2_000)
    } catch {
      toast.error('تعذّر النسخ — حدّد النص وانسخه يدوياً.')
    }
  }

  return (
    <div className="relative" dir="ltr">
      <pre className="bg-muted/50 overflow-x-auto rounded-lg border p-3 pe-20 font-mono text-xs leading-5 whitespace-pre">
        {code}
      </pre>
      <Button
        type="button"
        size="xs"
        variant="outline"
        className="absolute top-2 right-2"
        onClick={copy}
        aria-label="نسخ"
      >
        {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
        {copied ? 'تم' : 'نسخ'}
      </Button>
    </div>
  )
}

function FieldTable({ rows }: { rows: [string, string, string][] }) {
  return <SimpleTable head={['Field', 'إلزامي؟', 'الوصف']} rows={rows} monoColumns={[0]} />
}

function SimpleTable({
  head,
  rows,
  monoColumns = [],
}: {
  head: string[]
  rows: string[][]
  monoColumns?: number[]
}) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-xs">
        <thead className="bg-muted/50 text-muted-foreground">
          <tr>
            {head.map((cell) => (
              <th key={cell} className="px-3 py-2 text-start font-medium whitespace-nowrap">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="px-3 py-2 align-top">
                  {monoColumns.includes(cellIndex) ? (
                    <code dir="ltr" className="font-mono whitespace-nowrap">
                      {cell}
                    </code>
                  ) : (
                    cell
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
