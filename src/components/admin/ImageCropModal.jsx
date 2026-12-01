import { useState, useRef, useEffect, useCallback } from 'react'
import { X, ZoomIn, ZoomOut, RotateCcw, Check, Crop, Move } from 'lucide-react'

const DEFAULT_PRESETS = [
  { id: '16:9', label: '16:9 Landscape', ratio: 16 / 9 },
  { id: '4:3', label: '4:3 Classic', ratio: 4 / 3 },
  { id: '1:1', label: '1:1 Square', ratio: 1 },
  { id: '4:5', label: '4:5 Portrait', ratio: 4 / 5 },
]

export default function ImageCropModal({
  imageSrc,
  fileName = 'cropped-image.jpg',
  aspectPresets = DEFAULT_PRESETS,
  defaultAspectId = '16:9',
  onCancel,
  onUseOriginal,
  onCropComplete,
}) {
  const [selectedAspectId, setSelectedAspectId] = useState(
    aspectPresets.some((p) => p.id === defaultAspectId)
      ? defaultAspectId
      : aspectPresets[0].id
  )
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [cropError, setCropError] = useState('')

  const imgRef = useRef(null)
  const dragStartRef = useRef({ x: 0, y: 0, offsetX: 0, offsetY: 0 })

  const activePreset =
    aspectPresets.find((p) => p.id === selectedAspectId) || aspectPresets[0]
  const ratio = activePreset.ratio

  // Compute responsive crop frame dimensions
  const maxBoxWidth = 460
  const maxBoxHeight = 340
  let frameWidth = maxBoxWidth
  let frameHeight = frameWidth / ratio
  if (frameHeight > maxBoxHeight) {
    frameHeight = maxBoxHeight
    frameWidth = frameHeight * ratio
  }
  frameWidth = Math.round(frameWidth)
  frameHeight = Math.round(frameHeight)

  const baseScale =
    naturalSize.width && naturalSize.height
      ? Math.max(frameWidth / naturalSize.width, frameHeight / naturalSize.height)
      : 1
  const scale = baseScale * zoom
  const dispWidth = naturalSize.width * scale
  const dispHeight = naturalSize.height * scale

  const clampOffset = useCallback(
    (nextX, nextY, nextZoom = zoom) => {
      if (!naturalSize.width || !naturalSize.height) return { x: 0, y: 0 }
      const s =
        Math.max(frameWidth / naturalSize.width, frameHeight / naturalSize.height) *
        nextZoom
      const maxX = Math.max(0, (naturalSize.width * s - frameWidth) / 2)
      const maxY = Math.max(0, (naturalSize.height * s - frameHeight) / 2)
      return {
        x: Math.max(-maxX, Math.min(maxX, nextX)),
        y: Math.max(-maxY, Math.min(maxY, nextY)),
      }
    },
    [naturalSize, frameWidth, frameHeight, zoom]
  )

  // Re-clamp offset whenever aspect ratio or zoom changes
  useEffect(() => {
    setOffset((prev) => clampOffset(prev.x, prev.y, zoom))
  }, [selectedAspectId, zoom, clampOffset])

  const handleImageLoad = (e) => {
    const { naturalWidth, naturalHeight } = e.currentTarget
    setNaturalSize({ width: naturalWidth, height: naturalHeight })
    setOffset({ x: 0, y: 0 })
    setZoom(1)
    setCropError('')
  }

  const handlePointerDown = (e) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setIsDragging(true)
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      offsetX: offset.x,
      offsetY: offset.y,
    }
  }

  const handlePointerMove = (e) => {
    if (!isDragging) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    setOffset(
      clampOffset(dragStartRef.current.offsetX + dx, dragStartRef.current.offsetY + dy)
    )
  }

  const handlePointerUp = (e) => {
    if (!isDragging) return
    e.currentTarget.releasePointerCapture?.(e.pointerId)
    setIsDragging(false)
  }

  const handleZoomChange = (nextZoom) => {
    const clamped = Math.max(1, Math.min(3, Number(nextZoom)))
    setZoom(clamped)
    setOffset((prev) => clampOffset(prev.x, prev.y, clamped))
  }

  const handleReset = () => {
    setZoom(1)
    setOffset({ x: 0, y: 0 })
    setCropError('')
  }

  const handleApplyCrop = async () => {
    const img = imgRef.current
    if (!img || !naturalSize.width || !naturalSize.height) return

    setIsExporting(true)
    setCropError('')

    try {
      const cropLeftDisp = (dispWidth - frameWidth) / 2 - offset.x
      const cropTopDisp = (dispHeight - frameHeight) / 2 - offset.y

      const sx = Math.max(0, cropLeftDisp / scale)
      const sy = Math.max(0, cropTopDisp / scale)
      const sWidth = Math.min(naturalSize.width - sx, frameWidth / scale)
      const sHeight = Math.min(naturalSize.height - sy, frameHeight / scale)

      const maxOutputDim = 1600
      let outWidth = Math.round(sWidth)
      let outHeight = Math.round(sHeight)
      if (outWidth > maxOutputDim || outHeight > maxOutputDim) {
        if (outWidth >= outHeight) {
          outWidth = maxOutputDim
          outHeight = Math.round(maxOutputDim / ratio)
        } else {
          outHeight = maxOutputDim
          outWidth = Math.round(maxOutputDim * ratio)
        }
      }

      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, outWidth)
      canvas.height = Math.max(1, outHeight)
      const ctx = canvas.getContext('2d')
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(
        img,
        sx,
        sy,
        sWidth,
        sHeight,
        0,
        0,
        canvas.width,
        canvas.height
      )

      const isPng = fileName.toLowerCase().endsWith('.png')
      const mimeType = isPng ? 'image/png' : 'image/jpeg'
      const outName = fileName.replace(/\.[^.]+$/, '') + (isPng ? '-cropped.png' : '-cropped.jpg')

      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (result) resolve(result)
            else reject(new Error('Canvas export failed'))
          },
          mimeType,
          0.92
        )
      })

      const croppedFile = new File([blob], outName, { type: mimeType })
      onCropComplete(croppedFile)
    } catch (err) {
      console.warn('Image crop error:', err)
      setCropError(
        'This external image blocks canvas cropping (CORS). Upload from your device or use original.'
      )
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[250] bg-neutral-950/75 backdrop-blur-sm flex items-center justify-center p-4 font-sans"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden text-neutral-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-800">
              <Crop size={16} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-neutral-900">
                Crop &amp; Frame Image
              </h3>
              <p className="text-[11px] text-neutral-400">
                Drag to reposition and zoom to fit
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100 transition-colors cursor-pointer"
            aria-label="Close cropper"
          >
            <X size={18} />
          </button>
        </div>

        {/* Crop Canvas Area */}
        <div className="p-5 sm:p-6 bg-neutral-950 flex flex-col items-center justify-center">
          <div
            style={{ width: `${frameWidth}px`, height: `${frameHeight}px` }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`relative overflow-hidden rounded-xl ring-2 ring-white/80 bg-neutral-900 select-none touch-none ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            <img
              ref={imgRef}
              src={imageSrc}
              alt="Crop preview"
              crossOrigin="anonymous"
              onLoad={handleImageLoad}
              draggable={false}
              style={{
                width: `${dispWidth}px`,
                height: `${dispHeight}px`,
                maxWidth: 'none',
                maxHeight: 'none',
                transform: `translate3d(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px), 0)`,
              }}
              className="absolute top-1/2 left-1/2 pointer-events-none select-none"
            />

            {/* Rule-of-thirds overlay */}
            <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3">
              <div className="border-r border-b border-white/20" />
              <div className="border-r border-b border-white/20" />
              <div className="border-b border-white/20" />
              <div className="border-r border-b border-white/20" />
              <div className="border-r border-b border-white/20" />
              <div className="border-b border-white/20" />
              <div className="border-r border-white/20" />
              <div className="border-r border-white/20" />
              <div />
            </div>

            <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/60 text-white/85 text-[10px] flex items-center gap-1 pointer-events-none">
              <Move size={10} />
              <span>Drag</span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="px-6 py-4 space-y-4 bg-white">
          {/* Aspect Ratio Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-neutral-500 mr-1">
              Aspect:
            </span>
            {aspectPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSelectedAspectId(preset.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  selectedAspectId === preset.id
                    ? 'bg-neutral-900 text-white'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Zoom Slider */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleZoomChange(zoom - 0.15)}
              className="p-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 cursor-pointer"
              aria-label="Zoom out"
            >
              <ZoomOut size={15} />
            </button>
            <input
              type="range"
              min="1"
              max="3"
              step="0.02"
              value={zoom}
              onChange={(e) => handleZoomChange(e.target.value)}
              className="flex-1 accent-neutral-900 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => handleZoomChange(zoom + 0.15)}
              className="p-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 cursor-pointer"
              aria-label="Zoom in"
            >
              <ZoomIn size={15} />
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-2.5 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-medium flex items-center gap-1 cursor-pointer"
              title="Reset crop position and zoom"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          </div>

          {cropError && (
            <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-xl">
              {cropError}
            </p>
          )}

          {/* Footer Actions */}
          <div className="pt-2 flex flex-wrap items-center justify-end gap-2 border-t border-neutral-100">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded-xl text-xs font-medium text-neutral-600 hover:bg-neutral-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            {onUseOriginal && (
              <button
                type="button"
                onClick={onUseOriginal}
                className="px-4 py-2 rounded-xl text-xs font-medium text-neutral-800 bg-neutral-100 hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                Use Original
              </button>
            )}
            <button
              type="button"
              onClick={handleApplyCrop}
              disabled={isExporting || !naturalSize.width}
              className="px-5 py-2 rounded-xl text-xs font-medium bg-neutral-900 hover:bg-neutral-800 text-white transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check size={14} />
              <span>{isExporting ? 'Applying...' : 'Apply Crop'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
