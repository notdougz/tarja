import { defineConfig } from 'vitest/config'

export default defineConfig({ test: { include: ['medida/*.medida.ts'], disableConsoleIntercept: true, testTimeout: 60000 } })
