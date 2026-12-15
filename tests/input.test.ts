import { beforeEach, expect, test } from 'vitest'
import { Input } from '../src/input'
let i: Input
const key = (code: string, o: KeyboardEventInit = {}) => window.dispatchEvent(new KeyboardEvent('keydown', { code, ...o })), up = (code: string) => window.dispatchEvent(new KeyboardEvent('keyup', { code }))
beforeEach(() => { i?.dispose(); i = new Input(window) })

test('W and ArrowUp both give throttle', () => { key('KeyW'); expect(i.controls().throttle).toBe(1); up('KeyW'); expect(i.controls().throttle).toBe(0); key('ArrowUp'); expect(i.controls().throttle).toBe(1) })
test('A is left, D is right, Space slides', () => { key('KeyA'); expect(i.controls().steer).toBe(1); up('KeyA'); key('KeyD'); key('Space'); expect(i.controls()).toMatchObject({ steer: -1, slide: true }) })
test('opposite keys cancel', () => { key('KeyA'); key('KeyD'); expect(i.controls().steer).toBe(0) })
test('clears keys on blur', () => { key('KeyW'); window.dispatchEvent(new Event('blur')); expect(i.controls().throttle).toBe(0) })
test('holding a key counts as one press', () => { key('KeyE'); key('KeyE', { repeat: true }); expect(i.pressed('KeyE')).toBe(true); expect(i.pressed('KeyE')).toBe(false) })
test('keys with Ctrl or Cmd are left to the browser', () => { key('KeyW', { ctrlKey: true }); expect(i.controls().throttle).toBe(0) })
