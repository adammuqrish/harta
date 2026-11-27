import { describe, expect, it } from 'vitest'
import { Dialog, AlertDialog } from './components/dialog'
import { Select } from './components/form-controls'

describe('compound component APIs', () => {
  it('Dialog exposes subcomponents', () => {
    expect(Dialog.Root).toBeDefined()
    expect(Dialog.Trigger).toBeDefined()
    expect(Dialog.Content).toBeDefined()
    expect(Dialog.Title).toBeDefined()
    expect(Dialog.Description).toBeDefined()
    expect(Dialog.Close).toBeDefined()
  })

  it('AlertDialog exposes subcomponents', () => {
    expect(AlertDialog.Root).toBeDefined()
    expect(AlertDialog.Trigger).toBeDefined()
    expect(AlertDialog.Content).toBeDefined()
    expect(AlertDialog.Title).toBeDefined()
    expect(AlertDialog.Description).toBeDefined()
    expect(AlertDialog.Cancel).toBeDefined()
    expect(AlertDialog.Action).toBeDefined()
  })

  it('Select exposes subcomponents', () => {
    expect(Select.Root).toBeDefined()
    expect(Select.Trigger).toBeDefined()
    expect(Select.Content).toBeDefined()
    expect(Select.Item).toBeDefined()
    expect(Select.Value).toBeDefined()
  })

  it('Dialog usage type-checks', () => {
    const node = (
      <Dialog.Root>
        <Dialog.Trigger>open</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>t</Dialog.Title>
          <Dialog.Description>d</Dialog.Description>
          <Dialog.Close>close</Dialog.Close>
        </Dialog.Content>
      </Dialog.Root>
    )
    expect(node).toBeTruthy()
  })

  it('AlertDialog usage type-checks', () => {
    const node = (
      <AlertDialog.Root>
        <AlertDialog.Trigger>open</AlertDialog.Trigger>
        <AlertDialog.Content>
          <AlertDialog.Title>t</AlertDialog.Title>
          <AlertDialog.Description>d</AlertDialog.Description>
          <AlertDialog.Cancel>cancel</AlertDialog.Cancel>
          <AlertDialog.Action>action</AlertDialog.Action>
        </AlertDialog.Content>
      </AlertDialog.Root>
    )
    expect(node).toBeTruthy()
  })

  it('Select usage type-checks', () => {
    const node = (
      <Select.Root value="a" onValueChange={() => {}}>
        <Select.Trigger />
        <Select.Content>
          <Select.Item value="a">A</Select.Item>
        </Select.Content>
      </Select.Root>
    )
    expect(node).toBeTruthy()
  })
})
