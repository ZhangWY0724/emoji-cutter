// Canvas 工具函数

export interface CutResult {
  index: number
  row: number
  col: number
  dataUrl: string
  blob?: Blob
}

/**
 * 将图片切割为网格
 */
export async function cutImageToGrid(
  image: HTMLImageElement,
  rows: number,
  cols: number,
  options: {
    removeBackground?: boolean
    bgColor?: string
    tolerance?: number
    outputSize?: { width: number; height: number }
    margins?: { top: number; bottom: number; left: number; right: number }
    outputFormat?: string
    customGrid?: { rows: number[]; cols: number[] } | null
  } = {}
): Promise<CutResult[]> {
  const results: CutResult[] = []
  const format = options.outputFormat || 'png'
  const mimeType = `image/${format}`

  const marginTop = options.margins?.top ?? 0
  const marginBottom = options.margins?.bottom ?? 0
  const marginLeft = options.margins?.left ?? 0
  const marginRight = options.margins?.right ?? 0

  const contentWidth = Math.max(1, image.width - marginLeft - marginRight)
  const contentHeight = Math.max(1, image.height - marginTop - marginBottom)

  // 计算行和列的边界位置
  let rowBoundaries: number[] = []
  let colBoundaries: number[] = []

  if (options.customGrid && options.customGrid.rows.length === rows - 1 && options.customGrid.cols.length === cols - 1) {
    // 使用自定义网格
    rowBoundaries = [0, ...options.customGrid.rows.map(p => contentHeight * (p / 100)), contentHeight]
    colBoundaries = [0, ...options.customGrid.cols.map(p => contentWidth * (p / 100)), contentWidth]
  } else {
    // 使用均分网格
    const cellWidth = contentWidth / cols
    const cellHeight = contentHeight / rows
    
    rowBoundaries = Array.from({ length: rows + 1 }, (_, i) => i * cellHeight)
    colBoundaries = Array.from({ length: cols + 1 }, (_, i) => i * cellWidth)
  }

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      // 获取当前单元格的坐标和尺寸
      const y1 = Math.floor(rowBoundaries[row]!)
      const y2 = Math.floor(rowBoundaries[row + 1]!)
      const x1 = Math.floor(colBoundaries[col]!)
      const x2 = Math.floor(colBoundaries[col + 1]!)
      
      const cellWidth = Math.max(1, x2 - x1)
      const cellHeight = Math.max(1, y2 - y1)

      let canvas = document.createElement('canvas')
      canvas.width = cellWidth
      canvas.height = cellHeight
      const ctx = canvas.getContext('2d')!

      // 绘制切片
      const sourceX = marginLeft + x1
      const sourceY = marginTop + y1

      ctx.drawImage(
        image,
        sourceX,
        sourceY,
        cellWidth,
        cellHeight,
        0,
        0,
        cellWidth,
        cellHeight
      )

      // 如果需要去除背景
      if (options.removeBackground) {
        removeBackgroundColor(ctx, cellWidth, cellHeight, options.bgColor, options.tolerance)
      }

      // 如果需要调整大小
      if (options.outputSize) {
        canvas = resizeCanvas(canvas, options.outputSize.width, options.outputSize.height)
      }

      const dataUrl = canvas.toDataURL(mimeType, format === 'jpeg' ? 0.92 : undefined)
      const blob = await canvasToBlob(canvas, mimeType)

      results.push({
        index: row * cols + col,
        row,
        col,
        dataUrl,
        blob
      })
    }
  }

  return results
}

/**
 * 去除背景色（优化版：使用渐变透明度减少毛边）
 */
export function removeBackgroundColor(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  bgColor: string = '#ffffff',
  tolerance: number = 30
): void {
  const imageData = ctx.getImageData(0, 0, width, height)
  const data = imageData.data

  // 解析目标背景色
  const targetColor = hexToRgb(bgColor)

  // 设置一个软边缘范围，使边缘渐变透明
  const softEdge = tolerance * 0.5

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] ?? 0
    const g = data[i + 1] ?? 0
    const b = data[i + 2] ?? 0
    const a = data[i + 3] ?? 255

    // 计算颜色差异
    const diff = Math.sqrt(
      Math.pow(r - targetColor.r, 2) +
      Math.pow(g - targetColor.g, 2) +
      Math.pow(b - targetColor.b, 2)
    )

    if (diff <= tolerance) {
      if (diff <= tolerance - softEdge) {
        // 完全在容差范围内，完全透明
        data[i + 3] = 0
      } else {
        // 在边缘范围，渐变透明（减少毛边）
        const edgeProgress = (diff - (tolerance - softEdge)) / softEdge
        data[i + 3] = Math.round(a * edgeProgress)
      }
    }
  }

  ctx.putImageData(imageData, 0, 0)
}



/**
 * 根据检测到的区域切割图片
 */
export async function cutImageByRegions(
  image: HTMLImageElement,
  regions: { x: number; y: number; width: number; height: number }[],
  options: {
    removeBackground?: boolean
    bgColor?: string
    tolerance?: number
    padding?: number
    outputSize?: { width: number; height: number }
    outputFormat?: string
  } = {}
): Promise<CutResult[]> {
  const results: CutResult[] = []
  const padding = options.padding || 5
  const format = options.outputFormat || 'png'
  const mimeType = `image/${format}`

  for (let i = 0; i < regions.length; i++) {
    const region = regions[i]!
    let canvas = document.createElement('canvas')
    canvas.width = region.width + padding * 2
    canvas.height = region.height + padding * 2
    const ctx = canvas.getContext('2d')!

    // 绘制区域
    ctx.drawImage(
      image,
      region.x - padding,
      region.y - padding,
      region.width + padding * 2,
      region.height + padding * 2,
      0,
      0,
      canvas.width,
      canvas.height
    )

    if (options.removeBackground) {
      removeBackgroundColor(ctx, canvas.width, canvas.height, options.bgColor, options.tolerance)
    }

    // 如果需要调整大小
    if (options.outputSize) {
      canvas = resizeCanvas(canvas, options.outputSize.width, options.outputSize.height)
    }

    const dataUrl = canvas.toDataURL(mimeType, format === 'jpeg' ? 0.92 : undefined)
    const blob = await canvasToBlob(canvas, mimeType)

    results.push({
      index: i,
      row: 0,
      col: i,
      dataUrl,
      blob
    })
  }

  return results
}

/**
 * Canvas 转 Blob
 */
export function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string = 'image/png'): Promise<Blob> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      resolve(blob!)
    }, mimeType, mimeType === 'image/jpeg' ? 0.92 : undefined)
  })
}

/**
 * 十六进制颜色转 RGB
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result
    ? {
      r: parseInt(result[1]!, 16),
      g: parseInt(result[2]!, 16),
      b: parseInt(result[3]!, 16)
    }
    : { r: 255, g: 255, b: 255 }
}

/**
 * 加载图片
 */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

/**
 * 将 Canvas 缩放到指定大小（保持纵横比，居中）
 */
function resizeCanvas(
  sourceCanvas: HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = targetWidth
  canvas.height = targetHeight
  const ctx = canvas.getContext('2d')!

  // 计算缩放比例
  const scale = Math.min(
    targetWidth / sourceCanvas.width,
    targetHeight / sourceCanvas.height
  )

  const w = sourceCanvas.width * scale
  const h = sourceCanvas.height * scale
  const x = (targetWidth - w) / 2
  const y = (targetHeight - h) / 2

  ctx.drawImage(sourceCanvas, 0, 0, sourceCanvas.width, sourceCanvas.height, x, y, w, h)

  return canvas
}
