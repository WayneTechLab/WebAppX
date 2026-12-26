import { useState, type FormEvent } from 'react'
import { Eye } from 'lucide-react'

type Preview = { name: string; email: string; message: string }

const field = 'mt-1 min-h-11 w-full rounded-md border border-neutral-500 px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950'

export function ContactPage() {
  const [preview, setPreview] = useState<Preview | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setPreview({
      name: String(data.get('name')).trim(),
      email: String(data.get('email')).trim(),
      message: String(data.get('message')).trim(),
    })
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-16">
      <p className="text-sm font-semibold uppercase tracking-wide text-neutral-600">
        Contact
      </p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
        Preview a contact message
      </h1>
      <p id="contact-instructions" className="mt-5 max-w-2xl text-lg leading-8 text-neutral-600">
        Try this demo with fictional details. All fields are required. The form
        shows a preview in this tab and never sends a message.
      </p>

      <div className="mt-10 grid gap-10 md:grid-cols-2">
        <form
          aria-label="Contact demo"
          aria-describedby="contact-instructions"
          onSubmit={handleSubmit}
          onInput={() => setPreview(null)}
          onReset={() => setPreview(null)}
          className="space-y-4"
        >
          <div>
            <label htmlFor="name" className="block text-sm font-medium">Name</label>
            <input id="name" name="name" autoComplete="name" required maxLength={120} pattern=".*\S.*" title="Enter a name." className={field} />
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} className={field} />
          </div>
          <div>
            <label htmlFor="message" className="block text-sm font-medium">Message</label>
            <textarea
              id="message"
              name="message"
              rows={4}
              required
              maxLength={2000}
              onChange={({ currentTarget }) => currentTarget.setCustomValidity(
                currentTarget.value && !currentTarget.value.trim() ? 'Enter a message.' : '',
              )}
              className={field}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-neutral-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800">
              <Eye aria-hidden="true" className="h-4 w-4" /> Preview message
            </button>
            <button type="reset" className="min-h-11 px-2 text-sm font-semibold underline underline-offset-4">Clear form</button>
          </div>
        </form>

        <div className="min-w-0 self-start rounded-lg border border-neutral-200 bg-neutral-50 p-5 [overflow-wrap:anywhere]">
          <h2 className="font-semibold">Message preview</h2>
          <p role="status" className="mt-2 text-sm text-neutral-700">
            {preview ? 'Preview ready. No message was sent.' : 'Select Preview message to review your details here.'}
          </p>
          {preview && (
            <div className="mt-5 space-y-3 border-t border-neutral-300 pt-5">
              <p className="font-semibold">{preview.name}</p>
              <p>{preview.email}</p>
              <p className="whitespace-pre-wrap">{preview.message}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
