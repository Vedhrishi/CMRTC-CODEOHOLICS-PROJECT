import { parentPort, workerData } from 'node:worker_threads'
import { database, demoRequest } from '../src/localStore.ts'
const db = database(workerData.file)
parentPort.postMessage(
  demoRequest({ role: workerData.role, cmd: { op: 'register', id: 'cup' } }, db).view.events.find(
    (e) => e.id === 'cup',
  ).mine.wait,
)
