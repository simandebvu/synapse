import { readdir, stat } from 'node:fs/promises'
import path from 'node:path'

const BYTES_IN_KB = 1024
const BYTES_IN_MB = BYTES_IN_KB * 1024

const formatSize = (bytes) => {
  if (bytes >= BYTES_IN_MB) {
    return `${(bytes / BYTES_IN_MB).toFixed(2)} MB`
  }
  if (bytes >= BYTES_IN_KB) {
    return `${(bytes / BYTES_IN_KB).toFixed(2)} KB`
  }
  return `${bytes} B`
}

const collectFiles = async (directory) => {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(fullPath)))
    } else {
      files.push(fullPath)
    }
  }

  return files
}

const analyze = async () => {
  const distPath = path.resolve(process.cwd(), 'dist')

  const files = await collectFiles(distPath)
  const assets = await Promise.all(
    files.map(async (filePath) => {
      const fileStat = await stat(filePath)
      return {
        path: path.relative(distPath, filePath),
        bytes: fileStat.size,
      }
    })
  )

  assets.sort((a, b) => b.bytes - a.bytes)

  const totalBytes = assets.reduce((sum, asset) => sum + asset.bytes, 0)

  console.log(`Bundle size report for ${distPath}`)
  console.log(`Total size: ${formatSize(totalBytes)}`)
  console.log('')
  console.log('Top assets:')
  assets.slice(0, 15).forEach((asset) => {
    console.log(` - ${asset.path.padEnd(40)} ${formatSize(asset.bytes)}`)
  })
}

analyze().catch((error) => {
  console.error('Failed to analyze bundle', error)
  process.exitCode = 1
})
