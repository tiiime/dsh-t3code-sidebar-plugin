import assert from 'node:assert/strict'
import {
  buildModel, classifySession, createDefaultState, normalizeState, relativeTime, searchRows,
} from '../src/client/model.js'

const t = (key, params) => params?.n === undefined ? key : key + ':' + params.n
assert.equal(classifySession({ archived: false, manual: null, status: { running: true }, childRunning: 0 }), 'working')
assert.equal(classifySession({ archived: false, manual: 'snoozed', status: { running: true }, childRunning: 0 }), 'snoozed')
assert.equal(classifySession({ archived: false, manual: 'settled', status: { running: false }, childRunning: 0 }), 'settled')
assert.equal(classifySession({ archived: true, manual: null, status: { running: true }, childRunning: 0 }), 'settled')
assert.equal(normalizeState({ statuses: { a: { state: 'settled', at: 1 }, b: { state: 'bad' } } }).statuses.a.state, 'settled')
assert.equal(normalizeState(null).shelves.working, true)
assert.equal(relativeTime(Date.now(), Date.now(), t, 'en'), 'timeNow')

const list = {
  ids: ['a', 'b', 'c', 'd', 'e', 'blank'],
  byId: {
    a: { id: 'a', displayTitle: 'Alpha', blank: false, updatedAt: 500, cwd: '/w/one', retainedBy: {} },
    b: { id: 'b', displayTitle: 'Beta', blank: false, updatedAt: 400, cwd: '/w/one', retainedBy: {} },
    c: { id: 'c', displayTitle: 'Gamma', blank: false, updatedAt: 300, cwd: '/w/two', retainedBy: {} },
    d: { id: 'd', displayTitle: 'Delta', blank: false, updatedAt: 200, cwd: '/w/two', retainedBy: {} },
    e: { id: 'e', displayTitle: 'Epsilon', blank: false, updatedAt: 100, cwd: '/outside', retainedBy: {} },
    blank: { id: 'blank', displayTitle: '', blank: true, updatedAt: 600, cwd: '/w/one', retainedBy: {} },
  },
  projectionsBySession: {},
}
const workspaces = {
  items: [
    { workspaceId: 'one', title: 'One', path: '/w/one', sessionIds: ['a', 'b', 'blank'] },
    { workspaceId: 'two', title: 'Two', path: '/w/two', sessionIds: ['c', 'd'] },
  ],
  archivedSessionIds: ['d'],
  pinnedSessionIds: ['b'],
}
const statuses = new Map([
  ['a', { running: true, pendingInteraction: undefined, completionUnread: false }],
  ['b', { running: false, pendingInteraction: undefined, completionUnread: true }],
])
const state = createDefaultState()
state.statuses.c = { state: 'snoozed', at: 700 }
state.statuses.d = { state: 'settled', at: 800 }
const model = buildModel({ list, workspaces, statuses, state, currentId: 'blank', panelActive: false })
assert.equal(model.counts.total, 6)
assert.equal(model.counts.working, 1)
assert.equal(model.counts.snoozed, 1)
assert.equal(model.counts.settled, 1)
assert.equal(model.groups[0].rows.length, 2)
assert.equal(model.groups[0].rows[0].id, 'b')
assert.equal(model.groups[2].rows[0].id, 'e')
assert.equal(model.working[0].id, 'a')
assert.equal(model.snoozed[0].id, 'c')
assert.equal(model.settled.find(row => row.id === 'd').archived, true)
assert.equal(searchRows(model.rows, 'gamma').items.length, 1)
assert.equal(searchRows(model.rows, 'gamma').items[0].id, 'c')
assert.ok(searchRows(model.rows, 'two').items.some(row => row.id === 'c'))
assert.equal(searchRows(model.rows, 'blank').items.length, 0)
console.log('model tests passed')
