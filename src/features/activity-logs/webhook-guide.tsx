import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Code, OutcomeBadge } from '@/features/activity-logs/log-table'
import { DELIVERED_HINT } from '@/lib/activity-logs'

function Entry({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-3">
      <dt>{title}</dt>
      <dd className="text-muted-foreground">{children}</dd>
    </div>
  )
}

/**
 * How to read the webhook results: the cases that the outcomes contract wants explained
 * (§5), and why a message may have no record at all (§6). They are questions about the
 * list and not about one record, so they are answered here and not in the drawer.
 */
export function WebhookGuide() {
  return (
    <Card className="py-0">
      <CardContent className="p-0">
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-2.5 text-sm font-medium [&::-webkit-details-marker]:hidden">
            كيف أقرأ نتائج الـ webhook؟
            <ChevronDown className="text-muted-foreground size-4 transition-transform group-open:rotate-180" />
          </summary>
          <dl className="flex flex-col gap-3 border-t px-4 py-4 text-sm leading-6">
            <Entry title={<OutcomeBadge outcome="delivered" />}>{DELIVERED_HINT}</Entry>
            <Entry title={<OutcomeBadge outcome="skipped" />}>
              لم تُرسل الرسالة بسبب إعدادات الـ webhook للجهاز، وليس هذا خطأً. افتح السجل لتعرف
              السبب وتصل إلى الإعدادات.
            </Entry>
            <Entry title={<OutcomeBadge outcome="failed" />}>
              لم تنجح أي محاولة إرسال. يُكتب السجل بعد انتهاء كل المحاولات، لذلك قد يتأخر حتى 45
              ثانية تقريباً إذا لم تردّ الجهة المستقبلة.
            </Entry>
            <Entry title="طلب الـ AI agent">
              يظهر في السجل باسم <Code>the AI agent request</Code>، وغالباً يكون هو الإرسال نفسه.
              وإذا أُرسل منفصلاً عن الـ event webhook، تجد سجلين لرسالة واحدة.
            </Entry>
            <Entry title="رسالة بلا سجل">
              لا يوجد سجل لرسالة لم تصل إلى الـ server، مثل رسالة إلى جهاز غير متصل، ولا لرسائل الـ
              status والـ broadcast والمحادثات التي ضُبط الـ server على تجاهلها. والـ events الأخرى
              مثل <Code>message.ack</Code> تُسجَّل عند الفشل فقط.
            </Entry>
          </dl>
        </details>
      </CardContent>
    </Card>
  )
}
