import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

import { Button } from '@/components/ui/button'

export function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Copy to clipboard failed', err)
    }
  }

  return (
    <div className="flex items-center gap-2">
      <span className="w-16 shrink-0 text-sm text-muted-foreground">
        {label}
      </span>
      <code className="min-w-0 flex-1 truncate rounded-md border bg-background px-2 py-1.5 font-mono text-sm">
        {value}
      </code>
      <Button
        variant="outline"
        size="icon"
        aria-label={copied ? `${label} copied` : `Copy ${label.toLowerCase()}`}
        onClick={copy}
      >
        {copied ? <Check /> : <Copy />}
      </Button>
    </div>
  )
}
