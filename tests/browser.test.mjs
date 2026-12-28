import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inChrome, insideApp } from '../src/game/browser.ts'
const android = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) ',
  iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) '

test('normal browsers are left alone', () => {
  for (const agent of [
    android + 'Chrome/143.0.0.0 Mobile Safari/537.36',
    android + 'SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36',
    iphone + 'Version/18.5 Mobile/15E148 Safari/604.1',
    iphone + 'CriOS/143.0.0.0 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15',
  ])
    assert.equal(insideApp(agent), '', agent)
})
test('browsers inside apps are found', () => {
  assert.equal(insideApp(android.replace('K)', 'V2307; wv)') + 'Version/4.0 Chrome/123.0.0.0 Mobile Safari/537.36'), 'app')
  assert.equal(insideApp(android + 'Version/4.0 Chrome/123.0.0.0 Mobile Safari/537.36 VivoBrowser/15.1'), 'app')
  assert.equal(insideApp(iphone + 'Mobile/15E148 Instagram 390.0.0'), 'Instagram')
  assert.equal(insideApp(iphone + 'Mobile/15E148 [FBAN/FBIOS;FBAV/500.0]'), 'Facebook')
  assert.equal(insideApp(iphone + 'Mobile/15E148'), 'app')
})
test('the Chrome address keeps the page and drops everything else', () => {
  assert.equal(
    inChrome('https://example.com/play?error=x#y'),
    'intent://example.com/play#Intent;scheme=https;package=com.android.chrome;end',
  )
})
