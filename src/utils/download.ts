import JSZip from 'jszip'
import { saveAs } from 'file-saver'
import type { CutResult } from './canvasHelper'

/**
 * 从 dataUrl 获取文件扩展名
 */
function getExtensionFromDataUrl(dataUrl: string): string {
  const match = dataUrl.match(/^data:image\/(\w+);/)
  if (match) {
    const format = match[1]
    return format === 'jpeg' ? 'jpg' : format!
  }
  return 'png'
}

/**
 * 下载单张图片
 */
export function downloadSingle(result: CutResult, prefix: string = 'emoji'): void {
  const ext = getExtensionFromDataUrl(result.dataUrl)
  const link = document.createElement('a')
  link.href = result.dataUrl
  link.download = `${prefix}_${result.index + 1}.${ext}`
  link.click()
}

/**
 * 批量打包下载
 */
export async function downloadAsZip(
  results: CutResult[],
  zipName: string = 'emojis'
): Promise<void> {
  const zip = new JSZip()

  results.forEach((result, index) => {
    const ext = getExtensionFromDataUrl(result.dataUrl)
    // 从 dataUrl 提取 base64 数据
    const base64Data = result.dataUrl.split(',')[1]!
    zip.file(`emoji_${index + 1}.${ext}`, base64Data, { base64: true })
  })

  const blob = await zip.generateAsync({ type: 'blob' })
  saveAs(blob, `${zipName}.zip`)
}

/**
 * 下载选中的图片
 */
export async function downloadSelected(
  results: CutResult[],
  selectedIndices: number[],
  asZip: boolean = true
): Promise<void> {
  const selected = results.filter((_, index) => selectedIndices.includes(index))

  if (asZip) {
    await downloadAsZip(selected)
  } else {
    // 逐个下载
    for (const result of selected) {
      downloadSingle(result)
      // 延迟避免浏览器拦截
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
  }
}
