import { useState, useEffect, useRef, useCallback } from 'react'

export default function useSpeech() {
  const [enabled, setEnabled] = useState(true)
  const [speaking, setSpeaking] = useState(false)
  const [supported, setSupported] = useState(false)
  const [voices, setVoices] = useState([])
  const [selectedVoice, setSelectedVoice] = useState(null)
  const [rate, setRate] = useState(1.0)
  const [pitch, setPitch] = useState(1.0)
  const [volume, setVolume] = useState(1.0)
  const synthRef = useRef(null)

  useEffect(() => {
    if ('speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis
      setSupported(true)

      const loadVoices = () => {
        const available = synthRef.current.getVoices()
        setVoices(available)
        // Prefer English voice
        const english = available.find(v => v.lang.startsWith('en')) || available[0]
        setSelectedVoice(english || null)
      }

      loadVoices()
      synthRef.current.onvoiceschanged = loadVoices
    }
  }, [])

  const speak = useCallback((text) => {
    if (!supported || !enabled || !text) return
    // Cancel any ongoing speech
    synthRef.current.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    if (selectedVoice) utterance.voice = selectedVoice
    utterance.rate = rate
    utterance.pitch = pitch
    utterance.volume = volume
    utterance.onstart = () => setSpeaking(true)
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    synthRef.current.speak(utterance)
  }, [supported, enabled, selectedVoice, rate, pitch, volume])

  const stop = useCallback(() => {
    if (synthRef.current) {
      synthRef.current.cancel()
      setSpeaking(false)
    }
  }, [])

  const announceDetections = useCallback((detections, inputType = 'image') => {
    if (!detections || detections.length === 0) {
      speak('No objects detected.')
      return
    }
    const count = detections.length
    const objectWord = count === 1 ? 'object' : 'objects'
    let message = `${count} ${objectWord} detected. `
    detections.forEach((det, i) => {
      const confidence = Math.round(det.confidence * 100)
      message += `${det.label}, ${confidence}% confidence. `
    })
    speak(message)
  }, [speak])

  const announceWebcam = useCallback((detections) => {
    if (!detections || detections.length === 0) return
    const labels = detections.map(d => d.label).join(', ')
    speak(`Detected: ${labels}`)
  }, [speak])

  return {
    enabled, setEnabled,
    speaking, supported,
    voices, selectedVoice, setSelectedVoice,
    rate, setRate,
    pitch, setPitch,
    volume, setVolume,
    speak, stop,
    announceDetections,
    announceWebcam
  }
}