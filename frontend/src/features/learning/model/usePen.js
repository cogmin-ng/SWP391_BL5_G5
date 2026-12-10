import { useRef, useState } from 'react'

export const boardSize = 480

function getPoint(canvas, event) {
  const bounds = canvas.getBoundingClientRect()
  return {
    x: (event.clientX - bounds.left) * canvas.width / bounds.width,
    y: (event.clientY - bounds.top) * canvas.height / bounds.height,
  }
}

export function usePen() {
  const canvasRef = useRef(null)
  const active = useRef(null)
  const [hasInk, setHasInk] = useState(false)

  function onPointerDown(event) {
    if (event.button !== 0 || active.current) return
    const canvas = event.currentTarget
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const point = getPoint(canvas, event)
    active.current = { pointerId: event.pointerId, last: point }
    canvas.setPointerCapture(event.pointerId)
    ctx.fillStyle = '#214d40'
    ctx.beginPath()
    ctx.arc(point.x, point.y, 4.75, 0, Math.PI * 2)
    ctx.fill()
    setHasInk(true)
  }

  function onPointerMove(event) {
    const stroke = active.current
    if (!stroke || stroke.pointerId !== event.pointerId) return
    const canvas = event.currentTarget
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const point = getPoint(canvas, event)
    ctx.strokeStyle = '#214d40'
    ctx.lineWidth = 9.5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(stroke.last.x, stroke.last.y)
    ctx.lineTo(point.x, point.y)
    ctx.stroke()
    stroke.last = point
  }

  function stopStroke(event) {
    if (active.current?.pointerId === event.pointerId) active.current = null
  }

  function clear() {
    active.current = null
    canvasRef.current?.getContext('2d')?.clearRect(0, 0, boardSize, boardSize)
    setHasInk(false)
  }

  return { canvasRef, hasInk, onPointerDown, onPointerMove, stopStroke, clear }
}
