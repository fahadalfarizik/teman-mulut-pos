import test from 'node:test'
import assert from 'node:assert/strict'
import { getDsDashboardUrl } from '../src/utils/dsDashboard.js'

test('only HTTPS Streamlit deployment links without credentials or query are usable', () => {
  assert.equal(getDsDashboardUrl('https://teman-mulut-example.streamlit.app/'), 'https://teman-mulut-example.streamlit.app/')
  for (const value of [undefined, '', 'http://example.streamlit.app', 'https://example.streamlit.app.evil.test', 'javascript:alert(1)', 'https://user:pass@example.streamlit.app', 'https://example.streamlit.app/?password=x']) {
    assert.equal(getDsDashboardUrl(value), null)
  }
})
