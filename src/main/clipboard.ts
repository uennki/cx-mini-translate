import { clipboard } from 'electron'

export function getClipboardText(): string {
  return clipboard.readText().trim()
}
