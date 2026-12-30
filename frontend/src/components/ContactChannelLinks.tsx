import { ContactChannelIcon } from './ContactChannelIcon'
import type { ContactChannel } from '../lib/contactChannels'

export function ContactChannelLinks({ channels }: { channels: readonly ContactChannel[] }) {
  return (
    <ul className="flex flex-col">
      {channels.map((channel) => {
        const name = channel.detail ? `${channel.label}, ${channel.detail}` : channel.label
        return (
          <li key={channel.id}>
            <a
              href={channel.href}
              target={channel.external ? '_blank' : undefined}
              rel={channel.external ? 'noopener noreferrer' : undefined}
              aria-label={name}
              className="inline-flex min-h-11 items-center gap-3 py-1 transition-colors hover:text-clay focus-visible:text-clay focus-visible:outline-none"
            >
              <ContactChannelIcon id={channel.id} className="size-6 shrink-0" />
              <span>
                {channel.label}
                {channel.detail ? <span className="ml-2 text-wood/80">{channel.detail}</span> : null}
              </span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}
