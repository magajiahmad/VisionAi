import React from 'react'
import { useEffect, useRef } from 'react'

export default function DetectionCanvas({ imageUrl, detections, width, height }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!imageUrl || !detections) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height
      ctx.drawImage(img, 0, 0)
      detections.forEach(det => {
        const { x1, y1, x2, y2 } = det.bbox
        const bx = x1 * img.width
        const by = y1 * img.height
        const bw = (x2 - x1) * img.width
        const bh = (y2 - y1) * img.height
        const color = det.color || '#00d4ff'

        // Shadow
        ctx.shadowColor = color
        ctx.shadowBlur = 8

        // Box
        ctx.strokeStyle = color
        ctx.lineWidth = Math.max(2, img.width * 0.003)
        ctx.strokeRect(bx, by, bw, bh)

        // Corner accents
        ctx.shadowBlur = 0
        const cs = Math.min(bw, bh) * 0.12
        ctx.lineWidth = Math.max(3, img.width * 0.004)
        ;[
          [bx, by, cs, 0, 0, cs],
          [bx + bw, by, -cs, 0, 0, cs],
          [bx, by + bh, cs, 0, 0, -cs],
          [bx + bw, by + bh, -cs, 0, 0, -cs]
        ].forEach(([sx, sy, dx1, dy1, dx2, dy2]) => {
          ctx.beginPath()
          ctx.moveTo(sx + dx1, sy + dy1)
          ctx.lineTo(sx, sy)
          ctx.lineTo(sx + dx2, sy + dy2)
          ctx.stroke()
        })

        // Label background
        const label = `${det.label} ${Math.round(det.confidence * 100)}%`
        const fontSize = Math.max(12, img.width * 0.018)
        ctx.font = `bold ${fontSize}px 'Outfit', sans-serif`
        const textW = ctx.measureText(label).width
        const padH = fontSize * 0.35
        const padV = fontSize * 0.25
        const labelH = fontSize + padV * 2
        const labelY = by > labelH + 4 ? by - labelH - 2 : by + 2

        ctx.fillStyle = color
        ctx.beginPath()
        ctx.roundRect(bx, labelY, textW + padH * 2, labelH, 4)
        ctx.fill()

        ctx.fillStyle = '#000'
        ctx.fillText(label, bx + padH, labelY + fontSize * 0.82 + padV)
      })
    }
    img.src = imageUrl
  }, [imageUrl, detections])

  return (
    <canvas ref={canvasRef} style={{
      maxWidth: '100%', borderRadius: 12, display: 'block'
    }} />
  )
}