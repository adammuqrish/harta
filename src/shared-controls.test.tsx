// @vitest-environment jsdom
import { beforeAll } from 'vitest'
beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
  }
  if (!HTMLElement.prototype.setPointerCapture) {
    HTMLElement.prototype.setPointerCapture = () => {}
  }
  if (!HTMLElement.prototype.releasePointerCapture) {
    HTMLElement.prototype.releasePointerCapture = () => {}
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {}
  }
})
import { describe, expect, it, afterEach, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as React from 'react'
import { Dialog } from './components/dialog'
import { AlertDialog } from './components/dialog'
import { Select } from './components/form-controls'

afterEach(() => cleanup())

describe('Dialog runtime', () => {
  it('opens and closes with Escape and returns focus', async () => {
    const user = userEvent.setup()
    const triggerRef = React.createRef<HTMLButtonElement>()
    render(
      <Dialog.Root>
        <Dialog.Trigger ref={triggerRef}>Open dialog</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>Dialog title</Dialog.Title>
          <Dialog.Description>Dialog desc</Dialog.Description>
          <Dialog.Close>Close</Dialog.Close>
        </Dialog.Content>
      </Dialog.Root>
    )
    const trigger = screen.getByRole('button', { name: 'Open dialog' })
    trigger.focus()
    expect(document.activeElement).toBe(trigger)
    await user.click(trigger)
    expect(screen.getByRole('dialog')).toBeTruthy()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(document.activeElement).toBe(trigger))
  })

  it('AlertDialog Cancel closes', async () => {
    const user = userEvent.setup()
    render(
      <AlertDialog.Root>
        <AlertDialog.Trigger>Open alert</AlertDialog.Trigger>
        <AlertDialog.Content>
          <AlertDialog.Title>Alert title</AlertDialog.Title>
          <AlertDialog.Description>Alert desc</AlertDialog.Description>
          <div className="mt-4 flex justify-end gap-3">
            <AlertDialog.Cancel asChild>
              <button type="button">Cancel</button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <button type="button">Confirm</button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Root>
    )
    await user.click(screen.getByRole('button', { name: 'Open alert' }))
    expect(screen.getByRole('alertdialog')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  })
})

describe('Select runtime', () => {
  it('opens and selects by keyboard', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <Select.Root onValueChange={onChange}>
        <Select.Trigger>
          <Select.Value placeholder="Pick" />
        </Select.Trigger>
        <Select.Content>
          <Select.Item value="a">Option A</Select.Item>
          <Select.Item value="b">Option B</Select.Item>
        </Select.Content>
      </Select.Root>
    )
    const trigger = screen.getByRole('combobox')
    trigger.focus()
    await user.keyboard('{Enter}')
    const listbox = await screen.findByRole('listbox')
    expect(listbox).toBeTruthy()
    await user.keyboard('{ArrowDown}{Enter}')
    await waitFor(() => expect(onChange).toHaveBeenCalled())
  })
})